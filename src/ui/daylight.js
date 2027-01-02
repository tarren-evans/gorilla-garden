export function dayPhase(time){return time<90?'Morning':time<165?'Afternoon':time<212?'Dusk':time<334?'Night':'Dawn';}
export function daylightMeter(app){
 const el=document.createElement('div');
 el.className='daylight';el.hidden=true;
 el.innerHTML='<div class="sky-band"><i></i></div><span></span>';
 app.append(el);
 const icon=el.querySelector('i'),label=el.querySelector('span');
 let last=-1;
 function update(time,paused){
  if(el.hidden!==paused)el.hidden=paused;
  const tick=Math.floor(time*3);
  if(paused||last===tick)return;
  last=tick;
  const phase=dayPhase(time);
  const night=phase==='Night';
  const x=time<334?(time+26)/360:(time-334)/360;
  icon.style.left=(4+92*x)+'%';
  icon.classList.toggle('moon',night);
  label.textContent=phase;el.setAttribute('aria-label','Time of day · '+phase);
 }
 return {update,hide(){el.hidden=true;}};
}
