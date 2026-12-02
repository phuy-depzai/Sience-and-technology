// Lucian UX/UI Prompt #435 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#435
(function () {
    const host = document.getElementById('toast-container') || document.createElement('div');
    host.id = 'toast-container';
    host.className = 'u435-root';
    host.setAttribute('aria-label', 'Thông báo');
    if (!host.isConnected) document.body.appendChild(host);

    const region = document.createElement('div');
    region.className = 'u435-rg';
    region.setAttribute('aria-live', 'polite');
    region.setAttribute('aria-relevant', 'additions');
    host.replaceChildren(region);

    const maxVisible = 5;
    const lifeDefault = 3500;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const typeInfo = {
        success: { title: 'Thành công', icon: 'M6 12.5l4 4 8-9' },
        error: { title: 'Có lỗi xảy ra', icon: 'M12 8v5m0 4h.01M10.3 3.9 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z' },
        warn: { title: 'Cần chú ý', icon: 'M12 8v5m0 4h.01M10.3 3.9 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z' },
        info: { title: 'Thông báo', icon: 'M12 11v5m0-9h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z' }
    };
    let items = [];
    let expanded = false;
    let paused = false;

    function layout() {
        const live = items.filter(item => !item.gone);
        let offsetY = 0;
        for (let i = live.length - 1; i >= 0; i--) {
            const item = live[i];
            const depth = live.length - 1 - i;
            const y = expanded ? offsetY : depth * 11;
            const scale = expanded ? 1 : 1 - depth * 0.055;
            item.el.style.setProperty('--y', y + 'px');
            item.el.style.setProperty('--s', scale.toFixed(3));
            item.el.style.setProperty('--o', depth < maxVisible ? '1' : '0');
            item.el.style.zIndex = String(20 - depth);
            item.el.classList.toggle('is-back', !expanded && depth > 0);
            item.el.setAttribute('aria-hidden', !expanded && depth > 0 ? 'true' : 'false');
            const close = item.el.querySelector('.u435-x');
            if (close) close.tabIndex = !expanded && depth > 0 ? -1 : 0;
            const link = item.el.querySelector('.u435-open-log');
            if (link) link.tabIndex = !expanded && depth > 0 ? -1 : 0;
            if (depth < maxVisible) {
                offsetY += (item.el.offsetHeight || 64) + 10;
            }
        }
        const stackDepth = Math.min(Math.max(live.length - 1, 0), maxVisible - 1);
        const frontH = live.length ? (live[live.length - 1].el.offsetHeight || 64) : 64;
        region.style.height = (expanded && live.length > 1 ? Math.max(0, offsetY - 10) : frontH + stackDepth * 11) + 'px';
    }

    function clearTimer(item) {
        if (item.timer) clearTimeout(item.timer);
        item.timer = null;
    }

    function startTimer(item) {
        clearTimer(item);
        if (item.remaining <= 0 || paused || item.gone) return;
        item.startedAt = Date.now();
        item.timer = setTimeout(() => dismiss(item), item.remaining);
    }

    function setPaused(value) {
        if (paused === value) return;
        paused = value;
        host.classList.toggle('is-paused', paused);
        items.forEach(item => {
            if (item.gone || item.remaining <= 0) return;
            if (paused) {
                item.remaining = Math.max(0, item.remaining - (Date.now() - item.startedAt));
                clearTimer(item);
            } else startTimer(item);
        });
    }

    function dismiss(item, quiet) {
        if (!item || item.gone) return;
        item.gone = true;
        clearTimer(item);
        if (item.el.contains(document.activeElement)) {
            const remaining = items.filter(candidate => !candidate.gone);
            const next = remaining[remaining.length - 1];
            if (next) next.el.querySelector('.u435-x').focus({ preventScroll: true });
            else { host.tabIndex = -1; host.focus({ preventScroll: true }); }
        }
        item.el.style.pointerEvents = 'none';
        const remove = () => {
            item.el.remove();
            items = items.filter(candidate => candidate !== item);
            layout();
        };
        layout();
        if (reduceMotion.matches || typeof item.el.animate !== 'function') { remove(); return; }
        item.el.animate([
            { opacity: quiet ? 0 : 1 },
            { transform: 'translate3d(0,calc(var(--y,0px) - 14px),0) scale(.94)', opacity: 0 }
        ], { duration: 260, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' }).onfinish = remove;
    }

    function attachSwipe(item) {
        const el = item.el;
        let active = false, dragging = false, suppressClick = false, startX = 0, dx = 0, samples = [];
        el.addEventListener('pointerdown', event => {
            if (event.button !== 0 || event.target.closest('button') || item.gone) return;
            active = true; dragging = false; startX = event.clientX; dx = 0; samples = [[event.clientX, event.timeStamp]];
        });
        el.addEventListener('pointermove', event => {
            if (!active) return;
            const factor = host.getBoundingClientRect().width / (host.offsetWidth || 1);
            dx = (event.clientX - startX) / (factor || 1);
            if (!dragging && Math.abs(dx) > 8) {
                dragging = true;
                suppressClick = true;
                el.classList.add('is-drag');
                try { el.setPointerCapture(event.pointerId); } catch (_) { /* pointer capture may be unavailable */ }
            }
            if (!dragging) return;
            samples.push([event.clientX, event.timeStamp]);
            if (samples.length > 5) samples.shift();
            el.style.setProperty('--x', dx.toFixed(1) + 'px');
            el.style.opacity = String(Math.max(.35, 1 - Math.abs(dx) / 320));
        });
        const finish = () => {
            if (!active) return;
            active = false;
            if (!dragging) return;
            const first = samples[0], last = samples[samples.length - 1];
            const speed = first && last && last[1] > first[1] ? (last[0] - first[0]) / (last[1] - first[1]) : 0;
            el.style.opacity = '';
            el.classList.remove('is-drag');
            setTimeout(() => { suppressClick = false; }, 0);
            if (Math.abs(dx) > 80 || Math.abs(speed) > .6) { dismiss(item); return; }
            el.style.setProperty('--x', '0px');
            setTimeout(() => el.style.removeProperty('--x'), 650);
        };
        el.addEventListener('click', event => {
            if (!suppressClick) return;
            event.preventDefault();
            event.stopImmediatePropagation();
            suppressClick = false;
        }, true);
        el.addEventListener('pointerup', finish);
        el.addEventListener('pointercancel', finish);
    }

    function getAdminLogHref() {
        if (/(^|\/)admin(?:\.html)?\/?$/i.test(location.pathname)) {
            return location.pathname.replace(/\/$/, '') + '#log';
        }
        return '/admin#log';
    }

    function show(options) {
        const type = typeInfo[options.type] ? options.type : 'info';
        const typeData = typeInfo[type];
        const el = document.createElement('article');
        el.className = 'u435-t u435-' + type;
        el.setAttribute('role', type === 'error' || type === 'warn' ? 'alert' : 'status');

        let logLink = null;
        if (options.href) {
            const link = document.createElement('a');
            link.className = 'u435-open-log';
            link.href = options.href;
            link.setAttribute('aria-label', `${options.title || typeData.title}. ${options.message || ''} Mở trang log.`);
            el.appendChild(link);
            logLink = link;
        }

        const icon = document.createElement('span');
        icon.className = 'u435-ic';
        icon.setAttribute('aria-hidden', 'true');
        icon.innerHTML = `<span class="u435-mark"><svg viewBox="0 0 24 24"><path d="${typeData.icon}"/></svg></span>`;

        const copy = document.createElement('span');
        copy.className = 'u435-tx';
        const title = document.createElement('b');
        title.textContent = options.title || typeData.title;
        const message = document.createElement('span');
        message.className = 'u435-msg';
        const messageText = document.createElement('span');
        messageText.className = 'u435-msg-text';
        messageText.textContent = options.message || '';
        message.appendChild(messageText);
        if (options.hiddenCount > 0) {
            const hidden = document.createElement('span');
            hidden.className = 'u435-more';
            hidden.textContent = `+${options.hiddenCount} ẩn`;
            message.appendChild(hidden);
        }
        copy.append(title, message);

        const close = document.createElement('button');
        close.type = 'button'; close.className = 'u435-x'; close.setAttribute('aria-label', 'Đóng thông báo');
        close.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
        const progress = document.createElement('span');
        progress.className = 'u435-pb'; progress.setAttribute('aria-hidden', 'true');
        const item = { el, remaining: Math.max(0, Number(options.duration ?? lifeDefault)), timer: null, gone: false, startedAt: 0 };
        if (logLink) {
            logLink.addEventListener('click', event => {
                const destination = new URL(logLink.href, location.href);
                if (destination.pathname !== location.pathname) return;
                event.preventDefault();
                if (typeof window.switchTab === 'function') window.switchTab('log');
                else if (location.hash !== '#log') location.hash = 'log';
                else if (typeof window.loadLogs === 'function') window.loadLogs();
                dismiss(item);
            });
        }
        if (item.remaining > 0) {
            const bar = document.createElement('i');
            bar.style.animationDuration = item.remaining + 'ms';
            progress.appendChild(bar);
        } else progress.hidden = true;
        close.addEventListener('click', () => dismiss(item));
        el.append(icon, copy, close, progress);
        attachSwipe(item);
        items.push(item);

        if (!reduceMotion.matches) {
            el.classList.add('is-in');
            el.style.setProperty('--y', '-48px'); el.style.setProperty('--s', '.9'); el.style.setProperty('--o', '0');
            el.style.transition = 'none';
        }
        region.appendChild(el);
        if (!reduceMotion.matches) { void el.offsetWidth; el.style.removeProperty('transition'); }
        startTimer(item);
        const live = items.filter(candidate => !candidate.gone);
        if (live.length > maxVisible) dismiss(live[0], true);
        layout();
        return item;
    }

    host.addEventListener('mouseenter', () => { expanded = true; layout(); setPaused(true); });
    host.addEventListener('mouseleave', () => { expanded = false; layout(); setPaused(false); });
    host.addEventListener('focusin', () => { expanded = true; layout(); setPaused(true); });
    host.addEventListener('focusout', event => {
        if (event.relatedTarget && host.contains(event.relatedTarget)) return;
        expanded = false; layout(); setPaused(false);
    });

    function showLog(log) {
        const severity = log && log.severity === 'error' ? 'error' : 'warn';
        const action = (log && log.action) || 'Cảnh báo hệ thống';
        if (action === 'sensor_invalid_data') {
            const details = String((log && log.details) || '');
            const marker = details.match(/Fields?\s*lỗi\s*(?::|=)?\s*/i);
            const validFieldNames = new Set(['t','h','p','v','i','pm1','pm25','pm10','co','voc','nox','voc_pct','nox_pct','maxv','minv','maxi','mini','rssi','snr']);
            const fields = marker ? Array.from(details.slice(marker.index + marker[0].length).matchAll(/([a-z][\w.]*)\s*=\s*([^,;\s]+)/gi))
                .filter(match => validFieldNames.has(match[1].toLowerCase()))
                .map(match => `${match[1]}=${match[2]}`) : [];
            const shown = fields.slice(0, 4).join(', ');
            const hiddenCount = Math.max(0, fields.length - 4);
            const message = 'Fields lỗi: ' + (shown || 'Không đọc được field lỗi');
            return show({ type: 'warn', title: action, message, hiddenCount, duration: 7000, href: getAdminLogHref() });
        }
        const details = [log && log.details, log && log.ts, log && log.target ? 'Node: ' + log.target : ''].filter(Boolean).join(' · ');
        return show({ type: severity, title: action, message: details, duration: 7000 });
    }

    window.Nofi = { show, showLog };
    window.customNotify = function customNotify(message, type, duration) {
        const notifyType = type || 'info';
        let notifyMessage = String(message ?? '');
        if (notifyType === 'error' && /\bHTTP\s*\d{3}\b/i.test(notifyMessage)) {
            notifyMessage = 'Có lỗi xảy ra, vui lòng thử lại.';
        }
        return show({ message: notifyMessage, type: notifyType, duration: duration ?? lifeDefault });
    };

    const savedLogId = localStorage.getItem('last_seen_log_id');
    let lastSeenLogId = parseInt(savedLogId || '0', 10) || 0;
    let hasLogBaseline = savedLogId !== null;
    window.checkNewNotifications = async function checkNewNotifications() {
        if (typeof isAdmin !== 'function' || !isAdmin()) return;
        try {
            const response = await authFetch(API + '/api/logs?limit=10', { headers: { 'X-Auth-Token': getToken() } });
            if (!response.ok) return;
            const logs = await response.json();
            if (!Array.isArray(logs)) return;
            if (logs.length === 0) {
                if (!hasLogBaseline) {
                    hasLogBaseline = true;
                    localStorage.setItem('last_seen_log_id', String(lastSeenLogId));
                }
                return;
            }
            const maxId = Math.max(...logs.map(log => log.id), lastSeenLogId);
            if (!hasLogBaseline) {
                lastSeenLogId = maxId;
                hasLogBaseline = true;
                localStorage.setItem('last_seen_log_id', String(maxId));
                return;
            }
            const newWarnings = logs.filter(log => log.id > lastSeenLogId && (log.severity === 'warn' || log.severity === 'error'));
            newWarnings.forEach(log => window.showToast(log));
            if (newWarnings.length) {
                const badge = document.getElementById('log-badge');
                const logPanel = document.getElementById('tab-log');
                const logPanelOpen = logPanel && getComputedStyle(logPanel).display !== 'none';
                if (badge && !logPanelOpen) {
                    badge.textContent = (parseInt(badge.textContent, 10) || 0) + newWarnings.length;
                    badge.style.display = 'inline-block';
                }
            }
            if (maxId > lastSeenLogId) {
                lastSeenLogId = maxId;
                localStorage.setItem('last_seen_log_id', String(maxId));
            }
        } catch (_) { /* keep polling quiet when the log service is unavailable */ }
    };

    window.showToast = function showToast(log) {
        return showLog(log);
    };

    if (/(^|\/)admin(?:\.html)?\/?$/i.test(location.pathname)) {
        let polling = false;
        const pollLogs = async () => {
            if (document.hidden || polling || typeof window.checkNewNotifications !== 'function') return;
            polling = true;
            try { await window.checkNewNotifications(); } finally { polling = false; }
        };
        window.setTimeout(pollLogs, 1200);
        window.setInterval(pollLogs, 15000);
        document.addEventListener('visibilitychange', () => { if (!document.hidden) pollLogs(); });
    }
})();
