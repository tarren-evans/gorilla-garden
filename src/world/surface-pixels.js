// Tileable, deterministic surface detail; material tint remains authoritative.
export const SURFACES = Object.freeze(['grass', 'soil', 'wetSoil', 'leaf', 'wood', 'bark', 'canopy', 'water', 'paint', 'path', 'petal', 'pollen', 'enamel']);
const wrap = (n, period) => ((n % period) + period) % period;
function hash(x,y) { let n = Math.imul(x+17,374761393)^Math.imul(y+31,668265263); n=Math.imul(n^(n>>>13),1274126177); return ((n^(n>>>16))>>>0)/4294967296; }
function noise(u,v,n) {
    const x=u*n,y=v*n, a=Math.floor(x),b=Math.floor(y);
    let s=x-a,t=y-b; s=s*s*(3-2*s); t=t*t*(3-2*t);
    const h=(i,j)=>hash(wrap(i,n),wrap(j,n));
    return (h(a,b)*(1-s)+h(a+1,b)*s)*(1-t)+(h(a,b+1)*(1-s)+h(a+1,b+1)*s)*t;
}
export function createSurfacePixels(surface, size = 128) {
    if (!SURFACES.includes(surface) || !Number.isInteger(size) || size < 8 || size > 256) throw new Error('Invalid surface');
    const pixels=new Uint8Array(size*size*4);
    for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
        const u=x/size,v=y/size, tau=2*Math.PI;
        const broad=noise(u,v,5), mid=noise(u,v,16), fine=noise(u,v,48), grain=hash(x,y);
        let shade;
        if(surface==='grass') {
            shade=183+42*broad+23*mid+8*fine;
            // Overlapping tapered blades, with wrapped cell coordinates.
            for(let j=-1;j<=1;j++) for(let k=-1;k<=1;k++) {
                const a=Math.floor(u*16)+k,b=Math.floor(v*16)+j;
                const r=hash(wrap(a,16),wrap(b,16));
                const dx=u*16-a-.2-.6*r,dy=v*16-b-.15;
                const h=.65+.65*r, bend=(r-.5)*dy*.8;
                if(dy>=0 && dy<h && Math.abs(dx-bend)<.13*(1-dy/h)+.025) shade=142+105*r+20*dy/h;
            }
        } else if(surface==='soil'||surface==='wetSoil') {
            const wet=surface==='wetSoil';
            shade=(wet?165:185)+45*broad+30*mid+22*fine+8*grain;
            const a=Math.floor(u*32),b=Math.floor(v*32),r=hash(a,b);
            const dx=u*32-a-.25-.5*r,dy=v*32-b-.5;
            const d=Math.hypot(dx,dy*1.3);
            if(r>.64 && d<.23) shade+=(dy<0?25:-24)*(1-d/.23);
            if(wet && fine>.76) shade+=18;
        } else if(surface==='leaf') {
            const center=Math.abs(u-.5), ribs=Math.abs(Math.sin(tau*(v*5-center*3)));
            shade=190+35*broad+20*mid+8*fine;
            shade+=32*Math.exp(-center*100)+24*Math.exp(-ribs*12);
        } else if(surface==='bark') {
            const ridge=Math.sin(tau*(u*9+.10*Math.sin(tau*v)+.12*broad));
            shade=190+35*broad+18*mid+20*ridge-38*Math.pow(Math.max(0,-ridge),8);
        } else if(surface==='canopy') {
            shade=175+40*broad+15*mid;
            for(let j=-1;j<=1;j++) for(let k=-1;k<=1;k++) {
                const a=Math.floor(u*7)+k,b=Math.floor(v*7)+j,r=hash(wrap(a,7),wrap(b,7));
                const dx=u*7-a-.25-.5*r,dy=v*7-b-.5;
                const d=Math.hypot((dx+dy*(r-.5))/.43,dy/.66);
                if(d<1) shade=190+45*r+20*(1-d)-24*Math.pow(d,8)+12*Math.exp(-Math.abs(dx+dy*(r-.5))*35);
            }
        } else if(surface==='water') {
            shade=215+20*broad+18*Math.sin(tau*(v*5+.22*Math.sin(tau*u*3)))+8*mid;
        } else if(surface==='path') {
            shade=205+24*broad+12*mid+7*fine;
            for(let j=-1;j<=1;j++) for(let k=-1;k<=1;k++) {
                const a=Math.floor(u*12)+k,b=Math.floor(v*12)+j,r=hash(wrap(a,12),wrap(b,12));
                const dx=u*12-a-.2-.6*r,dy=v*12-b-.2-.6*hash(wrap(b,12),wrap(a,12));
                const d=Math.hypot(dx,dy*1.3)/(.16+.18*r);
                if(d<1) shade+= (18-45*Math.pow(d,6))*(1-d*.4);
            }
        } else if(surface==='petal') {
            const dx=u-.5,dy=v-.5,angle=Math.atan2(dy,dx),radius=Math.hypot(dx,dy);
            shade=210+24*broad+18*Math.cos(angle*6)*Math.min(1,radius*4)+12*Math.cos(radius*15);
        } else if(surface==='pollen') {
            shade=195+30*mid+25*fine+12*Math.cos(tau*u*9)*Math.cos(tau*v*9);
        } else if(surface==='enamel') {
            shade=208+22*broad+12*mid+15*Math.sin(tau*u)+8*Math.cos(tau*v*3);
        } else if(surface==='paint') {
            shade=224+18*broad+8*mid+4*fine;
        } else {
            const warp=.035*Math.sin(tau*v)+.018*Math.sin(tau*3*v);
            const ring=Math.sin(tau*(u+warp)*13+3*broad);
            shade=205+24*broad+18*mid+12*fine+16*ring;
            if(ring<-.85) shade-=24;
            const knot=Math.hypot((u-.62)*2,(v-.43)*.8);
            shade-=30*Math.exp(-knot*13)*(1+Math.cos(knot*150));
        }
        const i=(y*size+x)*4;
        pixels[i]=pixels[i+1]=pixels[i+2]=Math.round(Math.max(0,Math.min(255,shade)));
        pixels[i+3]=255;
    }
    return pixels;
}
