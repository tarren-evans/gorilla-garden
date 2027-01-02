import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {recordings} from '../src/data/wildlife.js';

// Never contact third parties from a player's device. The service worker
// includes the finished files with the rest of the local game.
const out=process.argv.includes('--dev')?'public/wildlife':'dist/wildlife';
await mkdir(out,{recursive:true});
function rabbitClip(data,convertedOnce=false){
 const fmt=data.indexOf('fmt ')+8;
 let start=0;
 for(let pos=12;pos+8<=data.length;){
  if(data.toString('ascii',pos,pos+4)==='data'){start=pos+8;break;}
  const bytes=data.readUInt32LE(pos+4);
  pos+=8+bytes+(bytes%2);
 }
 const format=fmt>=8?data.readUInt16LE(fmt):0;
 const encoding=format===65534?data.readUInt16LE(fmt+24):format;
 const bits=data.readUInt16LE(fmt+14);
 const pcm=encoding===1&&[16,24,32].includes(bits);
 const floating=encoding===3&&bits===32;
 if(!start||(!pcm&&!floating)){
  console.log('Converting WAV',format,encoding,bits,start);
  if(convertedOnce)throw Error("Invalid converted WAV");
  const converted=spawnSync('ffmpeg',['-loglevel','error','-f','wav','-i','pipe:0','-ac','1','-ar','22050','-c:a','pcm_s16le','-f','wav','pipe:1'],{input:data,maxBuffer:5000000,timeout:12000});
  if(converted.status===0&&converted.stdout.readUInt16LE(20)===1)return rabbitClip(converted.stdout,true);
  // Browsers can decode additional WAV types. Limit playback to a short excerpt.
  if(data.toString('ascii',0,4)==='RIFF'&&data.toString('ascii',8,12)==='WAVE'&&data.length<7500000)return data;
  throw Error('Unexpected WAV');
 }
 const channels=data.readUInt16LE(fmt+2),hz=data.readUInt32LE(fmt+4);
 if(![1,2].includes(channels)||hz<8000||hz>96000)throw Error('Unsupported channels');
 const stride=channels*bits/8;
 const frames=Math.floor(Math.min(data.length-start,data.readUInt32LE(start-4))/stride);
 if(frames<1)throw Error('No audio frames');
 function sample(frame){
  const pos=start+frame*stride;
  if(!floating)return data.readInt16LE(pos+bits/8-2);
  return Math.round(Math.max(-1,Math.min(1,data.readFloatLE(pos)))*32767);
 }
 // Pick the strongest two seconds of close-up rabbit sounds.
 const size=Math.min(2*hz,frames);
 let peak=0,first=0;
 for(let pos=0;pos+size<=frames;pos+=Math.floor(hz/4)){
  let power=0;
  for(let j=0;j<size;j+=8)power+=Math.abs(sample(pos+j));
  if(power>peak){peak=power;first=pos;}
 }
 const wav=Buffer.alloc(44+size*2);
 wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
 wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);
 wav.writeUInt32LE(hz,24);wav.writeUInt32LE(hz*2,28);wav.writeUInt16LE(2,32);
 wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(size*2,40);
 for(let i=0;i<size;i++)wav.writeInt16LE(sample(first+i),44+i*2);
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
  if(data.length<1000||data.length>(r.id===8?7500000:500000)||data.toString('ascii',0,4)!==(r.id===8?'RIFF':'OggS'))throw Error('Invalid recording');
  await writeFile(out+'/'+file,data);
  found[r.id]=file;
  console.log('Animal recording:',r.key,data.length);
 }catch(e){console.warn('Fallback:',r.key,e.cause?.code||e.message);}
}
for(let i=0;i<recordings.length;i+=2)await Promise.all(recordings.slice(i,i+2).map(get));
await writeFile(out+'/index.json',JSON.stringify(found));
console.log('Bundled animal recordings:',Object.keys(found).length,'of',recordings.length);
