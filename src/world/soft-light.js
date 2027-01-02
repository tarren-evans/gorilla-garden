import {lanterns} from './lanterns.js';
import * as T from 'three';

// Bake ground contact into one mask per tile, in local coordinates.
// Red stores extra afternoon shade, green stores ambient occlusion.
export function shadeFarm(farm,path){
 const group=farm.garden.group, size=192, span=26, unit=span/size;
 const data=new Uint8Array(size*size*4);
 function stamp(x,z,w,h,blur,strength,channel=1){
  const left=Math.max(0,Math.floor((13+x-w-blur)/unit));
  const right=Math.min(size,Math.ceil((13+x+w+blur)/unit));
  const top=Math.max(0,Math.floor((13+z-h-blur)/unit));
  const bottom=Math.min(size,Math.ceil((13+z+h+blur)/unit));
  for(let j=top;j<bottom;j++)for(let i=left;i<right;i++){
   const dx=Math.max(0,Math.abs((i+.5)*unit-13-x)-w);
   const dz=Math.max(0,Math.abs((j+.5)*unit-13-z)-h);
   const a=Math.max(0,1-(dx*dx+dz*dz)/(blur*blur));
   const k=4*(j*size+i)+channel;
   data[k]=Math.max(data[k],Math.round(strength*a*a));
  }
 }
 for(const o of farm.obstacles??farm.collisions.obstacles){
  if(/pond|gate|fence/.test(o.id))continue;
  const x=(o.minX+o.maxX)/2-farm.tile.x,z=(o.minZ+o.maxZ)/2-farm.tile.z;
  const w=(o.maxX-o.minX)/2,h=(o.maxZ-o.minZ)/2;
  stamp(x,z,w,h,.85,172);
  const tall=/shelter|shop|barn|stand|hutch|coop|tree|grove|house/.test(o.id);
  const reach=tall?2.3:.66;
  for(let i=1;i<=5;i++)stamp(x+i*reach*.2,z-i*reach*.16,w,h,.28+.04*i,186-i*7,0);
  if(/tree|grove/.test(o.id))stamp(x+1.4,z-1.1,.5,.5,2.1,166,0);
 }
 for(const [x,z] of group.userData.posts??[]){
  stamp(x,z,.11,.11,.62,176);
  for(let i=1;i<=5;i++)stamp(x+i*.23,z-i*.18,.09,.09,.32+i*.024,173-i*9,0);
 }
 const map=new T.DataTexture(data,size,size);
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
 map.generateMipmaps=true;map.needsUpdate=true;
 const ground=group.getObjectByName('Meadow turf');
 const extra={value:0},quality={value:0};
 // Both surfaces use the same local coordinates, independent of texture tiling.
 for(const mesh of [ground,path]){
  const material=mesh.material=mesh.material.clone();
  material.userData.shade=extra;
  material.userData.quality=quality;
  material.aoMap=map;
  material.onBeforeCompile=shader=>{
   shader.uniforms.afternoon=extra;
   shader.uniforms.enhanced=quality;
   shader.vertexShader='varying vec2 tileUv;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n tileUv=position.xz/26.0+0.5;');
   shader.fragmentShader='varying vec2 tileUv; uniform float afternoon, enhanced;\n'+shader.fragmentShader.replace('#include <aomap_fragment>',[
    'vec2 shadeMask=texture2D(aoMap,tileUv).rg;',
    'float occlusion=shadeMask.g*(0.21+0.56*enhanced);',
    'reflectedLight.indirectDiffuse *= 1.0-occlusion;',
    'reflectedLight.directDiffuse *= (1.0-0.5*occlusion)*(1.0-afternoon*shadeMask.r);'
   ].join('\n'));
  };
 }
 // Shade the inner seam where the raised timber meets the soil.
 for(const {group:plot} of farm.garden.plots){
  const first=plot.children[0];
  const soil=first?.isMesh?first:first?.children[0];
  if(!soil?.isMesh||soil.material.map?.name!=='garden-soil')continue;
  const material=soil.material=soil.material.clone();
  material.onBeforeCompile=shader=>{
   shader.uniforms.enhanced=quality;
   shader.vertexShader='varying vec2 soilXZ;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n soilXZ=abs(position.xz);');
   shader.fragmentShader='varying vec2 soilXZ; uniform float enhanced;\n'+shader.fragmentShader.replace('#include <color_fragment>',
    '#include <color_fragment>\n diffuseColor.rgb *= 1.0-enhanced*0.53*smoothstep(0.84,1.22,max(soilXZ.x,soilXZ.y));');
  };
 }
 return ground;
}

export function farmLighting(scene,world,ambient,sun,storage){
 function read(k){try{return storage.getItem(k);}catch{return null;}}
 let enhanced=read('gg-graphics')==='Enhanced',spooky=read('gg-night')!=='Off';
 const sparks=new T.BufferGeometry(),points=new Float32Array(48*3);
 sparks.setAttribute('position',new T.BufferAttribute(points,3));
 const pixels=new Uint8Array(16*16*4);
 for(let i=0;i<256;i++){
  const r=Math.hypot(i%16-7.5,Math.floor(i/16)-7.5)/8;
  pixels[i*4+1]=255*Math.max(0,1-r*r)**3;
 }
 const glow=new T.DataTexture(pixels,16,16);
 glow.magFilter=glow.minFilter=T.LinearFilter;glow.needsUpdate=true;
 const guide=lanterns(world,glow);
 const lights=new T.Points(sparks,new T.PointsMaterial({alphaMap:glow,color:0xffed87,size:.155,transparent:true,depthWrite:false}));
 lights.frustumCulled=false;lights.visible=false;scene.add(lights);
 const day=new T.Color(0xfff9e8),moon=new T.Color(0xbabfff),peach=new T.Color(0xffccc4);
 const grass=new T.Color(0x859d67),violet=new T.Color(0x725587);
 const layers=new Map();
 let revision=-1;
 function update(time,wet){
  const dark=T.MathUtils.smoothstep(time,165,259)*(1-T.MathUtils.smoothstep(time,300,360));
  const dusk=4*dark*(1-dark);
  ambient.color.copy(day).lerp(peach,dusk*.46).lerp(moon,dark);
  ambient.groundColor.copy(grass).lerp(violet,dark);
  sun.position.set(-15,25-10*dusk,12);
  if(revision!==world.navigation.revision){
   revision=world.navigation.revision;
   for(const id of world.getLoadedFarmIds()){
    if(!layers.has(id))layers.set(id,world.getLoadedFarm(id).garden.group.getObjectByName('Meadow turf'));
   }
  }
  for(const layer of layers.values())if(layer){
   layer.material.userData.shade.value=enhanced?(1-dark)*(1-wet*.8):0;
   layer.material.userData.quality.value=enhanced?1:0;
  }
  if(enhanced){
   const key=(1-dark)*(1-.8*wet);
   ambient.intensity=2-dark*.62-wet*.15-.37*key;
   sun.intensity=2.2-dark*1.35-wet*.73+.74*key;
   sun.position.x=-21;
  }
  guide(dark);
  const gloom=spooky?T.MathUtils.smoothstep(time,211,213)*(1-T.MathUtils.smoothstep(time,333,345)):0;
  const indoors=world.homestead.userData.house.inside(world.player.position);
  if(!enhanced){
   ambient.intensity=2-dark*.62-wet*.15;
   sun.intensity=2.2-dark*1.35-wet*.73;
  }
  ambient.intensity*=1-gloom*(indoors?.12:.64);
  sun.intensity*=1-gloom*(indoors?.18:.76);
  lights.visible=enhanced&&dark>.08&&!world.isAtHome();
  if(!lights.visible)return;
  lights.material.opacity=dark*.86;
  const p=world.player.position;
  for(let i=0;i<48;i++){
   const wrap=v=>T.MathUtils.euclideanModulo(v+10,20)-10;
   points[i*3]=p.x+wrap(i*7.321+Math.sin(time*.7+i)-p.x);
   points[i*3+1]=.94+.53*Math.sin(i*4+time*1.4);
   points[i*3+2]=p.z+wrap(i*13.171+Math.cos(time*.52+i)-p.z);
  }
  sparks.attributes.position.needsUpdate=true;
 }
 function caption(key){return key==='graphics'?'Graphics · '+(enhanced?'Enhanced':'Standard'):'Night chase · '+(spooky?'On':'Off');}
 document.addEventListener('click',event=>{
  const b=event.target.closest?.('[data-valley]');
  if(!b)return;
  const key=b.dataset.valley;
  if(key==='graphics')enhanced=!enhanced;else spooky=!spooky;
  b.textContent=caption(key);
  try{storage.setItem('gg-'+key,key==='graphics'?(enhanced?'Enhanced':'Standard'):(spooky?'On':'Off'));}catch{}
 });
 return {update,get spooky(){return spooky;},settings:()=>'<div class="valley-options">'+['graphics','night'].map(k=>'<button type="button" class="garden-menu-button secondary" data-valley="'+k+'">'+caption(k)+'</button>').join('')+'</div>'};
}
