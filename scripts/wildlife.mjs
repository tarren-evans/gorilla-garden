import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {recordings} from '../src/data/wildlife.js';

// Vite copies the committed pack as-is. A partial cache must never ship.
const base=process.argv.includes('--dev')?'public':'dist';
const read=name=>readFile(base+'/wildlife/'+name);
const index=JSON.parse(await read('index.json'));
assert.equal(Object.keys(index).length,recordings.length);
let total=0;
for(const {id,key} of recordings){
 const name=key+'.wav';
 assert.equal(index[id],name);
 const wav=await read(name);
 assert.equal(wav.toString('ascii',0,4),'RIFF',name);
 assert.equal(wav.toString('ascii',8,16),'WAVEfmt ',name);
 assert.equal(wav.readUInt32LE(4),wav.length-8,name);
 assert.equal(wav.readUInt16LE(20),1,name);
 assert.equal(wav.readUInt16LE(22),1,name);
 assert.equal(wav.readUInt32LE(24),32000,name);
 assert.equal(wav.readUInt16LE(34),16,name);
 assert.equal(wav.toString('ascii',36,40),'data',name);
 assert.equal(wav.readUInt32LE(40),wav.length-44,name);
 let peak=0,sum=0;
 for(let i=44;i<wav.length;i+=2){
  const sample=wav.readInt16LE(i)/32768;
  peak=Math.max(peak,Math.abs(sample));sum+=sample*sample;
 }
 const size=(wav.length-44)/2;
 assert.ok(size>=8000&&size<=96000&&peak<.96&&Math.sqrt(sum/size)>.012,name+' silent, clipped or invalid length');
 if(base==='dist')assert.ok(wav.equals(await readFile('public/wildlife/'+name)),name);
 total+=wav.length;
}
console.log('PASS',recordings.length,'offline animal calls,',total,'bytes');
