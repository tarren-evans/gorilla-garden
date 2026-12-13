// Renewable crops reuse the annual stage vocabulary and lifecycle helpers.
// A successful harvest retains the plant; watering starts the next fruit cycle.
import { plantCrop, waterCrop, advanceCrop, harvestCrop } from './crop-engine.js';

export function createRenewablePlot(id) {
    return { id, cropId: null, stage: 'empty', elapsed: 0, established: false };
}
export function plantRenewable(plot, crop, available) {
    if (!crop || !Number.isFinite(crop.growthSeconds) || crop.growthSeconds <= 0 ||
        !Number.isFinite(crop.regrowthSeconds) || crop.regrowthSeconds <= 0 ||
        !Number.isSafeInteger(available) || available < 1) return false;
    return plantCrop(plot, available, p => { p.cropId = crop.id; p.established = false; });
}
export function waterRenewable(plot, available) {
    return Number.isSafeInteger(available) && available > 0 && waterCrop(plot, available);
}
export function advanceRenewable(plot, crop, delta) {
    if (!plot || !crop || plot.cropId !== crop.id) return;
    const duration = plot.established ? crop.regrowthSeconds : crop.growthSeconds;
    if (!Number.isFinite(duration) || duration <= 0) return;
    advanceCrop(plot, duration, delta);
}
export function harvestRenewable(plot, collect) {
    return harvestCrop(plot, collect, p => {
        p.established = true;
        p.stage = 'planted';
    });
}
