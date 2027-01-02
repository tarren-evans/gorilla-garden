import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const scope='https://example.test/gorilla-garden/';
const handlers={},data=new Map();
let offline=false;
const self={registration:{scope},location:new URL(scope),clients:{claim(){}},addEventListener:(k,v)=>handlers[k]=v};
const caches={open:()=>({match:k=>data.get(k)?.clone(),put:(k,v)=>data.set(k,v.clone())}),keys:()=>[],delete:()=>data.clear()};
const fetch=url=>{
 if(offline)throw Error('Cache miss '+url);
 return new Response(readFileSync('dist/'+url.slice(scope.length)));
};
vm.runInNewContext(readFileSync('dist/sw.js','utf8'),{self,caches,fetch,URL,crypto});
for(const name of ['install','activate']){
 let pending;
 handlers[name]({waitUntil(p){pending=p;}});
 await pending;
}
offline=true;
const calls=await data.get(scope+'wildlife/index.json').clone().json();
assert.equal(Object.keys(calls).length,9);
for(const key of ['horse','geese','hen','dog','mallard','cow','sheep','pig','rabbit']){
 const file=key+'.wav';
 assert.ok(Object.values(calls).includes(file));
 const cached=data.get(scope+'wildlife/'+file);
 assert.ok(cached&&Buffer.from(await cached.clone().arrayBuffer()).equals(readFileSync('public/wildlife/'+file)),file);
}
for(const url of [scope,...data.keys()]){
 let result;
 handlers.fetch({request:{url,method:'GET',mode:url===scope?'navigate':'same-origin'},respondWith(p){result=p;}});
 assert((await result).ok);
}
console.log('PASS offline navigation and '+data.size+' verified cached assets');
