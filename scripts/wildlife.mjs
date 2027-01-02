import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {recordings} from '../src/data/wildlife.js';

// Never contact third parties from a player's device. The service worker
// includes the finished files with the rest of the local game.
const out=process.argv.includes('--dev')?'public/wildlife':'dist/wildlife';
await mkdir(out,{recursive:true});
function rabbitClip(data){
 const fmt=data.indexOf('fmt ')+8,start=data.indexOf('data',fmt)+8;
 if(fmt<8||start<8||data.readUInt16LE(fmt)!==1||data.readUInt16LE(fmt+14)!==16)throw Error('Unexpected WAV');
 const channels=data.readUInt16LE(fmt+2),hz=data.readUInt32LE(fmt+4);
 if(![1,2].includes(channels)||hz<8000||hz>96000)throw Error('Unsupported channels');
 const stride=channels*2;
 const frames=Math.floor((data.length-start)/stride);
 // Pick the strongest two seconds of close-up rabbit sounds.
 const size=Math.min(2*hz,frames);
 let peak=0,first=0;
 for(let pos=0;pos+size<=frames;pos+=Math.floor(hz/4)){
  let power=0;
  for(let j=0;j<size;j+=8)power+=Math.abs(data.readInt16LE(start+(pos+j)*stride));
  if(power>peak){peak=power;first=pos;}
 }
 const wav=Buffer.alloc(44+size*2);
 wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
 wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);
 wav.writeUInt32LE(hz,24);wav.writeUInt32LE(hz*2,28);wav.writeUInt16LE(2,32);
 wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(size*2,40);
 for(let i=0;i<size;i++)wav.writeInt16LE(data.readInt16LE(start+(first+i)*stride),44+i*2);
 return wav;
}
const found={};
async function get(r){
 const file=r.key+(r.id===8?'.wav':'.ogg');
 try{
  let data=await readFile('public/wildlife/'+file).catch(()=>null);
  if(!data){
   const res=await fetch(r.url,{headers:{'User-Agent':'GorillaGarden/0.0.13 (https://github.com/tarren-evans/gorilla-garden)'},signal:AbortSignal.timeout(15000)});
   if(!res.ok)throw Error('HTTP '+res.status);
   data=Buffer.from(await res.arrayBuffer());
   if(r.id===8)data=rabbitClip(data);
  }
  if(data.length<1000||data.length>500000||data.toString('ascii',0,4)!==(r.id===8?'RIFF':'OggS'))throw Error('Invalid recording');
  await writeFile(out+'/'+file,data);
  found[r.id]=file;
  console.log('Animal recording:',r.key,data.length);
 }catch(e){console.warn('Fallback:',r.key,e.cause?.code||e.message);}
}
for(let i=0;i<recordings.length;i+=2)await Promise.all(recordings.slice(i,i+2).map(get));
await writeFile(out+'/index.json',JSON.stringify(found));
console.log('Bundled animal recordings:',Object.keys(found).length,'of',recordings.length);
