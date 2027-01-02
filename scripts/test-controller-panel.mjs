import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {createPreferences} from '../src/data/preferences.js';
// Supply Vite's asset prefix when testing the UI module directly in Node.
const hook=registerHooks({load(url,context,next){
 const result=next(url,context);
 return url.endsWith('/ui/navigation.js')?{...result,source:String(result.source).replace('import.meta.env.BASE_URL',"'./'")}:result;
}});
const {createGameNavigation}=await import('../src/ui/navigation.js');
hook.deregister();
class Element extends EventTarget{
 constructor(){super();this.open=false;this.children=[];this.parts={};this.classList={toggle(){},contains(){return false;}};}
 append(...items){this.children.push(...items);}
 appendChild(item){this.append(item);}
 setAttribute(k,v){this[k]=v;}
 before(el){this.previous=el;}
 querySelector(key){
  if(key==='dialog[open]')return this.children.find(el=>el.open);
  return this.parts[key]??=new Element();
 }
 set innerHTML(v){this.markup=v;this.childElementCount=v?1:0;}
 get innerHTML(){return this.markup;}
 replaceChildren(){this.innerHTML='';}
 showModal(){this.open=true;}
 close(){this.open=false;this.dispatchEvent(new Event('close'));}
 closest(s){return s===this.selector?this:null;}
 press(s){this.selector=s;this.dispatchEvent(new Event('click'));}
}
globalThis.document={createElement:()=>new Element()};
globalThis.window=new EventTarget();
const app=new Element(),prefs=createPreferences(null),pauses=[];
const nav=createGameNavigation({app,preferences:prefs,getCollections:()=>[],onEnterGame(){},onLeaveGame(){},
 audio:{settings:()=>''},lighting:{settings:()=>''},onMix:v=>pauses.push(v)});
const [menu,home,dialog,pause]=app.children;
for(const playing of [false,true]){
 nav.navigate(playing?'game':'settings');
 if(playing)app.querySelector('.level-badge').previous.onclick();
 const parent=playing?pause:menu;
 assert.equal(parent.innerHTML.match(/data-controller-settings/g)?.length,1);
 assert(!parent.innerHTML.includes('swap-pad'));
 app.press('[data-controller-settings]');
 assert.equal(app.querySelector('dialog[open]'),dialog);
 assert(dialog.innerHTML.includes('Right-stick look sensitivity'));
 assert.equal(dialog.innerHTML.match(/id="swap-pad"/g)?.length,1);
 dialog.id='pad-speed';dialog.value='140';dialog.dispatchEvent(new Event('input'));
 assert.equal(dialog.querySelector('output').textContent,'140%');
 assert.equal(prefs.getLookSensitivity(),1);
 dialog.press('[data-pad-reset]');assert.equal(prefs.getControllerSensitivity(),1);
 dialog.press('[data-pad-close]');
 assert(!dialog.open);assert.equal(nav.mixing(),playing);
 assert.equal(nav.getScreen(),playing?'game':'settings');
 if(playing)pause.querySelector('[data-resume]').onclick();
}
assert.deepEqual(pauses,[true,false]);
console.log('PASS separate controller panel, both menu paths, slider, reset, Back and resume');
