export function createDisplay(app, storage) {
    const meter = document.createElement('span');
    meter.className = 'frame-meter';
    app.append(meter);
    let enabled = true, frames = 0, elapsed = 0;
    try { enabled = storage?.getItem('gg-fps') !== 'off'; } catch {}
    function reset() {
        frames = elapsed = 0;
        meter.hidden = !enabled;
        meter.textContent = '– FPS';
    }
    reset();
    function tick(delta) {
        if (!enabled) return;
        if (delta <= 0) { reset(); return; }
        frames++;
        elapsed += delta;
        if (elapsed >= .5) {
            meter.textContent = Math.round(frames / elapsed) + ' FPS';
            frames = elapsed = 0;
        }
    }

    const installed = matchMedia('(display-mode: standalone)');
    const full = matchMedia('(display-mode: fullscreen)');
    const native = location.hostname === 'appassets.androidplatform.net';
    const label = () => 'FPS counter · ' + (enabled ? 'On' : 'Off');
    const canExpand = () => !native && !full.matches && !document.fullscreenElement &&
        document.fullscreenEnabled && document.documentElement.requestFullscreen;

    function settings() {
        return '<div class="garden-setting-row display-options">' +
            '<button type="button" data-fps aria-pressed="'+enabled+'">'+label()+'</button>' +
            (canExpand() ? '<button type="button" data-expand>Full screen</button>' : '') +
            '</div>';
    }
    async function expand(button) {
        if (!canExpand()) return;
        try {
            await document.documentElement.requestFullscreen({navigationUI:'hide'});
            if (button) button.textContent = 'Full screen on';
        } catch {
            if (button) button.textContent = 'Tap here for full screen';
        }
    }
    app.addEventListener('click', event => {
        const toggle = event.target.closest('[data-fps]');
        if (toggle) {
            enabled = !enabled;
            reset();
            toggle.setAttribute('aria-pressed', String(enabled));
            toggle.textContent = label();
            try { storage?.setItem('gg-fps', enabled ? 'on' : 'off'); } catch {}
        }
        const button = event.target.closest('[data-expand]');
        if (button) expand(button);
    });
    document.addEventListener('fullscreenchange', () => {
        const button = app.querySelector('[data-expand]');
        if (button) button.textContent = document.fullscreenElement ? 'Full screen on' : 'Full screen';
    });
    function enter() {
        if (installed.matches || /Android/i.test(navigator.userAgent)) expand();
    }
    return {tick, settings, enter};
}
