// Tileable, deterministic surface detail; material tint remains authoritative.
export const SURFACES = Object.freeze(['grass', 'soil', 'wetSoil', 'leaf', 'wood', 'bark', 'canopy', 'water', 'paint', 'path', 'petal', 'pollen', 'enamel', 'denim', 'cotton', 'straw', 'leather', 'coat','fleece','feathers','down', 'fruit', 'pineapple', 'corn', 'strawberry', 'banana', 'mud', 'sand', 'endgrain']);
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
        if(surface==='denim'){
            const twill=Math.sin(tau*(26*u+36*v));
            shade=214+18*broad+11*mid+14*twill+11*grain;
        } else if(surface==='cotton'){
            const weave=Math.cos(tau*u*24)*Math.cos(tau*v*24);
            shade=229+10*broad+6*mid+10*weave+7*grain;
        } else if(surface==='straw'){
            const row=Math.floor(v*15), t=v*15-row;
            const braid=Math.cos(tau*(u*12+(row%2 ? .5 : 0)+t*.24));
            shade=211+18*mid+16*braid+15*Math.sin(Math.PI*t)-27*Math.exp(-18*t);
        } else if(surface==='leather'){
            shade=211+25*broad+15*mid+9*grain-21*Math.max(0,.46-fine);
        } else if(surface==='coat'){
            // Short strokes follow the grain, with a second layer of guard hairs.
            const flow=u+.025*broad+.009*mid;
            shade=203+23*broad+14*mid+24*noise(flow*6,v,13)+12*grain;
        } else if(surface==='down'){
            shade=207+20*broad+19*mid+28*noise(4*u+.13*mid,v,21)+9*grain;
        } else if(surface==='fleece'){
            const curl=Math.sin(tau*(12*u+mid*.7))*Math.cos(tau*(12*v+broad*2));
            shade=218+21*broad+16*mid+11*curl+13*grain;
        } else if(surface==='feathers'){
            const row=v*9,edge=(u*18+.5*Math.floor(row))%1-.5;
            const fan=row%1-.86*edge*edge;
            shade=219+17*broad+11*mid+14*fan+6*Math.cos(tau*fan*6)-18*Math.exp(-130*fan*fan);
        } else if(surface==='pineapple'){
            // Two intersecting diagonals wrap the entire fruit without separate scales.
            const t=v*6+.05*mid;
            const a=wrap(u*9+t,1)-.5,b=wrap(u*9-t,1)-.5;
            const edge=Math.max(Math.abs(a),Math.abs(b));
            const eye=Math.hypot(a,b);
            shade=229+24*(a-b)+19*mid-1443*edge**4-66*Math.exp(-54*eye*eye);
        } else if(surface==='corn'){
            const a=Math.abs(wrap(u*12+.03*mid,1)-.5);
            const b=wrap(v*16+.08*broad,1)-.5;
            shade=236+18*mid+36*b-76*((2*a)**5+(2*b)**6);
        } else if(surface==='strawberry'){
            const row=Math.floor(v*8);
            const dx=wrap(u*13+.5*(row%2)+.13*mid,1)-.5,dy=wrap(v*8,1)-.5;
            const seed=Math.hypot(dx*1.2,dy);
            shade=215+26*broad+13*mid-62*Math.exp(-19*seed*seed);
            if(seed<.118)shade=251;
        } else if(surface==='banana'){
            shade=226+19*broad+10*mid+9*Math.cos(tau*(5*v+.045*mid));
            if(grain>.974&&mid>.48)shade-=53;
        } else if(surface==='fruit'){
            shade=195+30*broad+16*mid+21*Math.sin(Math.PI*v)+8*grain;
            if(grain>.98)shade-=36;
        } else if(surface==='grass') {
            shade=166+57*broad+32*mid+15*fine+8*grain;
            // Soft layered fans with individual blades leaning into the wind.
            for(let j=-1;j<=0;j++) for(let k=-1;k<=1;k++) {
                const a=Math.floor(u*23)+k,b=Math.floor(v*23)+j;
                const r=hash(wrap(a,23),wrap(b,23)),q=hash(wrap(b,23),wrap(a,23));
                const dx=u*23-a-.18-.64*r,dy=v*23-b-.35*q;
                const t=dy/(.58+.9*r);
                if(t<0||t>=1)continue;
                const sway=dx-(q-.47)*t*.8;
                const strand=Math.min(Math.abs(sway),Math.abs(Math.abs(sway)-.32*t));
                const coverage=Math.max(0,1-strand/(.16*(1-t)+.07));
                shade+=coverage*(107*t-52+40*(r-.5));
            }
        } else if(surface==='mud'){
            const pool=.72*broad+.22*mid+.06*fine;
            shade=114+125*pool+28*grain;
            if(pool>.59)shade=202+24*broad+13*mid;
            if(Math.abs(pool-.593)<.012)shade+=38;
            if(pool<.59&&pool>.565)shade-=24;
        } else if(surface==='endgrain'){
            const radius=Math.hypot(u-.46+.035*mid,v-.57+.027*broad);
            const rings=Math.cos(tau*(radius*12+.17*broad));
            shade=218+17*broad+14*grain+12*rings-43*Math.max(0,rings)**6;
        } else if(surface==='soil'||surface==='wetSoil') {
            const wet=surface==='wetSoil';
            const ridge=Math.sin(tau*(v*5+.08*broad+.045*mid));
            shade=(wet?135:163)+49*broad+34*mid+25*fine+18*grain+16*ridge;
            if(wet&&broad+.18*mid>.78)shade+=32;
            const a=Math.floor(u*32),b=Math.floor(v*32),r=hash(a,b);
            const dx=u*32-a-.25-.5*r,dy=v*32-b-.5;
            const d=Math.hypot(dx,dy*1.3);
            if(r>.53 && d<.32) shade+=(dy<0?37:-46)*(1-d/.38);
            if(wet && fine>.76) shade+=18;
        } else if(surface==='leaf') {
            const center=Math.abs(u-.5), ribs=Math.abs(Math.sin(tau*(v*4-center*2.3+.12*broad)));
            shade=190+35*broad+20*mid+8*fine;
            shade+=42*Math.exp(-center*65)+30*Math.exp(-ribs*6);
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
            const wave=Math.cos(tau*(v*6+.17*Math.sin(tau*u*2)+.38*broad));
            const light=Math.sin(tau*(v*13+.35*mid+.25*Math.cos(tau*u*3)));
            shade=154+52*broad+14*wave+16*mid+9*light;
            if(wave>.84&&mid>.55)shade=249;
        } else if(surface==='sand'){
            const ripple=Math.sin(tau*(v*8+.26*broad+.145*mid));
            shade=183+28*broad+13*mid+12*fine+28*grain+5*ripple;
            if(grain<.028)shade-=49;
        } else if(surface==='path') {
            shade=187+38*broad+17*mid+12*fine+10*grain;
            for(let j=-1;j<=1;j++) for(let k=-1;k<=1;k++) {
                const a=Math.floor(u*9)+k,b=Math.floor(v*9)+j,r=hash(wrap(a,9),wrap(b,9));
                const dx=u*9-a-.2-.6*r,dy=v*9-b-.2-.6*hash(wrap(b,9),wrap(a,9));
                const d=Math.hypot(dx,dy*1.3)/(.16+.18*r);
                if(d<1) shade+= (16+15*r-58*Math.pow(d,6)-30*dy)*(1-d*.35);
            }
        } else if(surface==='petal') {
            const dx=u-.5,dy=v-.5,angle=Math.atan2(dy,dx),radius=Math.hypot(dx,dy);
            shade=210+24*broad+18*Math.cos(angle*6)*Math.min(1,radius*4)+12*Math.cos(radius*15);
        } else if(surface==='pollen') {
            shade=195+30*mid+25*fine+12*Math.cos(tau*u*9)*Math.cos(tau*v*9);
        } else if(surface==='enamel') {
            shade=208+22*broad+12*mid+15*Math.sin(tau*u)+8*Math.cos(tau*v*3);
        } else if(surface==='paint') {
            shade=212+23*broad+13*mid+8*fine+9*noise(6*u+.09*mid,v,10);
        } else {
            const warp=.035*Math.sin(tau*v)+.018*Math.sin(tau*3*v);
            const ring=Math.sin(tau*(u+warp)*13+3*broad);
            const fiber=noise((u+warp)*5,v,17);
            shade=197+22*broad+13*mid+22*fiber+9*fine+15*ring;
            if(ring<-.85) shade-=16;
            const knot=Math.hypot((u-.62)*2,(v-.43)*.8);
            shade-=30*Math.exp(-knot*13)*(1+Math.cos(knot*150));
        }
        const i=(y*size+x)*4;
        pixels[i]=pixels[i+1]=pixels[i+2]=Math.round(Math.max(0,Math.min(255,shade)));
        if(surface==='grass'){
            pixels[i]=Math.max(0,Math.min(255,shade+35*(broad-.53)));
            pixels[i+2]=Math.max(0,Math.min(255,shade+46*(.55-broad)));
        }
        if(surface==='pineapple')pixels[i+1]*=.72+.28* Math.min(1,shade/240);
        if(surface==='water'){
            pixels[i]=Math.min(255,shade*.65+Math.max(0,shade-229)*5);
            pixels[i+1]=Math.min(255,shade+29);
            pixels[i+2]=Math.min(255,shade+43);
        }
        pixels[i+3]=255;
    }
    return pixels;
}
