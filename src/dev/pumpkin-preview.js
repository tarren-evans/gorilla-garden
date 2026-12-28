import * as THREE from 'three';
import { createGarden } from '../world/garden.js';
import { getLevelConfig } from '../data/levels.js';
import { preparePumpkinBed } from '../world/pumpkin-bed.js';
import { getGardenMaterial } from '../world/materials.js';

const status=document.querySelector('#status');
if(!import.meta.env.DEV || !['localhost','127.0.0.1','[::1]'].includes(location.hostname)){
    status.textContent='Crop preview is available only on the local development server.';
}else{
    try{
        const host=document.querySelector('#scene'),scene=new THREE.Scene();
        scene.background=new THREE.Color(0xb9e5fa);
        const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
        renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
        renderer.outputColorSpace=THREE.SRGBColorSpace;host.append(renderer.domElement);
        const camera=new THREE.OrthographicCamera(-6,6,6,-6,.1,100);
        scene.add(new THREE.HemisphereLight(0xffffff,0x77995b,2));
        const sun=new THREE.DirectionalLight(0xfff3d4,2.1);sun.position.set(-6,12,9);scene.add(sun);
        const unit=new THREE.BoxGeometry(1,1,1);
        function box(parent,color,surface,x,y,z,w,h,d){
            const m=new THREE.Mesh(unit,getGardenMaterial(color,surface));
            m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;
        }
        box(scene,0x82c94f,'grass',0,0,0,20,.2,16);
        // Use the same actual wooden-rim and soil meshes as Adventure.
        const baseline=getLevelConfig(1);
        const source=createGarden(new THREE.Group(),{...baseline,
            world:{...baseline.world,plotRows:1,plotColumns:2,plotSpacing:4.8,plotOffsetZ:0}});
        const visuals=source.plots.map((plot,i)=>{
            const cropType=['pumpkin','corn'][i];
            scene.add(plot.group);
            return preparePumpkinBed({...plot,id:'preview-'+cropType,cropType}).visual;
        });
        let overhead=false;
        const stage=document.querySelector('#stage'),toggle=document.querySelector('#view');
        function render(){
            const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
            const aspect=w/h,vertical=Math.max(6.3,10.4/aspect);
            camera.left=-vertical*aspect/2;camera.right=vertical*aspect/2;
            camera.top=vertical/2;camera.bottom=-vertical/2;
            if(overhead){camera.up.set(0,0,-1);camera.position.set(0,20,0);}
            else{camera.up.set(0,1,0);camera.position.set(2,8,11);}
            camera.lookAt(0,.7,0);camera.updateProjectionMatrix();
            renderer.setSize(w,h,false);renderer.render(scene,camera);
        }
        function update(){visuals.forEach(v=>v.update({stage:stage.value}));render();}
        stage.addEventListener('change',update);
        toggle.addEventListener('click',()=>{
            overhead=!overhead;toggle.textContent=overhead?'Angled view':'Overhead view';render();
        });
        window.addEventListener('resize',render);
        update();
    }catch(e){console.error(e);status.textContent='Preview failed: '+e.message;}
}
