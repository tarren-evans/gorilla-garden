import assert from 'node:assert/strict';
import * as T from 'three';
import {createWorldRuntime} from '../src/world/runtime.js';
const scene=new T.Scene();
const w=createWorldRuntime(scene,{sheepPreview:true,pigPreview:true,dairyPreview:true,horsePreview:true});
for(let id=1;id<=12;id++){
 if(id>1)w.commitExpansion(w.prepareExpansion(id),false);
 if(id>1&&id<6)continue;
 let scores=[];
 const roots=id===1?['Oakland','Rue','Fiona','Kona','Ziggy'].map(name=>scene.getObjectByName(name)):
  Array.from(w.getLoadedFarm(id).residents.values(),r=>{r.model.setPose('idle',0);return r.model.root;});
 for(const root of roots){
  root.updateWorldMatrix(true,true);
  const tag=root.getObjectByName('collar-tag'),face=tag.children[0];
  const dir=new T.Vector3(0,.14,1).normalize().transformDirection(root.matrixWorld);
  let clear=0;
  for(const x of [-.41,0,.41])for(const y of [-.34,0,.34]){
   const origin=face.localToWorld(new T.Vector3(x,y,0)).addScaledVector(dir,3);
   const first=new T.Raycaster(origin,dir.clone().negate()).intersectObject(root,true).find(h=>{let p=h.object;while(p){if(!p.visible)return false;p=p.parent;}return true});
   if(first?.object===face)clear++;
  }
  scores.push(clear);
 }
 assert.ok(scores.every(score=>score===9),'Obstructed front tag on farm '+id+' '+scores);
}
