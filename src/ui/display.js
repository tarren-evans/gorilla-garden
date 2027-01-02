import {viewDistances,validDistance} from '../data/view-distance.js';

export function createDisplay(app, storage) {
    const meter = document.createElement('span');
    meter.className = 'frame-meter';
    app.append(meter);
    let enabled = true, diagnostics = false, distance = 'full';
    let frames=0, elapsed=0, peak=0, slow=0, lastView=null, save='—', sample='';
    try {
        enabled=storage?.getItem('gg-fps')!=='off';
        diagnostics=storage?.getItem('gg-diagnostics')==='on';
        distance=validDistance(storage?.getItem('gg-distance'));
    } catch {}
    function reset() {
        frames=elapsed=peak=slow=0;
        sample='';
        save='—';
        meter.hidden=!enabled&&!diagnostics;
        meter.classList.toggle('diagnostic-meter',diagnostics);
        meter.textContent=diagnostics?'Measuring…':'– FPS';
    }
    reset();
    function tick(delta,render,firstPerson) {
        if(!enabled&&!diagnostics)return;
        if(diagnostics&&firstPerson!==lastView){
            lastView=firstPerson;
            reset();
        }
        // The game resets its frame timestamp on pause and camera changes.
        if(!(delta>0)){frames=elapsed=0;return;}
        frames++;
        elapsed+=delta;
        if(diagnostics){
            peak=Math.max(peak,delta*1000);
            if(delta>.020)slow++;
        }
        if(elapsed<.5)return;
        const fps=Math.round(frames/elapsed);
        if(diagnostics){
            const view=firstPerson?viewDistances[distance].label:'Overhead';
            sample=view+' · '+fps+' FPS · '+(elapsed*1000/frames).toFixed(1)+' ms avg\n'+
                'Peak '+peak.toFixed(1)+' ms · '+slow+' over 20 ms\n'+
                render.calls+' calls · '+render.triangles+' tris\n'+
                'Last autosave '+save;
            meter.textContent=sample;
        }else meter.textContent=fps+' FPS';
        frames=elapsed=0;
    }
    function autosave(ms,success){
        if(diagnostics)save=ms.toFixed(1)+' ms'+(success?'':' (failed)');
    }
    const installed = matchMedia('(display-mode: standalone)');
    const full = matchMedia('(display-mode: fullscreen)');
    const native = location.hostname === 'appassets.androidplatform.net';
    const label = () => 'FPS counter · ' + (enabled ? 'On' : 'Off');
    const canExpand = () => !native && !full.matches && !document.fullscreenElement &&
        document.fullscreenEnabled && document.documentElement.requestFullscreen;

    const debugLabel=()=> 'Developer diagnostics · '+(diagnostics?'On':'Off');
    function settings() {
        const modes=Object.entries(viewDistances).map(([id,preset])=>
            '<button type="button" data-distance="'+id+'" aria-pressed="'+(distance===id)+'">'+preset.label+'</button>').join('');
        return '<section class="display-options" aria-label="Display">'+
            '<strong>View distance · First person</strong>'+
            '<div class="distance-buttons" role="group" aria-label="First-person view distance">'+modes+'</div>'+
            '<div class="meter-buttons"><button type="button" data-fps aria-pressed="'+enabled+'">'+label()+'</button>'+
            '<button type="button" data-diagnostics aria-pressed="'+diagnostics+'">'+debugLabel()+'</button>'+
            (canExpand()?'<button type="button" data-expand>Full screen</button>':'')+'</div>'+
            '<div class="diagnostic-summary" '+(diagnostics?'':'hidden')+'><span>'+(sample||'Play to collect frame timings.')+'</span>'+
            '<button type="button" data-reset-stats>Reset stats</button></div></section>';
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
        const panel=event.target.closest('.display-options');
        if(panel){
            const mode=event.target.closest('[data-distance]');
            const debug=event.target.closest('[data-diagnostics]');
            if(mode||debug||event.target.closest('[data-reset-stats]')){
                if(mode){
                    const next=validDistance(mode.dataset.distance);
                    if(next===distance)return;
                    distance=next;
                    for(const b of panel.querySelectorAll('[data-distance]'))
                        b.setAttribute('aria-pressed',String(b===mode));
                    try{storage?.setItem('gg-distance',distance);}catch{}
                }
                if(debug){
                    diagnostics=!diagnostics;
                    debug.textContent=debugLabel();
                    debug.setAttribute('aria-pressed',String(diagnostics));
                    try{storage?.setItem('gg-diagnostics',diagnostics?'on':'off');}catch{}
                }
                reset();
                const summary=panel.querySelector('.diagnostic-summary');
                summary.hidden=!diagnostics;
                summary.querySelector('span').textContent='Play to collect frame timings.';
                return;
            }
        }
        const toggle = event.target.closest('[data-fps]');
        if (toggle) {
            enabled = !enabled;
            if(!diagnostics)reset();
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
    return {tick, settings, enter, autosave, get distance(){return distance;}, get diagnostics(){return diagnostics;}};
}
