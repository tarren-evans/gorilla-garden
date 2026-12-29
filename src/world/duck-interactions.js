// Shared action approaches, independent of rendering and save state.
export function duckStationTargets(layout,range=2.25){
    if(!Number.isFinite(range)||range<=0)throw new RangeError('Invalid station range');
    const {tile,approaches,structures}=layout;
    const target=(type,id,x,z)=>({type:'duck-'+type,id:'duck-'+id,x:tile.x+x,z:tile.z+z,range});
    const result=['shop','nests','feeder'].map(id=>target(id,id,approaches[id].x,approaches[id].z));
    const s=structures.find(s=>s.id==='duck-water');
    if(s)for(const [i,[dx,dz]] of [[0,-s.depth/2-.9],[0,s.depth/2+.9],[-s.width/2-.9,0],[s.width/2+.9,0]].entries())result.push(target('water','water-'+i,s.x+dx,s.z+dz));
    return result;
}
