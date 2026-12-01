import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { cameraPosition } from './state.js';

export async function createScene(canvas, bytes, contract, onContextLost) {
  let renderer, model;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    const p = contract.projection;
    renderer.setPixelRatio(p.pixelRatio);
    renderer.setSize(p.width, p.height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(p.fov, p.width / p.height, p.near, p.far);
    const lights = new THREE.Group();
    scene.add(lights);
    const gltf = await new GLTFLoader().parseAsync(bytes, '');
    model = gltf.scene;
    scene.add(model);
    // The frozen contract forbids recentering, fitting, root transforms or animation.
    const lost = event => { event.preventDefault(); onContextLost(); };
    canvas.addEventListener('webglcontextlost', lost);
    return {
      render({ view = 'canon', lighting = 'neutral', angle = 0 }) {
        const v = view === 'turntable' ? { ...contract.turntable, azimuth: angle } : contract.heroes[view];
        if (!v || !contract.lights[lighting]) throw new Error('Unknown camera or lighting.');
        camera.position.fromArray(cameraPosition(v));
        camera.lookAt(...v.target);
        camera.updateMatrixWorld();
        const l = contract.lights[lighting];
        scene.background = new THREE.Color(l.background);
        lights.clear();
        lights.add(new THREE.HemisphereLight(...l.hemisphere));
        for (const values of [l.key, l.fill]) {
          const light = new THREE.DirectionalLight(values[0], values[1]);
          light.position.set(...values.slice(2));
          lights.add(light);
        }
        renderer.render(scene, camera);
      },
      dispose() {
        canvas.removeEventListener('webglcontextlost', lost);
        model.traverse(object => {
          object.geometry?.dispose();
          for (const material of [object.material].flat().filter(Boolean)) {
            for (const value of Object.values(material)) if (value?.isTexture) value.dispose();
            material.dispose();
          }
        });
        renderer.dispose();
      },
    };
  } catch (error) {
    renderer?.dispose();
    throw error;
  }
}
