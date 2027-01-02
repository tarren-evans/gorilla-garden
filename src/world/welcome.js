import {PerspectiveCamera,Vector3} from 'three';
import {homeX,homeZ} from './homestead-layout.js';

export function createWelcome(world,finish){
 const {player,avatar}=world;
 const arm=avatar.getObjectByName('Right Shoulder');
 const camera=new PerspectiveCamera(48,1,.06,145);
 const card=document.createElement('dialog');
 card.className='first-walk';
 card.innerHTML=`<div><strong>Welcome to Gorilla Garden!</strong>
  <p>A grumpy gorilla needs our help. First, let’s find little Rue by the bridge!</p></div>
  <footer><button>Let’s explore!</button></footer>`;
 const aim=new Vector3();
 let elapsed=0;
 function done(){
  if(!card.open)return;
  avatar.rotation.y=arm.rotation.z=0;
  document.body.classList.remove('welcoming');
  card.close();card.remove();
  finish();
 }
 card.oncancel=e=>{e.preventDefault();done();};
 card.querySelector('button').onclick=done;
 return {
  get active(){return card.open;},
  start(){
   document.body.append(card);
   document.body.classList.add('welcoming');
   card.showModal();
   player.position.x=homeX;
   player.position.z=homeZ+2.5;
   avatar.rotation.y=0;
   world.update(0);
  },
  update(delta){elapsed+=Math.min(.1,delta);},
  render(renderer,scene,sky,aspect){
   camera.aspect=aspect;camera.updateProjectionMatrix();
   const p=player.position;
   arm.rotation.z=2.26+.33*Math.sin(elapsed*5.3);
   camera.position.set(p.x+.6*Math.cos(elapsed*.5),p.y+1.64,p.z+Math.max(5,3.5/aspect));
   aim.set(p.x,p.y+.59,p.z);
   camera.lookAt(aim);sky.follow(camera);
   renderer.render(scene,camera);
  }
 };
}
