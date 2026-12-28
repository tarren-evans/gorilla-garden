// All stage timing remains owned by the shared annual crop engine.
import { getCropVisualState } from './crop-visual-state.js';

export function pumpkinVisualState(plot) {
    const state=getCropVisualState(plot?.stage ?? 'empty');
    return {
        seed:state.seed, wet:state.watered, plant:state.watered,
        scale:state.scale, flowers:state.index===3,
        unripe:state.index===3, ripe:state.mature
    };
}
