import {fitCollar} from './collars.js';
import * as THREE from 'three';
import { getChickenResident } from '../data/chicken-residents.js';
import { createChickenPlumage } from './chicken-plumage.js';

// Shared immutable meshes; every resident owns its own pose and materials.
const sphere=new THREE.SphereGeometry(1,24,16);
const featherSphere=new THREE.SphereGeometry(1,16,10);
const smallSphere=new THREE.SphereGeometry(1,12,8);
const legGeometry=new THREE.CylinderGeometry(1,1,1,8);
const beakGeometry=new THREE.ConeGeometry(1,1,5);
const yAxis=new THREE.Vector3(0,1,0);
const poseNames=Object.freeze(['idle','walk','peck','rest']);
export const CHICKEN_POSES=poseNames;

// Side-view comb silhouettes (local forward on the horizontal axis).
const combProfiles=Object.freeze({
    broad:[[-.24,0],[-.24,.13],[-.20,.25],[-.14,.19],[-.10,.36],[-.05,.29],[.02,.40],[.07,.32],[.13,.34],[.19,.23],[.22,.08],[.20,0]],
    upright:[[-.19,0],[-.20,.09],[-.16,.27],[-.08,.21],[-.03,.42],[.01,.28],[.08,.36],[.10,.21],[.16,.26],[.19,.06],[.17,0]],
    'folded-tall':[[-.22,0],[-.19,.12],[-.15,.23],[-.13,.46],[-.07,.35],[-.01,.42],[.03,.22],[.12,.34],[.17,.18],[.22,.05],[.20,0]],
    'low-folded':[[-.21,0],[-.22,.085],[-.16,.14],[-.10,.10],[-.06,.19],[.01,.105],[.08,.16],[.15,.13],[.21,.035],[.19,0]],
    serrated:[[-.23,0],[-.24,.08],[-.19,.21],[-.14,.135],[-.09,.28],[-.04,.17],[.01,.34],[.06,.20],[.11,.29],[.15,.18],[.21,.22],[.23,.03],[.21,0]],
    swept:[[-.24,0],[-.29,.085],[-.24,.18],[-.15,.17],[-.06,.14],[.03,.115],[.10,.15],[.17,.09],[.23,.03],[.22,0]]
});
const silhouettes=Object.freeze({
    becki:{body:[1,1,1],neck:1.07,tail:.95,wattle:1.10,combLean:-.04},
    barb:{body:[.97,1.02,1],neck:1.03,tail:1.0,wattle:.93,combLean:.02},
    pecker:{body:[1.05,1,1.03],neck:1.05,tail:.96,wattle:1.38,combLean:.28},
    ryder:{body:[1.12,1.02,1.04],neck:.94,tail:.85,wattle:.92,combLean:-.24},
    heihei:{body:[.98,.96,1.02],neck:.95,tail:1.22,wattle:1.0,combLean:.01},
    wynonna:{body:[1.02,1,1],neck:1.03,tail:.95,wattle:1.14,combLean:.40}
});
function combGeometry(profile){
    const shape=new THREE.Shape();
    profile.forEach(([x,y],i)=>i===0?shape.moveTo(x,y):shape.lineTo(x,y));
    shape.closePath();
    const geometry=new THREE.ExtrudeGeometry(shape,{depth:.065,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:1,steps:1,curveSegments:1});
    geometry.translate(0,0,-.0325);
    return geometry;
}
export function createChickenModel(id,{scale=.76}={}){
    const resident=getChickenResident(id);
    if(!resident||!Number.isFinite(scale)||scale<=0||scale>4)throw new RangeError('Invalid chicken model');
    const a=resident.appearance, form=silhouettes[id];
    const root=new THREE.Group();root.name='chicken-'+id;
    root.userData={residentId:id,residentName:resident.name,permanent:true};
    root.scale.setScalar(scale*a.scale);
    const materials=[],textures=[],ownedGeometries=[];
    function solid(color,roughness=.85){
        const m=new THREE.MeshStandardMaterial({color,roughness});materials.push(m);return m;
    }
    function plumage(region){
        const {width,height,pixels}=createChickenPlumage(a,region);
        const texture=new THREE.DataTexture(pixels,width,height,THREE.RGBAFormat);
        texture.colorSpace=THREE.SRGBColorSpace;
        texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearMipmapLinearFilter;
        texture.generateMipmaps=true;texture.needsUpdate=true;textures.push(texture);
        const m=new THREE.MeshStandardMaterial({map:texture,roughness:.90});materials.push(m);return m;
    }
    const bodyMat=plumage('body'),wingMat=plumage('wing'),neckMat=plumage('neck'),tailMat=plumage('tail');
    const combMat=solid(a.comb), faceMat=solid(a.comb,.94);
    const mouthMat=solid(a.beak),tipMat=solid(id==='pecker'?0x4b4e50:id==='heihei'?0x664533:a.beak);
    const irisMat=solid(a.eye,.55), pupilMat=solid(0x1c1714,.30),glintMat=solid(0xfff7dc,.25);
    const legMat=solid(id==='pecker'||id==='ryder'||id==='wynonna'?0xb1a078:0xcba45b);
    const cheekMat=solid(id==='wynonna'||id==='ryder'?0xc3b8a3:0x98674e);
    const chestMat=id==='heihei'?solid(0x382521):bodyMat;
    function mesh(parent,geometry,material,pos,sizes,name){
        const m=new THREE.Mesh(geometry,material);m.position.set(...pos);m.scale.set(...sizes);
        if(name)m.name=name;m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
    }
    const rig=new THREE.Group();rig.name='body-rig';root.add(rig);
    mesh(rig,sphere,bodyMat,[0,.76,-.07],[.44*form.body[0],.47*form.body[1],.60*form.body[2]],'body');
    const breast=mesh(rig,sphere,chestMat,[0,.83,.27],[.36,.40,.39],'breast');
    breast.rotation.x=-.22;
    const wings=[];
    for(const side of [-1,1]){
        const wing=new THREE.Group();wing.name=side<0?'left-wing':'right-wing';
        wing.position.set(side*.32,.79,-.04);rig.add(wing);wings.push(wing);
        const shape=mesh(wing,sphere,wingMat,[side*.07,0,-.04],[.17,.30,.44],'wing-coverts');
        shape.rotation.x=-.17;
        for(let i=0;i<4;i++){
            const f=mesh(wing,featherSphere,wingMat,[side*(.105-.008*i),-.13+i*.056,-.22-i*.045],[.085,.075,.26],'flight-feather-'+i);
            f.rotation.x=-.24-i*.08;
        }
    }
    const tail=new THREE.Group();tail.position.set(0,.97,-.48);rig.add(tail);tail.name='tail-rig';
    for(let i=-2;i<=2;i++){
        const base=new THREE.Vector3(i*.055,0,0);
        const tip=new THREE.Vector3(i*.12,.40*form.tail-Math.abs(i)*.045,-.43*form.tail);
        const mid=base.clone().add(tip).multiplyScalar(.5);
        const f=mesh(tail,featherSphere,tailMat,mid.toArray(),[.092,base.distanceTo(tip)*.67,.064],'tail-feather-'+(i+2));
        f.quaternion.setFromUnitVectors(yAxis,tip.clone().sub(base).normalize());
    }
    // A whole head/neck rig pivots about the shoulder during pecking.
    const head=new THREE.Group();head.name='head-rig';head.position.set(0,1.00,.27);rig.add(head);
 fitCollar(head,resident,.069*form.neck,.12,.272,.284,.135);
    mesh(head,sphere,neckMat,[0,.15*form.neck,.12],[.27,.38*form.neck,.28],'neck');
    const hy=.43*form.neck,hz=.27;
    mesh(head,sphere,neckMat,[0,hy,hz],[.235,.25,.24],'head');
    for(const side of [-1,1]){
        mesh(head,smallSphere,faceMat,[side*.175,hy-.015,hz+.095],[.062,.140,.132],'face');
        mesh(head,smallSphere,cheekMat,[side*.212,hy-.075,hz-.025],[.028,.050,.044],'ear-patch');
        mesh(head,smallSphere,irisMat,[side*.226,hy+.025,hz+.091],[.029,.064,.064],'eye-iris');
        mesh(head,smallSphere,pupilMat,[side*.247,hy+.025,hz+.102],[.021,.042,.042],'eye-pupil');
        mesh(head,smallSphere,glintMat,[side*.263,hy+.047,hz+.112],[.010,.014,.014],'eye-glint');
        const w=mesh(head,smallSphere,combMat,[side*.076,hy-.21,hz+.21],[.078,.145*form.wattle,.071],'wattle');
        w.rotation.z=side*.10;
    }
    const beak=mesh(head,beakGeometry,mouthMat,[0,hy-.04,hz+.29],[.108,.24,.096],'beak-upper');
    beak.rotation.x=Math.PI/2+.10;
    const lower=mesh(head,beakGeometry,tipMat,[0,hy-.11,hz+.26],[.081,.18,.059],'beak-lower');
    lower.rotation.x=Math.PI/2+.02;
    const cg=combGeometry(combProfiles[a.combShape]);ownedGeometries.push(cg);
    const comb=mesh(head,cg,combMat,[0,hy+.17,hz-.015],[1,1,1],'comb');
    comb.rotation.y=-Math.PI/2;comb.rotation.z=form.combLean;
    const legs=[];
    for(const side of [-1,1]){
        const leg=new THREE.Group();leg.name=side<0?'left-leg':'right-leg';
        leg.position.set(side*.185,.45,.015);root.add(leg);legs.push(leg);
        mesh(leg,legGeometry,legMat,[0,-.19,0],[.042,.38,.042],'shank');
        mesh(leg,smallSphere,legMat,[0,-.371,.015],[.058,.048,.074],'foot');
        for(let toe=-1;toe<=1;toe++){
            const m=mesh(leg,smallSphere,legMat,[toe*.050,-.382,.086],[.024,.024,.086],'toe-'+(toe+1));
            m.rotation.y=toe*.36;
        }
        const back=mesh(leg,smallSphere,legMat,[0,-.382,-.060],[.024,.024,.062],'rear-toe');
        back.rotation.y=side*.2;
    }
    let disposed=false;
    function setPose(mode='idle',seconds=0){
        if(disposed)throw new Error('Chicken model disposed');
        if(!poseNames.includes(mode)||!Number.isFinite(seconds)||seconds<0)throw new RangeError('Invalid chicken pose');
        const t=seconds;
        const gait=mode==='walk'?Math.sin(t*9):0;
        const peck=mode==='peck'?Math.pow(Math.max(0,Math.sin(t*5)),2):0;
        const rest=mode==='rest';
        rig.position.y=rest?-.19:mode==='walk'?.018*Math.abs(gait):.014*Math.sin(t*2.6)-peck*.12;
        rig.rotation.y=0;rig.rotation.x=rest?-.07:peck*.20;rig.rotation.z=mode==='walk'?.028*gait:0;
        head.rotation.x=peck*1.36+(rest?.10:mode==='walk'?.07*gait:.022*Math.sin(t*3.1));
        head.rotation.y=mode==='idle'?.12*Math.sin(t*1.31):0;
        head.rotation.z=0;
        tail.rotation.x=mode==='walk'?-.055*gait:rest?.12:.035*Math.sin(t*2.3);
        tail.rotation.y=.045*Math.sin(t*2.1);
        wings.forEach((w,i)=>{w.rotation.z=(i===0?-1:1)*(mode==='walk'?.045*Math.abs(gait):.012*Math.sin(t*2.7));});
        legs.forEach((leg,i)=>{
            const step=(i===0?gait:-gait)*.22;
            leg.rotation.x=step;
            leg.scale.y=rest?.61:1;
            leg.position.y=rest?.30:.45+Math.abs(step)*.32;
        });
        return root;
    }
    function dispose(){
        if(disposed)return;
        disposed=true;
        root.removeFromParent();
        for(const m of materials)m.dispose();
        for(const t of textures)t.dispose();
        for(const g of ownedGeometries)g.dispose();
    }
    setPose();
    return Object.freeze({root,resident,setPose,dispose});
}
