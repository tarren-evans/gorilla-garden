// Tree visuals follow the existing renewable lifecycle; no new timers.
export function orchardVisualState(plot) {
    const stage = plot?.stage, established = plot?.established === true;
    const active = ['planted','sprout','growing','mature'].includes(stage);
    const full = established || stage === 'mature';
    return {
        tree: active,
        wet: ['sprout','growing','mature'].includes(stage),
        scale: !active ? 1 : full ? 1 : stage === 'planted' ? .24 : stage === 'sprout' ? .42 : .75,
        flowers: active && (stage === 'growing' && !established || stage === 'sprout' && established),
        unripe: stage === 'growing' && established,
        ripe: stage === 'mature'
    };
}
