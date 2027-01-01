const API_AUTH = 'https://airwatch.io.vn';

let currentRole = 'guest';
let currentUsername = '';

function isLocalHost() {
    return location.hostname === 'localhost' || location.hostname === '127.0.0.1';
}

function isDevMode() {
    return isLocalHost() && (
        localStorage.getItem('dev_mode') === '1' ||
        new URLSearchParams(location.search).has('dev')
    );
}

function setDevMode(enabled) {
    if (!isLocalHost()) return false; // chỉ cho local
    localStorage.setItem('dev_mode', enabled ? '1' : '0');
    return true;
}

let csrfToken = null;

function getCookieValue(name) {
    const prefix = name + '=';
    const part = document.cookie.split(';').map(v => v.trim()).find(v => v.startsWith(prefix));
    return part ? decodeURIComponent(part.slice(prefix.length)) : '';
}

async function ensureCsrfToken() {
    if (csrfToken) return csrfToken;
    const cookieToken = getCookieValue('aw_csrf');
    if (cookieToken) return (csrfToken = cookieToken);
    const response = await fetch(API_AUTH + '/api/check', { credentials: 'include', cache: 'no-store' });
    if (!response.ok) throw new Error('Không lấy được CSRF token (HTTP ' + response.status + ')');
    csrfToken = getCookieValue('aw_csrf');
    if (!csrfToken) throw new Error('Backend không trả CSRF token');
    return csrfToken;
}

async function authFetch(url, options = {}) {
    const headers = new Headers(options.headers || {});
    const method = String(options.method || 'GET').toUpperCase();
    const isForm = options.body instanceof FormData
                || options.body instanceof Blob
                || options.body instanceof URLSearchParams;
    if (options.body && !isForm && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
    }

    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) && !/\/api\/(login|totp\/(setup|verify|qr))$/.test(url)) {
        headers.set('X-CSRF-Token', await ensureCsrfToken());
    }
    const res = await fetch(url, { ...options, method, headers, credentials: 'include' });
    if (res.status === 401) console.warn('[authFetch] 401 →', url);
    return res;
}

async function checkAuth() {
    try {
        if (isDevMode()) {
            currentRole = localStorage.getItem('dev_role') || 'admin';
            currentUsername = localStorage.getItem('dev_username') || 'dev';
            return currentRole;
        }

        const r = await authFetch(API_AUTH + '/api/check');

        const data = await r.json();
        currentRole = data.role || 'guest';
        currentUsername = data.username || '';
        return currentRole;
    } catch (e) {
        currentRole = 'guest';
        return 'guest';
    }
}

function isAdmin() {
    return currentRole === 'admin' || currentRole === 'head_admin';
}

function isHeadAdmin() {
    return currentRole === 'head_admin';
}

async function login(user, pass, otp) {
    try {
        if (isDevMode()) {
            localStorage.setItem('admin_user', user || 'dev');
            currentRole = 'admin';
            currentUsername = user || 'dev';
            return {
                ok: true,
                data: {
                    ok: true,
                    user: user || 'dev',
                    displayname: user || 'dev',
                    role: 'admin'
                }
            };
        }

        const body = { user, pass };
        if (otp) body.otp = otp;

        const r = await fetch(API_AUTH + '/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
            credentials: 'include'
        });

        const data = await r.json();

        if (data.ok) {
            localStorage.setItem('admin_user', data.user || user);
            currentRole = data.role || 'admin';
            currentUsername = data.user || user || '';
            return { ok: true, data };
        }

        return { ok: false, data };
    } catch (e) {
        return { ok: false, data: { error: e.message } };
    }
}

async function logout() {
    try {
        if (!isDevMode()) {
            await authFetch(API_AUTH + '/api/logout', {
                method: 'POST',
                credentials: 'include'
            });
        }
    } catch (e) {
        console.error('Lỗi gọi API logout:', e);
    }

    localStorage.removeItem('admin_user');
    localStorage.removeItem('admin_tab');
    localStorage.removeItem('terms_agreed_version');

    currentRole = 'guest';
    currentUsername = '';

    window.location.href = '/';
}
