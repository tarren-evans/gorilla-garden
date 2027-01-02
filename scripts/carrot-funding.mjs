import assert from 'node:assert/strict';

// Earn setup funds through ordinary Farm 01 transactions.
export function earnCarrotCredits(state,plot,credits){
 const before=state.snapshot().coins;
 for(let i=0;i<credits;i+=10){
  if(!state.snapshot().seeds)assert.ok(state.collectSeeds());
  state.refillWater();
  assert.ok(state.plant(plot));assert.ok(state.waterPlot(plot));
  state.update(86400);assert.ok(state.harvest(plot));
  assert.equal(state.sellCarrots(1),10);
 }
 assert.equal(state.snapshot().coins,before+credits);
 state.refillWater();
}
