import assert from 'node:assert/strict';
import {OrthographicCamera} from 'three';
import {createOverheadControls,OVERHEAD_SETTINGS} from '../src/player/overhead-controls.js';
const camera=new OrthographicCamera(-16,16,9,-9,.1,150);
let overhead=true,centered=0;
const controls=createOverheadControls({camera,button:new EventTarget(),viewport:new EventTarget(),
 isOverhead:()=>overhead,recenterOnPlayer:()=>centered++});
controls.zoomBy(.1);assert(camera.zoom>1);
controls.zoomBy(-.1);assert(Math.abs(camera.zoom-1)<1e-8);
controls.zoomBy(10);assert.equal(camera.zoom,OVERHEAD_SETTINGS.maxZoom);
controls.zoomBy(-10);assert.equal(camera.zoom,OVERHEAD_SETTINGS.minZoom);
controls.recenter();assert.equal(camera.zoom,1);assert.equal(centered,1);
overhead=false;controls.zoomBy(.5);assert.equal(camera.zoom,1);
console.log('PASS overhead zoom direction, limits, recenter, first-person isolation');
