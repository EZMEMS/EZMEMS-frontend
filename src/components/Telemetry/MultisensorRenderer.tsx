import { useState, useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const modelUrl = "/models/WMS_Multisensor_Aligned_Colored_m-1.glb";
const WORLD_UP = new THREE.Vector3(0, 1, 0);

const disposeModel = (model: THREE.Object3D) => {
  const materials = new Set<THREE.Material>();

  model.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.geometry.dispose();
    for (const material of [object.material].flat()) materials.add(material);
  });

  for (const material of materials) {
    for (const item of Object.values(material)) if (item instanceof THREE.Texture) item.dispose();
    material.dispose();
  }
};

const MultisensorRenderer = ({
  ACC_X,
  ACC_Y,
  ACC_Z,
}: {
  ACC_X: number;
  ACC_Y: number;
  ACC_Z: number;
}) => {
  const [failed, fail] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewerRef = useRef<{ tiltGroup: THREE.Group; render: () => void } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {
      fail(true);
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(20, canvas.width / canvas.height, 0.01, 5);

    const fillLight = new THREE.HemisphereLight(0xffffff, 0xbcc2ca, 1.6); //* white from above and grey from below
    const keyLight = new THREE.DirectionalLight(0xfff8ed, 2.2); //* main warm light
    keyLight.position.set(-0.35, -0.3, 0.55);
    scene.add(fillLight, keyLight);

    let model: THREE.Group | undefined;
    let active = true;

    const tiltGroup = new THREE.Group();
    scene.add(tiltGroup);

    const render = () => {
      if (model) {
        renderer.render(scene, camera);
        canvas.dataset.rendered = "true";
      }
    };

    viewerRef.current = { tiltGroup, render };

    new GLTFLoader().load(
      modelUrl,
      ({ scene: glftModel }) => {
        if (!active) {
          disposeModel(glftModel);
          return;
        }

        model = glftModel;

        const center = new THREE.Box3().setFromObject(model).getCenter(new THREE.Vector3());

        model.position.sub(center);
        tiltGroup.position.copy(center);
        tiltGroup.add(model); // scene.add(model);

        camera.position.copy(center).add(new THREE.Vector3(0.24, -0.16, 0.35)); //* may be used zeros for X and Y if should look straight from the front
        camera.lookAt(center);

        render(); // renderer.render(scene, camera);
      },
      undefined,
      () => {
        if (active) fail(true);
      },
    );

    return () => {
      active = false;
      viewerRef.current = null;
      if (model) disposeModel(model);
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || ![ACC_X, ACC_Y, ACC_Z].every(Number.isFinite)) return;

    const sensorUp = new THREE.Vector3(-ACC_X, ACC_Y, -ACC_Z);
    if (sensorUp.lengthSq() === 0) return;

    viewer.tiltGroup.quaternion.setFromUnitVectors(sensorUp.normalize(), WORLD_UP);
    viewer.render();
  }, [ACC_X, ACC_Y, ACC_Z]);

  return (
    <>
      <canvas aria-label="Multisensor orientation" hidden={failed} ref={canvasRef} />
      {failed && <span role="status">3D model unavailable</span>}
    </>
  );
};

export default MultisensorRenderer;
