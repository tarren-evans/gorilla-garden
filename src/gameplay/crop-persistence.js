// Shared annual crop save validation and offline time normalization.
export function validCropProgress(plot, duration) {
    if (!plot || !Number.isFinite(duration) || duration <= 0 || !Number.isFinite(plot.elapsed) || plot.elapsed < 0) return false;
    switch (plot.stage) {
        case 'empty': case 'planted': return plot.elapsed === 0;
        case 'sprout': return plot.elapsed < duration / 2;
        case 'growing': return plot.elapsed >= duration / 2 && plot.elapsed < duration;
        case 'mature': return plot.elapsed === duration;
        default: return false;
    }
}
export function normalizeOfflineSeconds(seconds, maximum = 86400) {
    return Number.isFinite(seconds) && seconds > 0 ? Math.min(seconds, maximum) : 0;
}
