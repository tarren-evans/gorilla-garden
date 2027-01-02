import {shadeResidents} from './contact-shade.js';
import * as THREE from 'three';
import {countrysideHeight} from './countryside-layout.js';
import {getSurfaceTexture} from './materials.js';

// A single textured turf surface. Bake contact shade once when the farm opens.
const turf=new THREE.MeshLambertMaterial({map:getSurfaceTexture('grass'),vertexColors:true});
const leaves=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
const blades=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
const meadowColors=[0x92cc58,0x88cb5b,0x83c960,0x95c957,0xa6ca57,0x91c95d,0x72c277,0x92cd65,
    0x88c95d,0x9bc45b,0x8dcc64,0x95cb5f,0x6fc868,0x5bb765,0x72c766];
const flowers=[0xffdb58,0xfff6ce,0xe988bd,0xffb5ba,0xff9737,0xffd44b,0xb7aeff,0xff96b8,
    0xfaf4e0,0xfcb479,0xfff6ba,0xbd98ff,0xff7754,0xffb12e,0xffda38];
const puff=new THREE.IcosahedronGeometry(1,0).attributes.position;
const tau=2*Math.PI;
function batch(){
    const pos=[],rgb=[];
    const color=new THREE.Color();
    function point(x,y,z,tint,k=1){
        pos.push(x,y,z);
        color.setHex(tint).multiplyScalar(k).toArray(rgb,rgb.length);
    }
    function blob(x,y,z,w,h,d,tint){
        for(let i=0;i<puff.count;i++){
            const dy=puff.getY(i);
            point(x+w*puff.getX(i),y+h*dy,z+d*puff.getZ(i),tint,.84+.16*dy);
        }
    }
    function mesh(name,mat){
        const g=new THREE.BufferGeometry();
        g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
        g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
        if(mat===leaves)g.computeVertexNormals();
        const m=new THREE.Mesh(g,mat);
        m.name=name;
        return m;
    }
    return {point,blob,mesh};
}
function plantTree(batch,x,y,z,s,angle,tropical){
    const {point,blob}=batch;
    for(let i=0;i<6;i++){
        const a=angle+tau*i/6,b=a+tau/6;
        const foot=t=>point(x+.24*s*Math.cos(t),y-.06,z+.24*s*Math.sin(t),0x7c4c2f);
        const top=t=>point(x+s*(.14+.12*Math.cos(t)),y+2.65*s,z+.12*s*Math.sin(t),0xac7040);
        foot(a);top(a);top(b);foot(a);top(b);foot(b);
    }
    for(let i=0;i<5;i++){
        const a=angle+i*2.4,r=i===4?0:.63*s;
        const tint=(tropical?[0x196740,0x207e46,0x3e9948,0x45a54a,0x72b938]:
            [0x357947,0x50883a,0x589746,0x77ae3d,0x90bf47])[i];
        blob(x+.14*s+Math.sin(a)*r,y+(2.28+i*.26)*s,z+Math.cos(a)*r,1.19*s,1.05*s,1.15*s,tint);
    }
}
export function dressMeadow(farm,pathDistance){
    shadeResidents(farm);
    const root=farm.garden.group,{id,tile}=farm;
    const ground=root.children.find(o=>o.material?.map?.name==='garden-grass');
    const sites=(farm.obstacles??farm.collisions.obstacles).map(o=>({
        x:(o.minX+o.maxX)/2-tile.x,z:(o.minZ+o.maxZ)/2-tile.z,
        w:(o.maxX-o.minX)/2,h:(o.maxZ-o.minZ)/2,
        reach:/shop|shelter|stand|barn|coop|hutch|tree|grove/.test(o.id)?1.65:.85
    }));
    const wall=(x,z,s)=>Math.max(Math.abs(x-s.x)-s.w,Math.abs(z-s.z)-s.h);
    const mud=farm.id===10?farm.layout.mud:null;
    function clear(x,z,pad){
        if(pathDistance(x,z)>-pad-.1)return false;
        if(mud&&Math.hypot((x-mud.x)/(mud.width/2+pad),(z-mud.z)/(mud.depth/2+pad))<1)return false;
        return !sites.some(s=>wall(x,z,s)<pad);
    }
    const geo=new THREE.PlaneGeometry(26,26,78,78);
    geo.rotateX(-Math.PI/2);
    const p=geo.attributes.position,colors=[];
    const base=new THREE.Color(meadowColors[id-1]),color=new THREE.Color();
    const shadeSpots=[],verge=new THREE.Color(0x76b950);
    let seed=id*4729;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const border=batch(),grass=batch();
    const groundY=.10;
    const entrance=(x,z)=>id===1&&z<-9.5&&Math.abs(x-6)<3.55;
    for(const o of farm.obstacles??farm.collisions.obstacles){
        if(/tree|grove/.test(o.id))shadeSpots.push([(o.minX+o.maxX)/2-tile.x+.63,(o.minZ+o.maxZ)/2-tile.z-.52,2.48]);
    }
    // Stay in this tile's half of the buffer. Leave every crossing unobstructed.
    for(let side=0;side<4;side++){
        const axis=side%2,sign=side<2?-1:1;
        const here=(dist,t)=>axis?[t,sign*dist]:[sign*dist,t];
        for(const dir of [-1,1]){
            const [tx,tz]=here(14.15,dir*(5.6+rand()*5.6));
            if(rand()<.86&&!entrance(tx,tz)){
                const s=.68+rand()*.36;
                plantTree(border,tx,countrysideHeight(tile.x+tx,tile.z+tz),tz,s,rand()*tau,id>=13);
                shadeSpots.push([tx,tz,2.3*s]);
            }
            for(let j=0;j<8;j++){
                const [x,z]=here(12.65+rand()*1.6,dir*(3.9+rand()*8.5));
                if(entrance(x,z))continue;
                const y=countrysideHeight(tile.x+x,tile.z+z),r=.29+rand()*.52;
                border.blob(x,y+r*.43,z,r,r*.75,r*.83,j%3===0?0x76a936:0x4b923e);
                shadeSpots.push([x,z,r*1.7]);
            }
        }
        // Interior wildflowers, stones and broad leaves only along free borders.
        for(let j=0;j<14;j++){
            const t=rand()*21-10;
            if(Math.abs(t)<3.1)continue;
            const [x,z]=here(10.4+rand()*.93,t);
            if(!clear(x,z,.64)||entrance(x,z))continue;
            if(j%5===1){
                for(let leaf=0;leaf<3;leaf++){
                    const a=leaf*2.4,r=.29+rand()*.19;
                    border.blob(x+.21*Math.sin(a),.16+.15*leaf,z+.23*Math.cos(a),r,r*.9,r,leaf===2?0x8dbb43:0x418342);
                }
                shadeSpots.push([x,z,.81]);
                continue;
            }
            shadeSpots.push([x,z,.65]);
            if(j%4===0)border.blob(x,.19,z,.34,.19,.28,0xaca78a);
            for(let k=0;k<7;k++){
                const a=k*2.4,h=.25+rand()*.28;
                const tipX=x+.35*Math.cos(a),tipZ=z+.35*Math.sin(a);
                border.point(x,.1,z,0x377634);
                border.point(tipX,.1+h,tipZ,0x9bcb44);
                border.point(x+.17*Math.sin(a),.15,z-.17*Math.cos(a),0x549927);
            }
            if(j%4===0)continue;
            for(let k=0;k<3;k++){
                const u=x+(k-1)*.23,v=z+rand()*.21,h=.40+rand()*.26;
                border.point(u-.023,.1,v,0x428335);border.point(u,h,v,0x70ab34);border.point(u+.023,.1,v,0x428335);
                for(let n=0;n<6;n++){
                    const a=n*tau/6,dx=Math.sin(a),dz=Math.cos(a);
                    border.point(u,h,v,0xffcc4e);
                    for(const bend of [-1,1])border.point(u+.131*dx+.07*bend*dz,h+.062+.058*dz,v+.131*dz-.07*bend*dx,k===1?0xfff3c9:flowers[id-1]);
                }
            }
        }
    }
    for(let i=0;i<p.count;i++){
        const x=p.getX(i),z=p.getZ(i);
        const edge=Math.abs(Math.max(Math.abs(x),Math.abs(z))-12);
        let shade=Math.abs(x)>2.1&&Math.abs(z)>2.1?.21*Math.max(0,1-edge/.65):0;
        for(const s of sites){
            const d=wall(x-s.reach*.24,z+s.reach*.19,s);
            shade=Math.max(shade,.44*Math.max(0,1-Math.max(0,d)/s.reach)**2);
        }
        for(const [u,v,r] of shadeSpots){
            shade=Math.max(shade,.38*Math.max(0,1-((x-u)**2+(z-v)**2)/(r*r)));
        }
        const patch=Math.cos(x*.6+z*.4+id)*Math.sin(z*.83-x*.21);
        color.copy(base).lerp(verge,Math.max(0,1-edge/.86)*.38);
        color.multiplyScalar((1-shade)*(.97+.07*patch+.027*Math.sin(x*2+z)));
        color.r*=1+.08*patch;
        color.toArray(colors,colors.length);
    }
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    ground.geometry=geo;ground.material=turf;ground.position.y=groundY;ground.name='Meadow turf';
    for(let i=0;i<1650;i++){
        const x=rand()*23.6-11.8,z=rand()*23.6-11.8;
        if(!clear(x,z,.14))continue;
        const h=(.05+.095*rand())*(Math.max(Math.abs(x),Math.abs(z))>10?1.45:1);
        for(let j=0;j<4;j++){
            const a=j*2.4+rand(),dx=Math.cos(a),dz=Math.sin(a);
            grass.point(x-.025*dz,.099,z+.025*dx,meadowColors[id-1],.6);
            grass.point(x+.025*dz,.099,z-.025*dx,meadowColors[id-1],.67);
            grass.point(x+h*dx,.1+h*(.66+.56*rand()),z+h*dz,meadowColors[id-1],1.28);
        }
    }
    const detail=new THREE.LOD();
    detail.name='Near meadow';
    detail.addLevel(grass.mesh('Grass tufts',blades),0);
    detail.addLevel(new THREE.Group(),34,.12);
    root.add(border.mesh('Farm border',leaves),detail);
}

// Use the farm palette and geometry on the lane, in the yard and beyond the fences.
// The terrain's two-unit triangles are the height reference even on steep slopes.
export function finishCountryside(parent,geometry,grid,woodland,verge,lane,homeX,homeZ,hill){
    const {position:p,color:c}=geometry.attributes,stride=grid.columns+1;
    const index=(x,z)=>Math.floor((x-grid.minX)/2)+Math.floor((z-grid.minZ)/2)*stride;
    function height(x,z){
        const i=index(x,z),u=(x-p.getX(i))/2,v=(z-p.getZ(i))/2;
        const middle=u*p.getY(i+1)+v*p.getY(i+stride);
        return u+v<1?middle+(1-u-v)*p.getY(i):(1-v)*p.getY(i+1)+(1-u)*p.getY(i+stride)+(u+v-1)*p.getY(i+stride+1);
    }
    function shade(x,z,r){
        const k=index(x,z);
        for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
            const i=k+a+b*stride;
            const t=((p.getX(i)-x-.33)**2+(p.getZ(i)-z+.18)**2)/(r*r);
            if(t>=1)continue;
            const f=.68+.32*t;
            c.setXYZ(i,c.getX(i)*f,c.getY(i)*f,c.getZ(i)*f);
        }
    }
    for(const pt of woodland)shade(pt.x,pt.z,(pt.kind==='bush'||pt.kind==='flowers'?1.35:2.65)*pt.scale);
    for(const [x,,z,w] of verge)if(w>.34)shade(x,z,1.25);
    let seed=1701;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const border=batch(),patches=new Map();
    function tuft(x,y,z){
        const cx=Math.round(x/20)*20,cz=Math.round(z/20)*20,key=cx+','+cz;
        if(!patches.has(key))patches.set(key,{cx,cz,grass:batch()});
        const {grass}=patches.get(key),h=.066+.114*rand();
        for(let j=0;j<3;j++){
            const a=j*2.4+rand(),u=Math.sin(a),v=Math.cos(a);
            grass.point(x-cx-.03*v,y-.013,z-cz+.03*u,0x70b94e,.67);
            grass.point(x-cx+.03*v,y-.013,z-cz-.03*u,0x86c758,.76);
            grass.point(x-cx+h*u,y+h,z-cz+h*v,0x99cd5b,1.14);
        }
    }
    for(const side of [-1,1])for(let i=2;i<lane.length-3;i++){
        const q=lane[i],offset=r=>[q.x+side*r*q.dx,q.z+side*r*q.dz];
        for(let k=0;k<6;k++){
            const [x,z]=offset(1.65+rand()*4.8);
            tuft(x,height(x,z),z);
        }
        if(i<17||i>294)continue;
        if(i%40===(side===1?11:31)){
            const [x,z]=offset(4.7);
            if(z>-24||z<-39&&x>48)continue;
            plantTree(border,x,height(x,z),z,.73+rand()*.37,i,false);
            shade(x,z,2.65);
        }
        if(i%4===1&&rand()<.66){
            const [x,z]=offset(2.72+rand()*1.3),y=height(x,z),r=.27+rand()*.5;
            border.blob(x,y+r*.34,z,r,r*.68,r*.86,i%3?0x4d923e:0x76a936);
            shade(x,z,1.53);
            if(rand()<.66)for(let k=-1;k<=1;k++)border.blob(x+k*r*.49,y+r*(1-.14*Math.abs(k)),z,.105,.117,.106,flowers[i%flowers.length]);
        }
    }
    for(let i=0;i<1900;i++){
        const x=rand()*21.9-10.95,z=rand()*17.8-8.9;
        if(Math.abs(x)<2.22||z<.2&&Math.abs(x)<4.8||Math.abs(Math.abs(x)-7.2)<1.3&&Math.abs(z-.35)<1.2)continue;
        tuft(homeX+x,hill+.1,homeZ+z);
    }
    for(const [cx,cz] of verge.filter(([, , ,w])=>w>.34).map(([x,,z])=>[x,z])){
        for(let i=0;i<13;i++){
            const x=cx+rand()*2.7-1.35,z=cz+rand()*1.6-.8;
            tuft(x,height(x,z),z);
        }
    }
    parent.add(border.mesh('Hilltop lane hedges',leaves));
    for(const {cx,cz,grass} of patches.values()){
        const detail=new THREE.LOD();
        detail.position.set(cx,0,cz);
        detail.addLevel(grass.mesh('Meadow fringe',blades),0);
        detail.addLevel(new THREE.Group(),34,.1);
        parent.add(detail);
    }
}
