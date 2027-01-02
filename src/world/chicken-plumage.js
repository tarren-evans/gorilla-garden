// Deterministic, small game textures. No reference photographs are embedded.
const regions=new Set(['body','wing','neck','tail']);
const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
const rgb=n=>[(n>>16)&255,(n>>8)&255,n&255];
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const fract=n=>n-Math.floor(n);
const smooth=(lo,hi,n)=>{const t=clamp((n-lo)/(hi-lo));return t*t*(3-2*t);};

export function createChickenPlumage(appearance,region,size=128){
    if(!appearance||!regions.has(region)||!Number.isInteger(size)||size<32||size>256||
        !['mahogany','light-barred','dark-barred','gold-laced','copper','gold-hackle'].includes(appearance.pattern))
        throw new RangeError('Invalid chicken plumage');
    for(const id of ['body','accent','neck','tail'])if(!Number.isInteger(appearance[id])||appearance[id]<0||appearance[id]>0xffffff)
        throw new RangeError('Invalid feather color');
    const cols=size, rows=size, pixels=new Uint8Array(cols*rows*4);
    const base=rgb(region==='tail'?appearance.tail:region==='neck'?appearance.neck:appearance.body);
    const accent=rgb(appearance.accent);
    const dark=rgb(appearance.tail);
    const pattern=appearance.pattern;
    for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
        const u=(x+.5)/cols,v=(y+.5)/rows;
        const row=Math.floor(v*11);
        const cellX=fract(u*14+(row%2)*.5)-.5;
        const cellY=fract(v*11);
        const feather=1-clamp(Math.hypot(cellX*1.7,(cellY-.5)*1.6));
        const waves=Math.sin(u*2*Math.PI*14);
        const grain=.025*Math.sin((u*181+v*137)*Math.PI*2)+.025*Math.sin((u*59-v*83)*Math.PI*2);
        let color;
        if(pattern==='light-barred'||pattern==='dark-barred'){
            const freq=pattern==='light-barred'?12:10;
            const phase=v*freq+.14*Math.cos(u*Math.PI*2*14)+.055*Math.sin(u*Math.PI*2*28);
            const pale=smooth(.10,.32,fract(phase))*(1-smooth(pattern==='light-barred'?.74:.55,.96,fract(phase)));
            const shade=region==='tail'?mix(base,dark,.15):base;
            color=mix(shade,accent,pale*(pattern==='light-barred'?.91:.83));
        }else if(pattern==='gold-laced'&&region!=='neck'&&region!=='tail'){
            // Rounded gold centers edged with the darker base, offset like overlapping feathers.
            color=mix(base,accent,smooth(.19,.57,feather)*.88);
        }else if((pattern==='gold-hackle'||pattern==='gold-laced')&&region==='neck'){
            const stripe=smooth(.15,.72,Math.cos(u*Math.PI*2*18+Math.sin(v*7)*.45));
            color=mix(dark,accent,stripe*(pattern==='gold-hackle'?.95:.71));
        }else if(pattern==='gold-hackle'){
            color=mix(base,accent,region==='tail'?.06:.18*smooth(.25,.65,feather));
        }else{
            // Copper and mahogany get warm, individually shaded feather layers.
            const light=region==='tail'?.13:region==='neck'?.20:.26;
            color=mix(base,accent,light*smooth(.12,.62,feather));
            if(region==='tail')color=mix(color,dark,.32*smooth(-.2,.8,waves));
        }
        const shading=.89+.16*feather+grain+.031*Math.cos(2*Math.PI*(x*17/cols+y*29/rows+feather));
        const i=(y*cols+x)*4;
        for(let c=0;c<3;c++)pixels[i+c]=Math.round(clamp(color[c]*shading,0,255));
        pixels[i+3]=255;
    }
    return {width:cols,height:rows,pixels};
}
