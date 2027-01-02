// Standard browser layout shared by Xbox, DualShock / DualSense and
// handhelds in Xbox mode. Keep edge actions separate from held movement.
export function stick(x=0,y=0){
 const length=Math.hypot(x,y);
 if(!Number.isFinite(length)||length<=.18)return {x:0,y:0};
 const scale=Math.min(1,(length-.18)/.82)/length;
 return {x:x*scale,y:y*scale};
}
export function samplePad(pad,swap=false){
 const down=i=>!!pad.buttons[i]?.pressed||pad.buttons[i]?.value>.55;
 const left=stick(pad.axes[0],pad.axes[1]);
 const right=stick(pad.axes[2],pad.axes[3]);
 const dx=Number(down(15))-Number(down(14)),dy=Number(down(13))-Number(down(12));
 const move=dx||dy?stick(dx,dy):left;
 return {move:{x:move.x,y:-move.y,sprint:down(7)||down(10)||down(5)},right,
  confirm:down(swap?1:0),back:down(swap?0:1),bag:down(2),map:down(3)||down(8),
  camera:down(4),mix:down(6),home:down(9),center:down(11)};
}
function visibleControls(root){
 return [...root.querySelectorAll('button:enabled,input:enabled')].filter(b=>b.getClientRects().length&&getComputedStyle(b).visibility!=='hidden');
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
export function connectPad({navigation,book,farming,camera,overhead,locked,storage}){
 const idle={x:0,y:0};
 let move=idle,previous={},index=-1,last=0,repeat=0,held='',focused=null,oldRoot=null;
 let swap=false;
 try{swap=storage?.getItem('gg-swap')==='yes';}catch{}
 const q=s=>document.querySelector(s);
 function focus(b){
  focused?.classList.remove('gamepad-focus');
  focused=b;
  if(!b)return;
  b.classList.add('gamepad-focus');b.focus({preventScroll:true});
  b.scrollIntoView({block:'nearest',inline:'nearest'});
 }
 function reset(){
  move=idle;index=-1;previous={};held='';focus(null);oldRoot=null;
 }
 window.addEventListener('blur',reset);
 window.addEventListener('pointerdown',()=>focus(null),true);
 document.addEventListener('click',e=>{
  if(!e.target.closest('#swap-pad'))return;
  swap=!swap;try{storage?.setItem('gg-swap',swap?'yes':'no');}catch{}
  q('#swap-pad').textContent=swap?'Use bottom button to confirm':'Use right button to confirm';
 });
 function poll(now){
  requestAnimationFrame(poll);
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(document.hidden||!document.hasFocus()){if(index!==-1)reset();return;}
  let pads;
  try{pads=Array.from(navigator.getGamepads?.()??[]).filter(p=>p?.connected);}catch{reset();return;}
  const pad=pads.find(p=>p.buttons.some(b=>b.pressed))??pads.find(p=>p.index===index)??pads[0];
  if(!pad){if(index!==-1)reset();return;}
  const sample=samplePad(pad,swap);
  if(index!==pad.index){reset();index=pad.index;previous=sample;}
  const edge=k=>sample[k]&&!previous[k];
  const root=q('dialog[open]')??(!navigation.isPlaying()?q('#garden-menu'):null);
  if(root!==oldRoot){focus(null);held='';oldRoot=root;}
  move=idle;
  if(root){
   const {x,y}=sample.move;
   const dir=Math.max(Math.abs(x),Math.abs(y))<.45?'':Math.abs(x)>Math.abs(y)?x>0?'right':'left':y>0?'up':'down';
   const scroll=root.querySelector('.market-scroll,.bag-grid,.garden-panel')??root;
   if(Math.abs(sample.right.y)>.1)scroll.scrollTop+=dt*420*sample.right.y;
   if(edge('back')||edge('home')||edge('mix')&&root.matches('.quick-audio')){
    if(root.matches('dialog')){
     if(root.classList.contains('first-walk'))root.querySelector('button').click();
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
   move=sample.move;
   if(edge('mix'))q('#game-audio-button')?.click();
   else if(edge('home'))q('#game-home-button')?.click();
   else if(edge('bag'))q('.bag-toggle:not(.map-key)')?.click();
   else if(edge('map'))book.open();
   else if(edge('camera'))camera.toggle();
   else if(edge('center'))overhead.recenter();
   else if(edge('confirm'))farming.interact();
   if(sample.right.x||sample.right.y)camera.turn(sample.right,dt);
  }
  previous=sample;
 }
 if(navigator.getGamepads)requestAnimationFrame(poll);
 return {direction:()=>move};
}
