import * as THREE from 'three';
import { CHICKEN_RESIDENTS } from '../data/chicken-residents.js';
import { createChickenModel } from '../world/chicken-visuals.js';

const status=document.querySelector('#status');
if(!import.meta.env.DEV||!['127.0.0.1','localhost','[::1]'].includes(location.hostname)){
    status.textContent='This preview is available on the local Vite development server only.';
}else{
    try{
        const host=document.querySelector('#scene'), controls=document.querySelector('#residents');
        const pose=document.querySelector('#pose'),zoom=document.querySelector('#zoom');
        const scene=new THREE.Scene();scene.background=new THREE.Color(0xbfdcaf);
        const renderer=new THREE.WebGLRenderer({antialias:true});
        renderer.outputColorSpace=THREE.SRGBColorSpace;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));
        renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
        host.append(renderer.domElement);
        const canvas=renderer.domElement;
        const camera=new THREE.OrthographicCamera(-6,6,6,-6,.1,80);
        const ambient=new THREE.HemisphereLight(0xffffff,0x7f875c,2.1);scene.add(ambient);
        const sun=new THREE.DirectionalLight(0xfff1d9,2.0);sun.position.set(-4,9,6);scene.add(sun);
        sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
        Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:.5,far:28});
        sun.shadow.bias=-.0004;sun.shadow.normalBias=.025;
        const fill=new THREE.DirectionalLight(0xd6e5ff,.65);fill.position.set(6,4,-3);scene.add(fill);
        const ground=new THREE.Mesh(new THREE.PlaneGeometry(80,80),new THREE.MeshStandardMaterial({color:0xa9cb85,roughness:1}));
        ground.rotation.x=-Math.PI/2;ground.position.y=-.055;ground.receiveShadow=true;scene.add(ground);
        const baseGeometry=new THREE.CylinderGeometry(.94,.99,.10,48);
        const baseMaterial=new THREE.MeshStandardMaterial({color:0x86b75c,roughness:1});
        function makeLabel(name){
            const c=document.createElement('canvas');c.width=384;c.height=100;
            const ctx=c.getContext('2d');if(!ctx)throw new Error('Name label canvas unavailable');
            ctx.fillStyle='#fff9e9';ctx.beginPath();ctx.roundRect(5,5,374,90,27);ctx.fill();
            ctx.strokeStyle='#7fa16b';ctx.lineWidth=4;ctx.stroke();
            ctx.fillStyle='#36512b';ctx.font='bold 45px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(name,192,51,344);
            const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
            const material=new THREE.SpriteMaterial({map,depthTest:false,depthWrite:false,transparent:true});
            const sprite=new THREE.Sprite(material);sprite.position.set(0,1.89,0);sprite.scale.set(1.65,.43,1);sprite.renderOrder=5;return sprite;
        }
        const birds=CHICKEN_RESIDENTS.map((resident,index)=>{
            const container=new THREE.Group();scene.add(container);
            const base=new THREE.Mesh(baseGeometry,baseMaterial);base.position.y=-.048;base.receiveShadow=true;container.add(base);
            const model=createChickenModel(resident.id);container.add(model.root);
            // Three-quarter orientation keeps faces and plumage visible.
            const rotation=index%2===0?-.46:.46;model.root.rotation.y=rotation;
            const label=makeLabel(resident.name);container.add(label);
            const b=document.createElement('button');b.type='button';b.dataset.resident=resident.id;b.textContent=resident.name;b.setAttribute('aria-pressed','false');controls.append(b);
            return {container,model,label,resident,rotation,index};
        });
        let selected='all',azimuth=.20,elevation=.51,drag=null,startTime=performance.now();
        function grid(){
            const aspect=host.clientWidth/Math.max(1,host.clientHeight),cols=aspect<.86?2:3;
            for(const b of birds){
                const row=Math.floor(b.index/cols),col=b.index%cols;
                const rows=Math.ceil(birds.length/cols);
                b.container.visible=selected==='all'||selected===b.resident.id;
                if(selected==='all'){
                    b.container.position.set((col-(cols-1)/2)*2.48,0,(row-(rows-1)/2)*2.65);
                }else b.container.position.set(0,0,0);
                b.label.visible=selected==='all';
                b.model.root.rotation.y=selected==='all'?b.rotation:-.53;
            }
        }
        function cameraUpdate(){
            const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight),aspect=w/h;
            const all=selected==='all',vertical=all?(aspect<.86?Math.max(9.4,5.9/aspect):Math.max(6.3,8.6/aspect)):Math.max(2.55,2.6/aspect);
            const half=vertical/2/Number(zoom.value);
            camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;
            camera.position.set(Math.sin(azimuth)*Math.cos(elevation)*18,Math.sin(elevation)*18+(.86),Math.cos(azimuth)*Math.cos(elevation)*18);
            camera.lookAt(0,all?.65:.76,0);camera.updateProjectionMatrix();
            renderer.setSize(w,h,false);
        }
        function select(id){
            selected=id;zoom.value='1';azimuth=.20;elevation=.51;
            document.querySelectorAll('[data-resident]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.resident===id)));
            const b=birds.find(x=>x.resident.id===id);
            document.querySelector('#who').textContent=b?b.resident.name:'The whole flock';
            document.querySelector('#description').textContent=b?b.resident.description:'Choose a name to inspect that chicken individually.';
            grid();cameraUpdate();
        }
        controls.addEventListener('click',event=>{const b=event.target.closest('[data-resident]');if(b)select(b.dataset.resident);});
        pose.addEventListener('change',()=>{startTime=performance.now();});
        zoom.addEventListener('input',cameraUpdate);
        document.querySelector('#reset').addEventListener('click',()=>{azimuth=.20;elevation=.51;zoom.value='1';cameraUpdate();});
        canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);});
        canvas.addEventListener('pointermove',e=>{
            if(!drag||drag.id!==e.pointerId)return;
            azimuth-=(e.clientX-drag.x)*.008;
            elevation=Math.max(.17,Math.min(1.20,elevation+(e.clientY-drag.y)*.006));
            drag.x=e.clientX;drag.y=e.clientY;cameraUpdate();
        });
        function stop(e){if(drag?.id===e.pointerId)drag=null;}
        for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,stop);
        const observer=new ResizeObserver(()=>{grid();cameraUpdate();});observer.observe(host);
        select('all');
        status.textContent='All six chickens are ready. Drag to orbit, or select a name for a closer look.';
        renderer.setAnimationLoop(now=>{
            const t=Math.max(0,(now-startTime)/1000);
            for(const b of birds)if(b.container.visible)b.model.setPose(pose.value,t+b.index*.29);
            renderer.render(scene,camera);
        });
        window.addEventListener('pagehide',e=>{
            if(e.persisted)return;
            renderer.setAnimationLoop(null);observer.disconnect();
            for(const b of birds){b.model.dispose();b.label.material.map.dispose();b.label.material.dispose();}
            baseGeometry.dispose();baseMaterial.dispose();ground.geometry.dispose();ground.material.dispose();renderer.dispose();
        },{once:true});
    }catch(error){console.error(error);status.textContent='Preview could not start: '+error.message;}
}
