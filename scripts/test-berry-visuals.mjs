import assert from 'node:assert/strict';
import { berryVisualState as visual } from '../src/gameplay/berry-visual-state.js';
import { createBerryGameplay } from '../src/gameplay/berry-gameplay.js';
const resources={water:4,berries:{strawberry:{seeds:1,produce:0,harvested:0,sold:0},blueberry:{seeds:1,produce:0,harvested:0,sold:0}}};
const game=createBerryGameplay(resources,()=>true);
for(const [id,duration,repeat] of [['farm-3-plot-1',60,30],['farm-3-plot-5',90,45]]) {
 const v=()=>visual(game.getPlot(id));
 assert.equal(v().foliage,false); assert.equal(v().seed,false);
 assert.equal(game.plant(id),true); assert.equal(v().seed,true);
 assert.equal(game.water(id),true); assert.equal(v().wet,true); assert.equal(v().scale,.34);
 game.advance(duration/2); assert.equal(v().flowers,true); assert.equal(v().scale,.72);
 game.advance(duration/2); assert.equal(v().ripe,true); assert.equal(v().scale,1);
 assert.equal(game.harvest(id),true); assert.equal(v().foliage,true); assert.equal(v().ripe,false); assert.equal(v().seed,false); assert.equal(v().wet,false); assert.equal(v().scale,1);
 assert.equal(game.water(id),true); assert.equal(v().flowers,true); assert.equal(v().scale,1);
 game.advance(repeat/2); assert.equal(v().unripe,true); assert.equal(v().ripe,false);
 game.advance(repeat/2); assert.equal(v().ripe,true); assert.equal(game.harvest(id),true); assert.equal(v().foliage,true);
}
console.log('Berry visual states: initial growth, flowers, ripe fruit, retained foliage and repeat growth PASS');
