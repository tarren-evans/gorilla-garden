import {getSurfaceTexture} from './materials.js';
import {fitCollar} from './collars.js';
import * as THREE from 'three';
import {getDuckResident} from '../data/duck-residents.js';
export const DUCK_POSES=Object.freeze(['idle','walk','swim','dabble']);
const sphere=new THREE.SphereGeometry(1,20,14),smaller=new THREE.SphereGeometry(1,12,8);
export function createDuckModel(id,{scale=1}={}){
    const resident=getDuckResident(id);
    if(!resident||!Number.isFinite(scale)||scale<=0||scale>4)throw new RangeError('Invalid duck model');
    const a=resident.appearance,root=new THREE.Group();root.name='duck-'+id;
    root.userData={residentId:id,residentName:resident.name,permanent:true};root.scale.setScalar(scale);
    const mats=[],mat=color=>{const m=new THREE.MeshStandardMaterial({color,roughness:.83});mats.push(m);return m;};
    const body=mat(a.body),wing=mat(a.wing),neck=mat(a.neck),bill=mat(a.bill),feet=mat(0xd4934d),dark=mat(0x292724),glint=mat(0xfff8e8);
 for(const material of [body,wing,neck])material.map=getSurfaceTexture('feathers');
    function mesh(parent,g,m,p,s,name){const o=new THREE.Mesh(g,m);o.position.set(...p);o.scale.set(...s);o.name=name;parent.add(o);return o;}
    const rig=new THREE.Group();root.add(rig);
    mesh(rig,sphere,body,[0,.56,-.06],[.42,.34,.65],'body');
    mesh(rig,sphere,body,[0,.64,-.57],[.25,.15,.29],'tail').rotation.x=.28;
    for(const sign of [-1,1]){
        mesh(rig,sphere,wing,[sign*.32,.61,-.13],[.14,.235,.44],'wing');
        for(let i=0;i<3;i++)mesh(rig,smaller,body,[sign*.415,.57+i*.055,-.27-i*.065],[.024,.047,.16],'wing-feather');
    }
    const head=new THREE.Group();head.position.set(0,.67,.32);rig.add(head);
 fitCollar(head,resident,.181,.06,.21,.227,.08);
    mesh(head,sphere,neck,[0,.20,.06],[.205,.32,.22],'neck');
    mesh(head,sphere,a.pattern==='pied'?wing:body,[0,.43,.15],[.25,.235,.25],'head');
    mesh(head,sphere,bill,[0,.36,.40],[.19,.064,.23],'flat-bill');
    mesh(head,smaller,bill,[0,.318,.39],[.17,.039,.20],'lower-bill');
    for(const sign of [-1,1]){
        mesh(head,smaller,dark,[sign*.225,.475,.238],[.035,.049,.045],'eye');
        mesh(head,smaller,glint,[sign*.251,.488,.253],[.012,.014,.014],'eye-glint');
        mesh(head,smaller,dark,[sign*.09,.407,.47],[.016,.012,.022],'nostril');
    }
    const legs=[];
    for(const sign of [-1,1]){
        const leg=new THREE.Group();leg.position.set(sign*.16,.32,.03);root.add(leg);legs.push(leg);
        mesh(leg,smaller,feet,[0,-.13,0],[.046,.14,.045],'leg');
        mesh(leg,smaller,feet,[0,-.27,.09],[.125,.04,.16],'webbed-foot');
        for(const toe of [-1,0,1])mesh(leg,smaller,feet,[toe*.077,-.27,.18],[.049,.031,.078],'webbed-toe');
    }
    let disposed=false;
    function setPose(mode='idle',time=0){
        if(disposed)throw new Error('Duck model disposed');
        if(!DUCK_POSES.includes(mode)||!Number.isFinite(time)||time<0)throw new RangeError('Invalid duck pose');
        const swimming=mode==='swim'||mode==='dabble',walk=mode==='walk',gait=walk?Math.sin(time*7):0;
        rig.position.y=swimming?-.28+.018*Math.sin(time*2.7):.018*Math.abs(gait);
        rig.rotation.set(mode==='dabble'?.34*Math.pow(Math.max(0,Math.sin(time*2)),2):0,0,walk?.055*gait:0);
        head.rotation.set(mode==='dabble'?.52*Math.pow(Math.max(0,Math.sin(time*2)),2):.024*Math.sin(time*3),mode==='idle'?.11*Math.sin(time*1.7):0,0);
        for(let i=0;i<legs.length;i++){legs[i].visible=!swimming;legs[i].rotation.x=(i===0?gait:-gait)*.31;}
        return root;
    }
    function dispose(){if(disposed)return;disposed=true;root.removeFromParent();mats.forEach(m=>m.dispose());}
    setPose();return Object.freeze({root,resident,setPose,dispose});
}
