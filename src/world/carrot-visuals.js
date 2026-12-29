import * as THREE from 'three';
import {getGardenMaterial} from './materials.js';
import {getCropVisualState} from '../gameplay/crop-visual-state.js';

// The original Farm 01 carrot geometry, palette and growth stages.
// Rabbit beds and decorative carrots use the same model without altering Farm 01.
export function createCarrotVisualFactory(){
    const soilMaterial=getGardenMaterial(0x50321e,'wetSoil');
    const leafMaterial=getGardenMaterial(0x43a83e,'leaf');
    const carrotMaterial=new THREE.MeshLambertMaterial({color:0xf28a26});
    const goldenMaterial=new THREE.MeshLambertMaterial({color:0xffd447,emissive:0xc88708,emissiveIntensity:.35});
    const sparkleMaterial=new THREE.MeshBasicMaterial({color:0xfff3a0});
    const seedMaterial=new THREE.MeshLambertMaterial({color:0xd9bd75});
    const cube=new THREE.BoxGeometry(1,1,1);
    function box(parent,material,w,h,d,x,y,z,name=''){
        const mesh=new THREE.Mesh(cube,material);
        mesh.scale.set(w,h,d);mesh.position.set(x,y,z);mesh.name=name;parent.add(mesh);return mesh;
    }
    function createPlant(parent){
        const plant=new THREE.Group();plant.name='carrot-plant';parent.add(plant);
        const carrot=box(plant,carrotMaterial,.38,.35,.38,0,.16,0,'carrot-root');
        for(const angle of [-.45,0,.45]){
            const leaf=box(plant,leafMaterial,.16,.64,.13,angle*.28,.59,0,'carrot-leaf');
            leaf.rotation.z=-angle;
        }
        return {plant,carrot};
    }
    function createCrop(plot,{width=2.7,depth=2.7}={}){
        const root=new THREE.Group();root.name='Carrot Crop '+plot.id;plot.group.add(root);
        const wetSoil=box(root,soilMaterial,2.38*width/2.7,.015,2.38*depth/2.7,0,.419,0,'wet-soil');
        const seed=box(root,seedMaterial,.19,.07,.15,0,.46,0,'carrot-seed');
        const {plant,carrot}=createPlant(root);plant.position.y=.42;
        const sparkles=new THREE.Group();root.add(sparkles);
        for(let i=0;i<4;i++){
            const angle=i*Math.PI/2;
            const sparkle=box(sparkles,sparkleMaterial,.09,.09,.09,Math.cos(angle)*.55,.75+(i%2)*.25,Math.sin(angle)*.55);
            sparkle.rotation.z=Math.PI/4;
        }
        sparkles.visible=false;
        const visual={root,wetSoil,seed,plant,carrot,sparkles,stage:null,rarity:null};
        function setState(stage,rarity='regular'){
            if(visual.stage===stage&&visual.rarity===rarity)return;
            const appearance=getCropVisualState(stage),golden=rarity==='golden';
            visual.stage=stage;visual.rarity=rarity;root.visible=appearance.visible;
            carrot.material=golden?goldenMaterial:carrotMaterial;
            sparkles.visible=golden&&appearance.watered;
            seed.visible=appearance.seed;wetSoil.visible=appearance.watered;
            plant.visible=appearance.watered;carrot.visible=appearance.mature;
            plant.scale.setScalar(appearance.scale);
        }
        return Object.assign(visual,{setState});
    }
    return Object.freeze({createPlant,createCrop});
}
