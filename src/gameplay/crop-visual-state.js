// Renderer-independent visual state shared by all annual crops.
export const CROP_STAGES = Object.freeze(['empty', 'planted', 'sprout', 'growing', 'mature']);
const states = Object.freeze(CROP_STAGES.map((stage, index) => Object.freeze({
    index, visible: index !== 0, seed: index === 1, watered: index >= 2,
    mature: index === 4, scale: index === 2 ? 0.35 : index === 3 ? 0.7 : 1
})));
export function getCropVisualState(stage) {
    const index = CROP_STAGES.indexOf(stage);
    if (index < 0) throw new Error(`Invalid crop stage: ${stage}`);
    return states[index];
}
