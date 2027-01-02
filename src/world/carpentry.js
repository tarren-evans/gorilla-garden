import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {getGardenMaterial} from './materials.js';

// Solid cedar infill from the wall plates to the ridge, inside the roof edges.
export function closeGable(group,width,depth,base,eave,peak,sideways=false){
    const w=width/2;
    const profile=new THREE.Shape();
    profile.moveTo(-w,base);
    profile.lineTo(w,base);
    profile.lineTo(w,eave);
    profile.lineTo(0,peak);
    profile.lineTo(-w,eave);
    profile.closePath();
    const geo=new THREE.ExtrudeGeometry(profile,{depth,bevelEnabled:false});
    geo.translate(0,0,-depth/2);
    const uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/2,uv.getY(i)/2);
    const panel=new THREE.Mesh(geo,getGardenMaterial(0xbc834d,'wood'));
    panel.name='Timber gable';
    if(sideways)panel.rotation.y=Math.PI/2;
    group.add(panel);
}

const boards=new Map();
export function finishTimber(group){
    group.traverse(m=>{
        if(!m.isMesh||m.material.map?.name!=='garden-wood'||!['BoxGeometry','RoundedBoxGeometry'].includes(m.geometry.type))return;
        const {width,height,depth}=m.geometry.parameters;
        const x=width*m.scale.x,y=height*m.scale.y,z=depth*m.scale.z;
        const key=[width,height,depth,x,y,z].join('/');
        if(!boards.has(key)){
            const geo=m.geometry.clone();
            const {position:p,normal:n,uv}=geo.attributes;
            const axis=y>=x&&y>=z?'y':x>=z?'x':'z';
            for(let i=0;i<p.count;i++){
                const a=p.getX(i)*m.scale.x,b=p.getY(i)*m.scale.y,c=p.getZ(i)*m.scale.z;
                const side=Math.abs(n.getX(i))>.7,top=Math.abs(n.getY(i))>.7;
                let along=axis==='x'?a:axis==='z'?c:b;
                let cross=axis==='y'?(side?c:a):(top?(axis==='x'?c:a):b);
                if((axis==='y'&&top)||(axis==='x'&&side)||(axis==='z'&&Math.abs(n.getZ(i))>.7)){
                    cross=side?c:a;along=top?c:b;
                }
                uv.setXY(i,.5+cross/1.08,.5+along/3.1);
            }
            boards.set(key,geo);
        }
        m.geometry=boards.get(key);
    });
}

// Merge static rails, posts and caps by finish. Keep gates independent.
export function batchFence(group,parts){
    const buckets=new Map();
    for(const m of parts){
        if(!buckets.has(m.material))buckets.set(m.material,[]);
        m.updateMatrix();
        buckets.get(m.material).push(m.geometry.clone().applyMatrix4(m.matrix));
        m.removeFromParent();
    }
    for(const [mat,pieces] of buckets){
        const fence=new THREE.Mesh(mergeGeometries(pieces),mat);
        fence.name='Split rail fence';
        group.add(fence);
        for(const g of pieces)g.dispose();
    }
}
