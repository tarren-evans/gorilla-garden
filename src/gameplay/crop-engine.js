// Shared annual-crop lifecycle. Inventory and persistence adapters remain in farming.js.
export function plantCrop(plot, available, initialize = () => {}) {
    if (!plot || plot.stage !== 'empty' || available < 1) return false;
    initialize(plot);
    plot.stage = 'planted';
    plot.elapsed = 0;
    return true;
}
export function waterCrop(plot, available) {
    if (!plot || plot.stage !== 'planted' || available < 1) return false;
    plot.stage = 'sprout';
    plot.elapsed = 0;
    return true;
}
export function advanceCrop(plot, duration, delta) {
    if (!Number.isFinite(delta) || delta <= 0 || !['sprout', 'growing'].includes(plot.stage)) return;
    plot.elapsed = Math.min(duration, plot.elapsed + delta);
    plot.stage = plot.elapsed >= duration ? 'mature' : plot.elapsed >= duration / 2 ? 'growing' : 'sprout';
}
export function harvestCrop(plot, collect, reset = () => {}) {
    if (!plot || plot.stage !== 'mature' || !collect(plot)) return false;
    plot.stage = 'empty';
    plot.elapsed = 0;
    reset(plot);
    return true;
}
// Dispatch exactly one interaction based on the pre-action stage.
export function interactWithCrop(plot, actions) {
    if (!plot) return null;
    const action = { empty: 'plant', planted: 'water', mature: 'harvest' }[plot.stage];
    return action && actions[action](plot.id) ? action : null;
}

// Reset the growing cycle. Annual crop adapters also return the seed.
export function loseGrowth(plot){
    if(!plot||!['planted','sprout','growing','mature'].includes(plot.stage))return false;
    plot.stage='planted';
    plot.elapsed=0;
    return true;
}
