import * as THREE from 'three';
import './styles.css';

const status = document.querySelector('#engine-status');

if (!status) {
    throw new Error('Engine status element is missing.');
}

const canvas = document.createElement('canvas');
const gl = canvas.getContext('webgl2');

if (gl) {
    status.textContent = 'Garden engine ready!';
    console.info('[Gorilla Garden] WebGL 2 available');
    console.info('[Gorilla Garden] Three.js revision:', THREE.REVISION);

    const extension = gl.getExtension('WEBGL_lose_context');

    if (extension) {
        extension.loseContext();
    }
} else {
    status.textContent = 'This device does not support WebGL 2.';
    console.error('[Gorilla Garden] WebGL 2 unavailable');
}