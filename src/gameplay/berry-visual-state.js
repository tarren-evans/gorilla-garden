// Renewable plants keep their foliage after each harvest.
export function berryVisualState(plot) {
    const stage = plot?.stage;
    const established = plot?.established === true;
    const growing = stage === 'sprout' || stage === 'growing';
    const mature = stage === 'mature';
    const planted = stage === 'planted';
    const active = growing || mature || planted;
    return {
        seed: planted && !established,
        wet: growing || mature,
        foliage: active && (established || growing || mature),
        scale: established || mature ? 1 : stage === 'growing' ? .72 : .34,
        flowers: stage === 'growing' || (established && stage === 'sprout'),
        unripe: stage === 'growing' && established,
        ripe: mature
    };
}
