import { getItemIcon, itemIconMarkup } from './item-icons.js';

export function harvestBannerData(event) {
    const item = getItemIcon(event.id);
    if (!item) return null;
    return { id: event.id, name: item.label, rare: event.id === 'goldenCarrot', discovery: event.discovery === true, completed: event.completed === true };
}

export function createHarvestBanners(app,soundsEnabled=()=>true) {
    const node = document.createElement('div');
    node.className = 'harvest-banner';
    node.setAttribute('role', 'status');
    node.hidden = true;
    document.body.append(node);
    const queue = [];
    let timer = null, audio;
    function sound(rare) {
        try {
            const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
            if (!Audio) return;
            audio ||= new Audio();
            const play = () => {
                const start = audio.currentTime;
                (rare ? [523,659,784,1047] : [523,659,784]).forEach((frequency,i) => {
                    const osc = audio.createOscillator(), gain = audio.createGain();
                    const t = start + i * .09;
                    osc.type = 'sine'; osc.frequency.value = frequency;
                    gain.gain.setValueAtTime(.001,t); gain.gain.exponentialRampToValueAtTime(.055,t+.015); gain.gain.exponentialRampToValueAtTime(.001,t+.14);
                    osc.connect(gain); gain.connect(audio.destination); osc.start(t); osc.stop(t+.15);
                });
            };
            if (audio.state === 'suspended') audio.resume().then(play).catch(()=>{}); else play();
        } catch { /* Audio is optional. */ }
    }
    function next() {
        const item = queue.shift();
        if (!item) { node.hidden = true; timer = null; return; }
        node.className = `harvest-banner${item.rare ? ' harvest-rare' : ''}${item.discovery ? ' harvest-discovery' : ''}`;
        node.innerHTML = itemIconMarkup(item.id) + `<span><strong>${item.discovery ? 'NEW DISCOVERY!' : 'Harvested'}</strong><span>${item.name} +${item.quantity}${item.completed ? ' · Mission complete!' : ''}</span></span>`;
        node.hidden = false;
        node.classList.remove('harvest-enter');
        void node.offsetWidth;
        node.classList.add('harvest-enter');
        timer = setTimeout(next, item.discovery ? 3000 : 1800);
    }
    return {
        push(event) {
            const item = harvestBannerData(event);
            if (!item) return;
            if (item.discovery && soundsEnabled()) sound(item.rare);
            const last = queue.at(-1);
            if (!item.discovery && last && !last.discovery && last.id === item.id) { last.quantity += Number.isSafeInteger(event.quantity) && event.quantity>0 ? event.quantity : 1; last.completed ||= item.completed; }
            else queue.push({ ...item, quantity: Number.isSafeInteger(event.quantity) && event.quantity>0 ? event.quantity : 1 });
            if (timer === null) next();
        },
        clear() { clearTimeout(timer); timer = null; queue.length = 0; node.hidden = true; }
    };
}
