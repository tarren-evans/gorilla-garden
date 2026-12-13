import { isConnectionOpen } from './connections.js';

// A connection is usable only when both farms exist and progression permits it.
export function createConnectionAccess(connection, state, loadedFarms, gate) {
    let requested = false;
    const eligible = () => loadedFarms.has(connection.from) &&
        loadedFarms.has(connection.to) && isConnectionOpen(connection, state);
    function sync(animate = true) {
        if (!eligible() || requested) return false;
        gate.open(animate);
        requested = true;
        return true;
    }
    return Object.freeze({
        sync,
        update(delta) { if (requested) gate.update(delta); },
        canTraverse() { return requested && eligible() && gate.isOpen(); }
    });
}
