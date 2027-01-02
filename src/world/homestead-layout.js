import {CatmullRomCurve3,Vector3} from 'three';
// The original bridge opens onto an eastbound orchard lane.
export const bridgeX=6,homeX=60,homeZ=-49,hill=4.5;
export const rise=x=>hill*Math.min(1,Math.max(0,(x-10)/36));
const curve=new CatmullRomCurve3([[6,-22],[6.35,-25],[9,-28.6],[15,-30.6],[25,-30],[38,-33.8],[49,-32.4],[56,-33.6],[59.3,-36.3],[60,-40]].map(([x,z])=>new Vector3(x,0,z)));
export const lane=curve.getSpacedPoints(320).map((p,i,points)=>{
    const prev=points[Math.max(0,i-1)],next=points[Math.min(320,i+1)];
    const normal=i===0||i===320?new Vector3(1,0,0):new Vector3(prev.z-next.z,0,next.x-prev.x).normalize();
    return {x:p.x,z:p.z,dx:normal.x,dz:normal.z};
});
const segments=[];
for(let i=0;i<320;i+=8){
    const {x,z}=lane[i],dx=lane[i+8].x-x,dz=lane[i+8].z-z;
    segments.push({x,z,dx,dz,len:dx*dx+dz*dz});
}
export function laneDistance(x,z){
    let best=Infinity;
    for(const a of segments){
        const u=x-a.x,v=z-a.z,t=Math.max(0,Math.min(1,(u*a.dx+v*a.dz)/a.len));
        best=Math.min(best,(u-t*a.dx)**2+(v-t*a.dz)**2);
    }
    return Math.sqrt(best);
}
export const homeRegions=[
    {minX:bridgeX-1.39,maxX:bridgeX+1.39,minZ:-22,maxZ:-10.7},
    {minX:4,maxX:62,minZ:-41,maxZ:-22,contains:(x,z)=>laneDistance(x,z)<=1.38},
    {minX:homeX-10.3,maxX:homeX+10.3,minZ:homeZ-24.3,maxZ:homeZ+8.3}
];
export const atHome=(x,z)=>z<-12&&homeRegions.some(r=>x>=r.minX&&x<=r.maxX&&z>=r.minZ&&z<=r.maxZ&&(!r.contains||r.contains(x,z)));
export function insideHouse(x,z){
 return Math.abs(x-homeX)<4.55&&z<homeZ-1.62&&z>homeZ-7.98;
}
export function elevation(x,z){
 if(z>=-23)return 0;
 const dx=Math.abs(x-homeX),dz=z-homeZ;
 if(insideHouse(x,z)||dx<3.65&&dz<=-.13&&dz>=-1.62)return hill+.36;
 if(dx<1.36&&dz>-.13&&dz<.61)return hill+.36*(.61-dz)/.74;
 if(dx<1.36&&dz<=-7.98&&dz>-9.18)return hill+.36*(dz+9.18)/1.2;
 return rise(x);
}
export function yardDistance(x,z){
    return Math.min(Math.hypot(Math.max(0,Math.abs(x-homeX)-11),Math.max(0,Math.abs(z-homeZ+8)-17)),
        x>=-10&&x<=76&&z>=-56&&z<=-12?Math.max(0,laneDistance(x,z)-1.5):Infinity);
}
export const kennelSites=[[-7.2,.35],[7.2,.35]];
export const yardTrees=[[-9,-23],[9,-23],[-8.7,-6.4],[8.7,-6.4],[-9,5.9],[9,5.9]];
export const homeSolids=[];
function solid(id,x,z,w,d){
    homeSolids.push({id,minX:homeX+x-w/2,maxX:homeX+x+w/2,minZ:homeZ+z-d/2,maxZ:homeZ+z+d/2});
}
for(const s of [-1,1]){
 solid('side wall '+s,s*4.55,-4.8,.18,6.54);
 for(const z of [-1.62,-7.98])solid('wall '+s+' '+z,s*2.8,z,3.5,.18);
 solid('porch rail '+s,2.5*s,-.24,2.27,.2);
 solid('porch edge '+s,3.61*s,-.92,.12,1.4);
}
export const furniture=[
 ['bed',-3.49,-6.25,1.69,2.76],
 ['hearth',-1.88,-7.32,1.56,1.08],
 ['kitchen',2.8,-7.22,3.06,1.13],
 ['sofa',-2.91,-2.6,2.76,1.06],
 ['dresser',3.09,-2.31,2.15,.86]
];
for(const item of furniture)solid(...item);
kennelSites.forEach(([x,z],i)=>solid('kennel-'+i,x,z,2.46,2.28));
yardTrees.forEach(([x,z],i)=>solid('yard tree-'+i,x,z,.68,.68));

solid('sandbox',5,-13,4.5,3.6);
solid('swing frame',4,-21,6,1.7);
solid('seesaw',-5,-21,4.6,1.1);
