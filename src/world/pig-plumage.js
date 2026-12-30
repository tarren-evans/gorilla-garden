// A deterministic coat texture, projected over the body UVs; no separate 3D markings.
export function makePigCoatPixels(base,accent,size=128){
 if(!Number.isInteger(size)||size<16||size>1024)throw new RangeError('Invalid coat size');
 const rgb=n=>[(n>>16)&255,(n>>8)&255,n&255];
 const light=rgb(base),dark=rgb(accent),data=new Uint8Array(size*size*4);
 const spots=[[.16,.37,.105,.12],[.62,.42,.12,.10],[.73,.58,.065,.08]];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=(x+.5)/size,v=(y+.5)/size;
  const marked=spots.some(([cx,cy,rx,ry])=>{
   let dx=Math.abs(u-cx);dx=Math.min(dx,1-dx);
   const q=Math.pow(dx/rx,2)+Math.pow((v-cy)/ry,2);
   return q<1+.10*Math.sin(u*90+v*47)*Math.sin(v*70);
  });
  const c=marked?dark:light,j=(y*size+x)*4;data[j]=c[0];data[j+1]=c[1];data[j+2]=c[2];data[j+3]=255;
 }
 return data;
}
