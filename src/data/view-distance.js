import {SKY} from '../world/countryside-sky-layout.js';

export const viewDistances = Object.freeze({
    full: Object.freeze({label:'Full Valley', clip:150, near:SKY.fogNear, far:SKY.fogFar}),
    balanced: Object.freeze({label:'Balanced', clip:100, near:38, far:96}),
    performance: Object.freeze({label:'Performance', clip:60, near:29, far:58})
});
export const validDistance = id => typeof id==='string' && Object.hasOwn(viewDistances,id) ? id : 'full';
