import { getFarmConnections, CONNECTION_SETTINGS } from './connections.js';

export const FENCE_POST = Object.freeze({ width: .28, capWidth: .38 });
export const GATE_POST = Object.freeze({ width: .32, capWidth: .40 });

// Only explicitly enabled neighbors get openings; future farms stay fenced.
export function farmFenceOpenings(farmId, enabledNeighbors, exterior = {}) {
    const result = { ...exterior };
    const connections = getFarmConnections(farmId);
    for (const neighbor of enabledNeighbors) {
        const c = connections.find(c => c.from === neighbor || c.to === neighbor);
        if (!c) throw new RangeError(`Not a neighbor: ${neighbor}`);
        const gate = c.from === farmId ? c.fromGate : c.toGate;
        result[gate.direction] = c.width / 2;
    }
    return Object.freeze(result);
}

export function openingClearance(halfWidth, postWidth = GATE_POST.capWidth) {
    if (!Number.isFinite(halfWidth) || !Number.isFinite(postWidth) || postWidth <= 0 || halfWidth * 2 <= postWidth + 2 * CONNECTION_SETTINGS.playerRadius) throw new RangeError('Insufficient opening');
    return halfWidth * 2 - postWidth - 2 * CONNECTION_SETTINGS.playerRadius;
}
