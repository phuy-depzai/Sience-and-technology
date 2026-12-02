// Lucian UX/UI Prompt #431 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#431
(function () {
    const root = document.getElementById('dashboard-date-picker');
    const input = document.getElementById('date-picker');
    if (!root || !input) return;

    const title = root.querySelector('.u431-title');
    const nav = root.querySelectorAll('.u431-nav');
    const weekdays = root.querySelector('.u431-wk');
    const grid = root.querySelector('.u431-g');
    const selection = root.querySelector('.u431-sel');
    const live = root.querySelector('.u431-live');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const monthNames = ['Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6', 'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'];
    const weekdayNames = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
    const today = dateOnly(new Date());
    let selected = parseDate(input.value) || today;
    let view = new Date(selected.getFullYear(), selected.getMonth(), 1);

    function dateOnly(date) { return new Date(date.getFullYear(), date.getMonth(), date.getDate()); }
    function key(date) { return date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate(); }
    function iso(date) { return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-'); }
    function parseDate(value) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return null;
        const [year, month, day] = value.split('-').map(Number);
        const date = new Date(year, month - 1, day);
        return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null;
    }
    function sameMonth(date) { return date && date.getFullYear() === view.getFullYear() && date.getMonth() === view.getMonth(); }
    function dayButton(day) { return grid.querySelector('[data-day="' + day + '"]'); }
    function describe(date) { return `${weekdayNames[date.getDay()]}, ngày ${date.getDate()} tháng ${date.getMonth() + 1} năm ${date.getFullYear()}`; }

    weekdays.innerHTML = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'].map(day => `<span>${day}</span>`).join('');

    function moveSelection(jump) {
        const button = sameMonth(selected) ? dayButton(selected.getDate()) : null;
        selection.classList.toggle('is-jump', !!jump);
        if (button) {
            selection.style.setProperty('--sx', button.offsetLeft + 'px');
            selection.style.setProperty('--sy', button.offsetTop + 'px');
        }
        selection.style.setProperty('--ss', button ? 1 : 0);
        if (jump) { void selection.offsetWidth; selection.classList.remove('is-jump'); }
    }

    function render(direction) {
        const year = view.getFullYear(), month = view.getMonth();
        const offset = new Date(year, month, 1).getDay();
        const days = new Date(year, month + 1, 0).getDate();
        let html = '';
        for (let index = 0; index < 42; index++) {
            const day = index - offset + 1;
            if (day < 1 || day > days) { html += '<span role="gridcell"></span>'; continue; }
            const date = new Date(year, month, day);
            const isToday = key(date) === key(today);
            const isSelected = key(date) === key(selected);
            html += `<button type="button" role="gridcell" class="u431-d" data-day="${day}" tabindex="-1" aria-selected="${isSelected}"${isToday ? ' aria-current="date"' : ''} aria-label="${describe(date)}${isToday ? ', hôm nay' : ''}">${day}</button>`;
        }
        grid.innerHTML = html;
        const focusDay = sameMonth(selected) ? selected.getDate() : (sameMonth(today) ? today.getDate() : 1);
        const focusButton = dayButton(focusDay);
        if (focusButton && !focusButton.disabled) focusButton.tabIndex = 0;
        else { const firstEnabled = grid.querySelector('.u431-d:not(:disabled)'); if (firstEnabled) firstEnabled.tabIndex = 0; }
        title.textContent = `${monthNames[month]} ${year}`;
        nav[0].disabled = false;
        nav[1].disabled = false;
        grid.classList.remove('is-l', 'is-r');
        if (direction && !reduceMotion.matches) { void grid.offsetWidth; grid.classList.add(direction > 0 ? 'is-l' : 'is-r'); }
        moveSelection(true);
    }

    function pick(date, focus) {
        const previous = selected;
        selected = dateOnly(date);
        input.value = iso(selected);
        grid.querySelectorAll('.u431-d').forEach(button => {
            const active = Number(button.dataset.day) === selected.getDate();
            button.setAttribute('aria-selected', active ? 'true' : 'false');
            button.tabIndex = active ? 0 : -1;
        });
        moveSelection(!sameMonth(previous));
        if (!reduceMotion.matches && typeof selection.animate === 'function') {
            selection.animate([{ borderRadius: '50%', filter: 'brightness(1.15)' }, { borderRadius: '50%', filter: 'none' }], { duration: 400 });
        }
        live.textContent = describe(selected);
        if (focus) dayButton(selected.getDate()).focus({ preventScroll: true });
    }

    function shift(amount) {
        const next = new Date(view.getFullYear(), view.getMonth() + amount, 1);
        view = next;
        render(amount);
        return true;
    }

    nav[0].addEventListener('click', () => shift(-1));
    nav[1].addEventListener('click', () => shift(1));
    grid.addEventListener('click', event => {
        const button = event.target.closest('.u431-d');
        if (button && !button.disabled) pick(new Date(view.getFullYear(), view.getMonth(), Number(button.dataset.day)), false);
    });
    grid.addEventListener('keydown', event => {
        const button = event.target.closest('.u431-d');
        if (!button) return;
        const current = new Date(view.getFullYear(), view.getMonth(), Number(button.dataset.day));
        const movement = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }[event.key];
        let next = movement ? new Date(current.getFullYear(), current.getMonth(), current.getDate() + movement) : null;
        if (event.key === 'PageDown' || event.key === 'PageUp') next = new Date(current.getFullYear(), current.getMonth() + (event.key === 'PageDown' ? 1 : -1), Math.min(current.getDate(), 28));
        if (!next) return;
        event.preventDefault(); event.stopPropagation();
        const direction = (next.getFullYear() * 12 + next.getMonth()) - (view.getFullYear() * 12 + view.getMonth());
        if (direction) { view = new Date(next.getFullYear(), next.getMonth(), 1); render(direction); }
        pick(next, true);
    });

    // Keep the existing “Hôm nay” action and its displayed selection in sync.
    document.querySelector('.date-selector .btn-secondary')?.addEventListener('click', () => {
        selected = today;
        view = new Date(today.getFullYear(), today.getMonth(), 1);
        input.value = iso(today);
        render(0);
    });

    input.value = iso(selected);
    render(0);
})();
