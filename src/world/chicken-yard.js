// Build the union of all reserved gravel rectangles. No coincident/overlapping top faces.
export function chickenPathTiles(layout){
    const xs=[...new Set(layout.paths.flatMap(p=>[p.minX,p.maxX]))].sort((a,b)=>a-b);
    const zs=[...new Set(layout.paths.flatMap(p=>[p.minZ,p.maxZ]))].sort((a,b)=>a-b);
    const tiles=[];
    for(let j=1;j<zs.length;j++){
        const z=(zs[j-1]+zs[j])/2;let start=null;
        for(let i=1;i<=xs.length;i++){
            const x=i<xs.length?(xs[i-1]+xs[i])/2:Infinity;
            const inside=i<xs.length&&layout.paths.some(p=>x>p.minX&&x<p.maxX&&z>p.minZ&&z<p.maxZ);
            if(inside&&start===null)start=xs[i-1];
            if(!inside&&start!==null){
                if(xs[i-1]-start>1e-8&&zs[j]-zs[j-1]>1e-8)tiles.push({id:'chicken-gravel-'+tiles.length,minX:start,maxX:xs[i-1],minZ:zs[j-1],maxZ:zs[j]});
                start=null;
            }
        }
    }
    return tiles;
}

// Shared visual routine for all six residents; phase offsets are not personalities.
export function chickenYardPose(site,index,seconds){
    if(!Number.isFinite(seconds)||seconds<0||!Number.isInteger(index)||index<0)throw new RangeError('Invalid yard pose');
    const local=(seconds+index*2.15)%12;
    const walking=local<8, angle=2*Math.PI*Math.min(local,8)/8;
    const x=site.x+.25*Math.sin(angle),z=site.z+.25*(1-Math.cos(angle));
    return {x,z,yaw:walking?Math.atan2(Math.cos(angle),Math.sin(angle)):Math.PI/2,
        pose:walking?'walk':local<10?'peck':'idle',time:local>=8&&local<10?local-8:local};
}

// Four unobstructed stand points around the trough; its sign faces positive Z.
export function chickenWaterTargets(layout,range=2.25){
    const s=layout.structures.find(s=>s.id==='chicken-water');
    if(!s)return [];
    const {tile}=layout;
    return [[0,-s.depth/2-.9],[0,s.depth/2+.9],[-s.width/2-.9,0],[s.width/2+.9,0]]
        .map(([dx,dz],i)=>({type:'chicken-water',id:'chicken-water-'+i,x:tile.x+s.x+dx,z:tile.z+s.z+dz,range}));
}

// A little ambient forage variation: one worm per three roaming cycles, phase offset
// per resident. No edible resource, reward, timer change, or random simulation state.
export function chickenWormState(site,index,seconds){
    if(!Number.isFinite(seconds)||seconds<0||!Number.isInteger(index)||index<0)throw new RangeError('Invalid forage pose');
    const phase=seconds+index*2.15,cycle=Math.floor(phase/12),local=phase%12;
    const active=(cycle+index)%3===0;
    const stage=!active||local<6.2||local>=8.63?'hidden':local<8.27?'ground':'carried';
    // The bird faces positive X when pecking at its resting site.
    return {stage,x:site.x+.76,z:site.z,time:local};
}
