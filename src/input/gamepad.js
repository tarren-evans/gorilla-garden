// Standard browser layout shared by Xbox, DualShock / DualSense and
// handhelds in Xbox mode. Keep edge actions separate from held movement.
const deadZone=.30;
export function stick(x=0,y=0){
 const length=Math.hypot(x,y);
 if(!Number.isFinite(length)||length<=deadZone)return {x:0,y:0};
 const scale=Math.min(1,(length-deadZone)/(1-deadZone))/length;
 return {x:x*scale,y:y*scale};
}
// Contact Imminent uses these printed button positions for the RG556 in Xbox mode.
export const isRG556=id=>/retrogame[_ -]?joypad|rg[ -]?556|484b.*1101/i.test(id??'');
export function samplePad(pad,swap=false,rg=isRG556(pad.id)){
 const reverse=rg!==swap;
 const down=i=>!!pad.buttons[i]?.pressed||pad.buttons[i]?.value>.55;
 const left=stick(pad.axes[0],pad.axes[1]);
 const right=stick(pad.axes[2],pad.axes[3]);
 const dx=Number(down(15))-Number(down(14)),dy=Number(down(13))-Number(down(12));
 const move=dx||dy?stick(dx,dy):left;
 return {move:{x:move.x,y:-move.y||0,sprint:down(10)},right,
  confirm:down(reverse?1:0),back:down(reverse?0:1),bag:down(rg?3:2),map:down(rg?2:3),zoomIn:down(7),zoomOut:down(6),
  camera:down(4),mix:down(9),home:down(8),center:down(5)};
}
function visibleControls(root){
 return [...root.querySelectorAll('button:enabled,input:enabled,summary,a[href]')].filter(b=>b.getClientRects().length&&getComputedStyle(b).visibility!=='hidden');
}
function neighbor(list,active,x,y){
 if(!list.includes(active))return list[0];
 const center=b=>{const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];};
 const [u,v]=center(active);
 let best=active,min=Infinity;
 for(const b of list){
  const [a,c]=center(b),dx=a-u,dy=c-v;
  const forward=x*dx+y*dy,side=Math.abs(x*dy-y*dx);
  if(forward<5||side>forward*3)continue;
  const score=forward+side*2;
  if(score<min){min=score;best=b;}
 }
 return best;
}
export function padLabels(id='',swap=false){
 const ps=/dualshock|dualsense|playstation|054c|wireless controller/i.test(id);
 const [bottom,right,bag,map,view,trigger,pause,home]=ps?
  ['✕','○','□','△','L1','R2','Options','Share/Create']:['A','B','X','Y','LB','RT','Start','Select/View'];
 return {use:swap?right:bottom,back:swap?bottom:right,bag,map,view,trigger,pause,home,center:ps?'R1':'RB',leftTrigger:ps?'L2':'LT'};
}
export function connectPad({touch,navigation,book,farming,camera,overhead,locked,storage}){
 const idle={x:0,y:0};
 let sprinting=false;
 let move=idle,previous={},index=-1,last=0,repeat=0,held='',focused=null,oldRoot=null;
 let waitForRelease=false,rg=false,layout='auto',deviceId='',swap=false,invert=false,active=false,native=null,labels,guide,backRequested=false;
 const taps=new Set();
 // Android sends standard button positions and normalized axes, even when
 // WebView does not expose the integrated controller via getGamepads.
 window.addEventListener('garden-native',({detail:d})=>{
  if(!d){native=null;taps.clear();reset();return;}
  if(d.back){backRequested=true;return;}
  if(!native)native={index:-2,id:d.rg556?'RG556':d.ps?'PlayStation · Android':'Android',connected:true,buttons:Array.from({length:17},()=>({pressed:false})),axes:[0,0,0,0]};
  if(d.axes)native.axes=d.axes;
  if(d.button!=null){
   if(d.down&&!native.buttons[d.button].pressed)taps.add(d.button);
   native.buttons[d.button].pressed=d.down;
  }
 });
 try{invert=storage?.getItem('gg-invert')==='yes';}catch{}
 try{layout=storage?.getItem('gg-layout')||'auto';}catch{}
 function configure(id){
  deviceId=id;
  rg=layout==='rg556'||(layout==='auto'&&isRG556(id));
  swap=false;
  try{swap=storage?.getItem(rg?'gg-rg556-swap':'gg-swap')==='yes';}catch{}
 }
 function badge(selector,value){
  const button=q(selector);
  if(!button)return;
  if(value)button.dataset.padKey=value;
  else delete button.dataset.padKey;
 }
 function hints(keys){
  badge('.bag-toggle:not(.map-key)',keys?.bag);
  badge('.map-key',keys?.map);
  badge('#camera-recenter',keys?.center);
  badge('#camera-toggle',keys?.view);
  badge('#game-audio-button',keys?.pause);
  badge('#game-home-button',rg&&keys?'Select':keys?.home);
 }
 const q=s=>document.querySelector(s);
 function focus(b){
  focused?.classList.remove('gamepad-focus');
  focused=b;
  if(!b)return;
  b.classList.add('gamepad-focus');b.focus({preventScroll:true});
  b.scrollIntoView({block:'nearest',inline:'nearest'});
 }
 function reset(){
  waitForRelease=false;hints(null);deviceId='';sprinting=false;move=idle;index=-1;previous={};held='';release();oldRoot=null;guide=null;backRequested=false;
 }
 window.addEventListener('blur',()=>{native=null;taps.clear();reset();});
 function release(){
  active=false;focus(null);delete document.body.dataset.interact;
 }
 window.addEventListener('pointerdown',release,true);
 window.addEventListener('keydown',release,true);
 function describe(pad){
  labels=padLabels(rg?'RG556':pad?.id,swap);
  hints(pad?labels:null);
  const {use,back,bag,map,view,trigger,pause,home}=labels;
  if(active){
   document.body.dataset.interact=use;
   document.body.style.setProperty('--pad-use',JSON.stringify(use));
  }
  guide=document.getElementById('swap-pad');
  if(!guide)return;
  q('[data-pad-status]').textContent=pad?'Connected · '+pad.id.slice(0,56):'Press a controller button to connect. On RG556, try Xbox mode.';
  q('[data-pad-guide]').textContent=use+' choose · '+use+' interact · '+back+' back · '+bag+' bag · '+map+' map · click L3 while moving to sprint · '+view+' view · '+pause+' pause/settings · '+home+' home. Left stick or D-pad moves. Right stick looks, pans or scrolls. Press '+labels.center+' to recenter. In overhead view, hold '+trigger+' to zoom in or '+labels.leftTrigger+' to zoom out.';
  q('#layout-pad').textContent='Layout · '+(layout==='auto'?'Auto ('+(rg?'RG556':'Standard')+')':layout==='rg556'?'RG556':'Standard');
  q('#swap-pad').textContent='Swap '+use+' and '+back;
  q('#invert-pad').textContent='Invert look · '+(invert?'On':'Off');
 }
 document.addEventListener('click',e=>{
  if(e.target.closest('#layout-pad')){
   layout=layout==='auto'?'rg556':layout==='rg556'?'standard':'auto';
   try{storage?.setItem('gg-layout',layout);}catch{}
   configure(deviceId);
  }else if(e.target.closest('#swap-pad')){
   swap=!swap;try{storage?.setItem(rg?'gg-rg556-swap':'gg-swap',swap?'yes':'no');}catch{}
  }else if(e.target.closest('#invert-pad')){
   invert=!invert;try{storage?.setItem('gg-invert',invert?'yes':'no');}catch{}
  }else return;
  waitForRelease=true;guide=undefined;
 });
 function poll(now){
  requestAnimationFrame(poll);
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(document.hidden||(!native&&!document.hasFocus())){if(index!==-1)reset();return;}
  let pads=[];
  if(!native)try{pads=Array.from(navigator.getGamepads?.()??[]).filter(p=>p?.connected);}catch{}
  if(native)pads=[native];
  const pad=pads.find(p=>p.buttons.some(b=>b.pressed)||Math.hypot(p.axes[0],p.axes[1])>deadZone||Math.hypot(p.axes[2],p.axes[3])>deadZone)??pads.find(p=>p.index===index)??pads[0];
  touch.setControllerPresent(!!pad);
  if(!pad&&!backRequested){
   if(index!==-1)reset();
   if(guide!==document.getElementById('swap-pad'))describe(null);
   return;
  }
  const raw=pad??{index:-1,id:'Android',buttons:[],axes:[]};
  const connected=index!==raw.index||deviceId!==(raw.id??'');
  if(connected){reset();index=raw.index;configure(raw.id??'');guide=undefined;}
  const sample=samplePad(taps.size?{axes:raw.axes,buttons:raw.buttons.map((b,i)=>taps.has(i)?{pressed:true}:b)}:raw,swap,rg);
  taps.clear();
  if(backRequested){sample.back=true;backRequested=false;}

  const engaged=sample.move.x||sample.move.y||sample.right.x||sample.right.y||Object.values(sample).includes(true);
  const starting=!active&&(engaged||connected);
  if(starting)active=true;
  if(engaged&&(!previous.engaged||starting))window.dispatchEvent(new Event('garden-pad-active'));
  sample.engaged=!!engaged;
  if(starting||!labels||guide!==document.getElementById('swap-pad'))describe(pad);
  if(!sample.confirm&&!sample.back)waitForRelease=false;
  const edge=k=>sample[k]&&!previous[k]&&!(waitForRelease&&(k==='confirm'||k==='back'));
  const root=q('dialog[open]')??(!navigation.isPlaying()?q('#garden-menu'):null);
  if(root!==oldRoot){
   const returning=oldRoot?.classList?.contains('controller-settings');
   focus(null);oldRoot=root;
   if(active&&returning&&root)focus(root.querySelector('[data-controller-settings]'));
  }
  if(active&&root&&(!focused||!root.contains(focused)||focused.disabled)){
   const list=visibleControls(root);
   // Keep the same product or tab selected after a redraw.
   const match=focused&&list.find(b=>(b.dataset.action!=='confirm-new'&&b.outerHTML===focused.outerHTML)||
    (b.dataset.item&&b.dataset.item===focused.dataset.item&&b.dataset.q===focused.dataset.q));
   focus(match??list.find(b=>b.dataset.action!=='confirm-new')??null);
  }
  move=idle;
  if(root){
   sprinting=false;
   const {x,y}=sample.move;
   const dir=Math.max(Math.abs(x),Math.abs(y))<.45?'':Math.abs(x)>Math.abs(y)?x>0?'right':'left':y>0?'up':'down';
   const scroll=root.querySelector('.market-scroll,.bag-grid,.garden-panel')??root;
   if(Math.abs(sample.right.y)>.1)scroll.scrollTop+=dt*420*sample.right.y;
   if(edge('back')||edge('home')||edge('bag')&&root.matches('.garden-bag')||edge('map')&&root.matches('.field-book')||edge('mix')&&root.matches('.quick-audio,.controller-settings')){
    if(root.matches('dialog')){
     if(root.classList.contains('first-walk'))focus(root.querySelector('button'));
     else if(root.classList.contains('quick-audio'))navigation.closeMix();
     else if(root.classList.contains('garden-market'))farming.closeShop();
     else root.close();
    }else root.querySelector('[data-action=home]')?.click();
   }else if(edge('confirm')||dir&&(dir!==held||now>=repeat)){
    const list=visibleControls(root);
    if(edge('confirm')){
     const b=list.includes(focused)?focused:list[0];
     if(b?.dataset.action==='confirm-new'&&focused!==b)focus(b);
     else if(b){focus(b);b.click();}
    }else{
     repeat=now+(dir===held?145:360);
     const h=dir==='left'?-1:dir==='right'?1:0;
     if(h&&focused?.type==='range'){
      if(h>0)focused.stepUp();else focused.stepDown();
      focused.dispatchEvent(new Event('input',{bubbles:true}));
     }else{
      const next=neighbor(list,focused,h,h?0:dir==='up'?-1:1);
      if(next===focused&&!h)scroll.scrollTop+=dir==='up'?-90:90;
      else focus(next);
     }
    }
   }
   held=dir;
  }else if(!locked()){
   // One stick click starts a run. Returning to neutral ends it.
   sprinting=!!(sample.move.x||sample.move.y)&&(sprinting||sample.move.sprint);
   move={...sample.move,sprint:sprinting};
   if(edge('mix'))q('#game-audio-button')?.click();
   else if(edge('home'))q('#game-home-button')?.click();
   else if(edge('bag'))q('.bag-toggle:not(.map-key)')?.click();
   else if(edge('map'))book.open();
   else if(edge('camera'))camera.toggle();
   else if(edge('center'))overhead.recenter();
   else if(edge('confirm'))farming.interact();
   else if(sample.zoomIn!==sample.zoomOut && overhead.isOverhead()){
    overhead.zoomBy((sample.zoomIn?1:-1)*dt*.95);
   }
   if(sample.right.x||sample.right.y){
    overhead.panStick(sample.right,dt);
    camera.turn({x:sample.right.x,y:invert?-sample.right.y:sample.right.y},dt);
   }
  }else sprinting=false;
  previous=sample;
 }
 requestAnimationFrame(poll);
 return {direction:()=>move};
}
