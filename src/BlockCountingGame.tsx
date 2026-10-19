import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { TileAnswer } from "./DragTiles";
import { characterSrc } from "./Characters";

// Every column is solid: cubes below its top are part of the stack too.
export const blockHeights = [[1, 2, 1], [2, 3, 2], [1, 2, 1]];
export const blockCount = blockHeights.flat().reduce((total, height) => total + height, 0);

export default function BlockCountingGame({ onResult, heights = blockHeights }: {
  onResult: (ok: boolean, text?: string) => void;
  heights?: number[][];
}) {
  const total = heights.flat().reduce((sum, n) => sum + n, 0);
  const host = useRef<HTMLDivElement>(null);
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    const element = host.current!;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); }
    catch { setUnavailable(true); return; }
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-3.6, 3.6, 3.6, -3.6, 0.1, 50);
    const target = new THREE.Vector3(0, 1.15, 0);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(target);
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.minPolarAngle = Math.PI / 7;
    controls.maxPolarAngle = Math.PI / 2.1;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0xf3f5fc, 1);
    renderer.domElement.setAttribute("aria-label", "A solid stack of cubes. Drag to look around. Count the cubes underneath and inside too.");
    renderer.domElement.setAttribute("role", "img");
    renderer.domElement.tabIndex = 0;
    element.appendChild(renderer.domElement);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x7481a0, 2.5));
    const light = new THREE.DirectionalLight(0xffffff, 3);
    light.position.set(4, 7, 5);
    scene.add(light);
    const geometry = new THREE.BoxGeometry(0.98, 0.98, 0.98);
    const edges = new THREE.EdgesGeometry(geometry);
    let disposed = false;
    const textures: THREE.Texture[] = [];
    const materials = Array.from({ length: 9 }, (_, i) => {
      const face = document.createElement("canvas");
      face.width = face.height = 256;
      const context = face.getContext("2d")!;
      context.fillStyle = "#fff0ce";
      context.fillRect(0, 0, 256, 256);
      const texture = new THREE.CanvasTexture(face);
      const picture = new Image();
      picture.onload = () => {
        if (disposed) return;
        const scale = 224 / Math.max(picture.width, picture.height);
        const w = picture.width * scale, h = picture.height * scale;
        context.drawImage(picture, (256 - w) / 2, (256 - h) / 2, w, h);
        texture.needsUpdate = true;
        render();
      };
      picture.src = characterSrc(i);
      texture.colorSpace = THREE.SRGBColorSpace;
      textures.push(texture);
      return new THREE.MeshStandardMaterial({ map: texture, roughness: 0.8 });
    });
    const lineMaterial = new THREE.LineBasicMaterial({ color: 0x78532a });
    for (let z = 0; z < 3; z++) for (let x = 0; x < 3; x++) {
      for (let y = 0; y < heights[z][x]; y++) {
        const cube = new THREE.Mesh(geometry, materials[(x + z * 3 + y) % materials.length]);
        cube.position.set(x - 1, y + 0.5, z - 1);
        cube.add(new THREE.LineSegments(edges, lineMaterial));
        scene.add(cube);
      }
    }
    const groundGeometry = new THREE.CylinderGeometry(2.7, 2.7, 0.12, 64);
    const groundMaterial = new THREE.MeshStandardMaterial({ color: 0xe2e7f3, roughness: 1 });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.position.y = -0.075;
    scene.add(ground);
    const render = () => renderer.render(scene, camera);
    controls.addEventListener("change", render);
    const home = () => { camera.position.set(6, 5.5, 7); controls.target.copy(target); controls.update(); render(); };
    const turn = (angle: number) => {
      const offset = camera.position.clone().sub(controls.target);
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), angle);
      camera.position.copy(controls.target).add(offset);
      controls.update(); render();
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault(); turn(event.key === "ArrowLeft" ? -Math.PI / 8 : Math.PI / 8);
      } else if (event.key === "Home") { event.preventDefault(); home(); }
    };
    renderer.domElement.addEventListener("keydown", key);
    const resize = () => {
      const width = element.clientWidth, height = Math.min(420, Math.max(280, width * 0.82));
      const aspect = width / height;
      camera.left = -3.3 * aspect; camera.right = 3.3 * aspect;
      camera.top = 3.3; camera.bottom = -3.3;
      camera.updateProjectionMatrix(); renderer.setSize(width, height); render();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(element); home(); resize();
    return () => {
      disposed = true;
      observer.disconnect();
      renderer.domElement.removeEventListener("keydown", key);
      controls.removeEventListener("change", render); controls.dispose();
      geometry.dispose(); edges.dispose(); materials.forEach(m => m.dispose()); textures.forEach(t => t.dispose()); lineMaterial.dispose();
      groundGeometry.dispose(); groundMaterial.dispose(); renderer.dispose();
      renderer.forceContextLoss(); renderer.domElement.remove();
    };
  }, [heights]);
  return <>
    <div ref={host} className="block-stack-view" />
    {unavailable && <p role="alert">The 3D stack could not open. Please try a browser with 3D graphics turned on.</p>}
    <p className="game-note block-hidden-note">How many blocks are there?</p>
    <TileAnswer count={2} label="Blocks" action="Check" onAnswer={(answer) => {
      const correct = Number(answer) === total;
      const layers = Array.from({ length: Math.max(...heights.flat()) }, (_, i) => heights.flat().filter(n => n > i).length);
      onResult(correct, correct ? `${layers.join(" + ")} = ${total} blocks. You counted the hidden ones too!` : "Look underneath the top blocks too. Every block sits on another block or on the ground. Try again!");
    }} />
  </>;
}
