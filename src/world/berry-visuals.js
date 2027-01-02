import * as THREE from 'three';
import { getGardenMaterial } from './materials.js';
import { berryVisualState } from '../gameplay/berry-visual-state.js';

const sphere = new THREE.SphereGeometry(1, 8, 6);
const box = new THREE.BoxGeometry(1,1,1);
export function createBerryVisual(plot) {
    if (!['strawberry','blueberry'].includes(plot.cropType)) throw new Error('Invalid berry crop');
    const strawberry = plot.cropType === 'strawberry';
    const root = new THREE.Group(); root.name = `${plot.id}-berry`; root.position.y=.42; plot.group.add(root);
    const group = name => { const g=new THREE.Group(); g.name=name; root.add(g); return g; };
    const seed=group('seed'), foliage=group('foliage'), flowers=group('flowers'), unripe=group('unripe'), ripe=group('ripe'), wet=group('wet');
    function mesh(parent,geometry,color,surface,x,y,z,w,h,d) {
        const m=new THREE.Mesh(geometry,getGardenMaterial(color,surface));
        m.position.set(x,y,z); m.scale.set(w,h,d); parent.add(m); return m;
    }
    mesh(seed,sphere,0xc6a46b,null,0,.04,0,.08,.04,.08);
    mesh(wet,box,0x50321e,'wetSoil',0,.002,0,2.38,.015,2.38);
    const count=strawberry?6:8;
    for(let i=0;i<count;i++) {
        const a=i*Math.PI*2/count, x=Math.cos(a), z=Math.sin(a);
        const leaf=mesh(foliage,sphere,i%2?0x438536:0x73b947,'leaf',x*.43,strawberry?.20:.72,z*.43,strawberry?.32:.48,strawberry?.10:.38,strawberry?.20:.42);
        leaf.rotation.y=-a;
        if(!strawberry) mesh(foliage,box,0x805332,'wood',x*.18,.34,z*.18,.07,.68,.07);
    }
    mesh(foliage,sphere,0x559c3b,'leaf',0,strawberry?.22:.94,0,.36,strawberry?.16:.43,.36);
    for(let i=0;i<(strawberry?3:4);i++) {
        const a=i*Math.PI*2/(strawberry?3:4), x=Math.cos(a)*.55,z=Math.sin(a)*.55,y=strawberry?.31:.85;
        mesh(flowers,sphere,0xfff5dc,'petal',x,y,z,.10,.045,.10);
        mesh(flowers,sphere,0xe8b747,null,x,y+.04,z,.035,.025,.035);
        mesh(unripe,sphere,0x9ebc65,'fruit',x,y-.10,z,.09,.10,.09);
        for(let j=0;j<(strawberry?1:3);j++) {
            // Blueberry clusters sit outside the dense foliage, not inside its leaf spheres.
            const angle = a + (j-1)*.16;
            const fx = strawberry ? x+(j-1)*.10 : Math.cos(angle)*.99;
            const fz = strawberry ? z : Math.sin(angle)*.99;
            const fy = strawberry ? y-.12+(j%2)*.08 : .94+(j%2)*.13;
            mesh(ripe,sphere,strawberry?0xd94332:0x485ab0,strawberry?'strawberry':'fruit',fx,fy,fz,strawberry?.15:.12,strawberry?.20:.12,strawberry?.15:.12);
            mesh(ripe,sphere,strawberry?0x438536:0x34427e,null,fx,fy+(strawberry?.17:.105),fz,.065,.025,.065);
        }
    }
    let previous='';
    function update(state) {
        const v=berryVisualState(state), key=JSON.stringify(v);
        if(key===previous) return false;
        previous=key;
        for(const [g,visible] of [[seed,v.seed],[foliage,v.foliage],[flowers,v.flowers],[unripe,v.unripe],[ripe,v.ripe],[wet,v.wet]]) g.visible=visible;
        foliage.scale.setScalar(v.scale);
        flowers.scale.setScalar(v.scale);
        return true;
    }
    update(null);
    return {root,update};
}
