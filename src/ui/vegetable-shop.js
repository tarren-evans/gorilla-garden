import { getFarmCrops } from '../data/crops.js';
import { FARMING_SETTINGS } from '../gameplay/farming.js';

// The caller must explicitly enable this service after save migration.
export function createVegetableServices({ state, farm, isEnabled = () => false }) {
    if (farm.id !== 2) throw new Error('Expected Farm 02');
    const crops = getFarmCrops(2);
    const stations = Object.freeze([
        Object.freeze({ type: 'vegetable-shop', x: farm.tile.x, z: farm.tile.z - 5.8, range: 2.25 }),
        Object.freeze({ type: 'vegetable-water', x: farm.tile.x + farm.waterStation.position.x, z: farm.tile.z + farm.waterStation.position.z, range: 2.25 })
    ]);
    function targetAt(x, z) {
        if (!isEnabled()) return null;
        return stations.find(s => Math.hypot(x-s.x,z-s.z) <= s.range) ?? null;
    }
    function offers() {
        const { coins, water } = state.snapshot();
        const { inventory } = state.vegetableSnapshot();
        return { coins, water, crops: crops.map(c => ({
            id: c.id, name: c.name, seedCost: c.seedCost, saleValue: c.saleValue,
            ...inventory[c.id],
            canBuy: coins >= c.seedCost && inventory[c.id].seeds < FARMING_SETTINGS.seedCapacity,
            canSell: inventory[c.id].produce > 0
        })) };
    }
    function transact(action, crop, x, z) {
        const station = targetAt(x,z);
        if (!station) return 0;
        if (action === 'refill' && station.type === 'vegetable-water') return state.refillWater();
        if (station.type !== 'vegetable-shop' || !crops.some(c => c.id === crop)) return 0;
        if (action === 'buy') return state.buyVegetableSeeds(crop,1) ? 1 : 0;
        if (action === 'sell') return state.sellVegetables(crop,1);
        return 0;
    }
    return Object.freeze({ stations, targetAt, offers, transact });
}

// Farm-specific panel; not mounted in the normal adventure until persistence is ready.
export function createVegetableShopUI({ app, services, getPosition, onChange = () => {}, onTransaction = () => {} }) {
    const overlay = document.createElement('section');
    overlay.className = 'farm-shop-overlay';
    overlay.hidden = true;
    overlay.setAttribute('role','dialog');
    overlay.setAttribute('aria-modal','true');
    overlay.setAttribute('aria-label','Vegetable Patch Shop');
    overlay.innerHTML = `<div class="farm-shop-panel"><header class="farm-shop-heading"><div><small>VEGETABLE PATCH</small><h2>Farm Shop</h2></div><button type="button" data-close>Close</button></header><div class="farm-shop-balances" data-balance></div><div class="farm-shop-grid" data-offers></div><div class="farm-shop-feedback" role="status" data-feedback></div></div>`;
    app.appendChild(overlay);
    const grid = overlay.querySelector('[data-offers]');
    const closeButton = overlay.querySelector('[data-close]');
    let previousFocus = null;
    function refresh() {
        const data = services.offers();
        overlay.querySelector('[data-balance]').textContent = `${data.coins} CÂ³`;
        grid.innerHTML = data.crops.map(c => `<section class="farm-shop-card"><h3>${c.name}</h3><p>Seeds: ${c.seeds} | Produce: ${c.produce}</p><button type="button" data-action="buy" data-crop="${c.id}" ${c.canBuy?'':'disabled'}>Buy Seed - ${c.seedCost} CÂ³</button><button type="button" data-action="sell" data-crop="${c.id}" ${c.canSell?'':'disabled'}>Sell Produce - ${c.saleValue} CÂ³</button></section>`).join('');
    }
    function open() {
        const p = getPosition();
        if (!overlay.hidden || services.targetAt(p.x,p.z)?.type !== 'vegetable-shop') return false;
        previousFocus = document.activeElement;
        refresh(); overlay.hidden = false; app.classList.add('farm-shop-open'); closeButton.focus(); onChange(true); return true;
    }
    function close() {
        if (overlay.hidden) return false;
        overlay.hidden = true; app.classList.remove('farm-shop-open'); onChange(false);
        if (previousFocus?.isConnected) previousFocus.focus(); previousFocus = null; return true;
    }
    closeButton.addEventListener('click',close);
    grid.addEventListener('click',event => {
        const b = event.target.closest('button[data-action]');
        if (!b || b.disabled || overlay.hidden || document.hidden) return;
        const p = getPosition();
        const result = services.transact(b.dataset.action,b.dataset.crop,p.x,p.z);
        overlay.querySelector('[data-feedback]').textContent = result ? 'Transaction complete!' : 'Transaction unavailable.';
        refresh(); closeButton.focus(); if (result) onTransaction();
    });
    function keydown(event) {
        if (overlay.hidden) return;
        if (event.code === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); close(); }
        else if (event.code === 'Tab') {
            const buttons = [...overlay.querySelectorAll('button:not(:disabled)')];
            if (event.shiftKey && document.activeElement === buttons[0]) { event.preventDefault(); buttons.at(-1).focus(); }
            else if (!event.shiftKey && document.activeElement === buttons.at(-1)) { event.preventDefault(); buttons[0].focus(); }
        } else if (['KeyW','KeyA','KeyS','KeyD','KeyE','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.code)) { event.preventDefault(); event.stopImmediatePropagation(); }
    }
    window.addEventListener('keydown',keydown,true);
    return Object.freeze({ open, close, refresh, isOpen: () => !overlay.hidden, dispose() { close(); window.removeEventListener('keydown',keydown,true); overlay.remove(); } });
}