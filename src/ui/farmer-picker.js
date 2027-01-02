import * as THREE from 'three';
import {farmerProfile, farmers} from '../data/farmer-profile.js';
import {applyFarmerStyle} from '../world/gardener.js';

// Copy the square center of the existing drawing buffer before redrawing Home.
function portrait(renderer, avatar, style, canvas) {
    const source = renderer.domElement;
    const size = Math.min(source.width, source.height);
    const x = 1.43 * source.width / size, y = 1.43 * source.height / size;
    const camera = new THREE.OrthographicCamera(-x, x, y, -y, .1, 15);
    camera.position.set(0, 1.72, 7);
    camera.lookAt(0, 1.24, 0);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(style === 'classic' ? 0xbce6ef : 0xffd5b3);
    const sun = new THREE.DirectionalLight(0xfff2db, 2.1);
    sun.position.set(-3, 5, 4);
    const model = avatar.clone(true);
    model.visible = true;
    model.position.set(0, 0, 0);
    model.rotation.set(0, style === 'classic' ? .22 : -.22, 0);
    model.getObjectByName('Walk Rig').position.y = 0;
    model.traverse(node => {
        if (/ (Hip|Shoulder)$/.test(node.name)) node.rotation.x = 0;
    });
    applyFarmerStyle(model, style);
    scene.add(model, sun, new THREE.HemisphereLight(0xffffff, 0xc6dba3, 1.85));
    renderer.render(scene, camera);
    canvas.getContext('2d').drawImage(source, (source.width-size)/2, (source.height-size)/2,
        size, size, 0, 0, canvas.width, canvas.height);
}

export function createFarmerPicker({app, world, renderer, storage, redraw}) {
    const profile = farmerProfile(storage);
    const ids = Object.keys(farmers);
    const dialog = document.createElement('dialog');
    dialog.className = 'farmer-picker';
    dialog.setAttribute('aria-labelledby', 'pick-title');
    dialog.innerHTML = `<form>
        <h2 id="pick-title">My Farmer</h2>
        <p>Pick a farmer and give them a name. You keep all your farms!</p>
        <div class="farmer-cards">${ids.map(id => `
            <div>
                <label>
                    <canvas width="320" height="320" aria-hidden="true"></canvas>
                    <input type="radio" name="style" value="${id}">
                    ${id === 'classic' ? 'Blue overalls' : 'Daisy hat'}
                </label>
                <input name="${id}" type="text" aria-label="Name for ${farmers[id]}"
                       placeholder="${farmers[id]}" maxlength="18" autocomplete="off">
            </div>`).join('')}
        </div>
        <footer>
            <button type="button" class="garden-menu-button secondary">Cancel</button>
            <button type="submit" class="garden-menu-button primary">Choose</button>
        </footer>
    </form>`;
    app.append(dialog);
    const form = dialog.querySelector('form');
    let changed, ready = false, temporary = !!storage;
    applyFarmerStyle(world.player, profile.current.style);
    dialog.querySelector('button').onclick = () => dialog.close();
    form.onsubmit = event => {
        event.preventDefault();
        const fields = new FormData(form);
        const names = Object.fromEntries(ids.map(id => [id, fields.get(id)]));
        temporary = !profile.save({style: fields.get('style'), names}) || !!storage;
        applyFarmerStyle(world.player, profile.current.style);
        dialog.close();
        changed();
        redraw();
    };
    return {
        get name() {
            return profile.current.names[profile.current.style] + (temporary ? ' (session only)' : '');
        },
        open(onChange) {
            changed = onChange;
            form.elements.namedItem('style').value = profile.current.style;
            for (const id of ids) form.elements.namedItem(id).value = profile.current.names[id];
            if (!ready) {
                const canvases = form.querySelectorAll('canvas');
                try {
                    ids.forEach((id, i) => portrait(renderer, world.avatar, id, canvases[i]));
                    ready = true;
                } finally { redraw(); }
            }
            dialog.showModal();
        }
    };
}
