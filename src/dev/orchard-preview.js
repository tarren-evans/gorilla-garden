import * as THREE from 'three';
import { createOrchardFarm } from '../world/orchard-farm.js';

const status=document.querySelector('#status');
if (!import.meta.env.DEV || !['localhost','127.0.0.1','[::1]'].includes(location.hostname)) {
    status.textContent='Orchard preview is available only on the local development server.';
} else {
    try {
        const host=document.querySelector('#scene'), scene=new THREE.Scene();
        scene.background=new THREE.Color(0xb9e5fa);
        const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
        renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
        renderer.outputColorSpace=THREE.SRGBColorSpace;
        host.append(renderer.domElement);
        const camera=new THREE.OrthographicCamera(-18,18,18,-18,.1,150);
        const ambient=new THREE.HemisphereLight(0xffffff,0x77995b,2.0);
        const sun=new THREE.DirectionalLight(0xfff3d4,2.2);
        sun.position.set(-15,25,12);
        scene.add(ambient,sun);
        const previewRoot=new THREE.Group();
        scene.add(previewRoot);
        const farm=createOrchardFarm(previewRoot);
        previewRoot.position.set(-farm.tile.x,0,-farm.tile.z);
        const visuals=[...farm.visuals.values()];
        let overhead=false;
        const stage=document.querySelector('#stage'), toggle=document.querySelector('#view');
        function render() {
            const width=host.clientWidth,height=host.clientHeight;
            if (!width||!height) return;
            const aspect=width/height, vertical=Math.max(35,37/aspect);
            camera.left=-vertical*aspect/2;camera.right=vertical*aspect/2;
            camera.top=vertical/2;camera.bottom=-vertical/2;
            if (overhead) {camera.up.set(0,0,-1);camera.position.set(0,40,0);}
            else {camera.up.set(0,1,0);camera.position.set(24,26,30);}
            camera.lookAt(0,0,0);camera.updateProjectionMatrix();
            renderer.setSize(width,height,false);renderer.render(scene,camera);
        }
        function update() {
            const selection=stage.value;
            const special={retained:'planted',regrow:'sprout',unripe:'growing'};
            const state={stage:special[selection]??selection,established:Object.hasOwn(special,selection)};
            visuals.forEach(v=>v.update(state));
            render();
        }
        stage.addEventListener('change',update);
        toggle.addEventListener('click',()=>{
            overhead=!overhead;
            toggle.textContent=overhead?'Angled view':'Overhead view';
            render();
        });
        window.addEventListener('resize',render);
        update();
    } catch (e) {
        console.error(e);status.textContent='Preview failed: '+e.message;
    }
}
