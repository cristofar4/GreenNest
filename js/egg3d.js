// =========================================================
// GreenNest — "Inside the egg" studio scene (scroll-scrubbed)
// =========================================================
import * as THREE from "three";
import { createEgg, poseEgg, EGG, createSparkles, clamp, seg, lerp, easeOut, easeInOut, bump } from "./farm3d.js";

export function initEgg({ canvas, capture = false }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: capture });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
  camera.position.set(0, 1.25, 4.6);

  scene.add(new THREE.HemisphereLight(0xfff6e6, 0xe8d3a8, 1.4));
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(-2.5, 4, 3.5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0005; scene.add(key);
  const rim = new THREE.DirectionalLight(0xffb347, 2.4); rim.position.set(3, 1.6, -3); scene.add(rim);
  const under = new THREE.PointLight(0xffc56b, 0, 3, 2); under.position.set(0, 0.7, 0.6); scene.add(under);

  // floor that only shows the shadow
  const floor = new THREE.Mesh(new THREE.CircleGeometry(3, 64), new THREE.ShadowMaterial({ opacity: 0.18 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const S = 4.3;
  const egg = createEgg({ brown: true });
  egg.scale.setScalar(S); scene.add(egg);
  egg.traverse((o) => { if (o.isMesh) o.castShadow = true; });

  // yolk + albumen inside the bottom shell
  const yolkMat = new THREE.MeshPhysicalMaterial({ color: "#FFA51A", emissive: "#FF7A00", emissiveIntensity: 0.25, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 0.4, sheenColor: "#FFE08A" });
  const yolk = new THREE.Mesh(new THREE.SphereGeometry(0.062, 48, 36), yolkMat);
  yolk.position.set(0, EGG.H * 0.42, 0); yolk.castShadow = true;
  const white = new THREE.Mesh(new THREE.SphereGeometry(0.118, 48, 36), new THREE.MeshPhysicalMaterial({ color: "#FFFDF5", roughness: 0.05, transmission: 0.6, thickness: 0.2, transparent: true, opacity: 0.55, ior: 1.36 }));
  white.position.set(0, EGG.H * 0.36, 0); white.scale.set(1, 0.9, 1);
  const inner = egg.userData.wob; inner.add(white, yolk);
  const fx = createSparkles(24); fx.scale.setScalar(1); scene.add(fx);

  let W = 1, H = 1;
  function resize() {
    const r = canvas.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, capture ? 2 : 1.75));
    renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
  }

  const state = { progress: 0, target: 0, mx: 0, my: 0, tmx: 0, tmy: 0 };
  if (!capture) canvas.parentElement.addEventListener("pointermove", (e) => { const r = canvas.getBoundingClientRect(); state.tmx = (e.clientX - r.left) / r.width - 0.5; state.tmy = (e.clientY - r.top) / r.height - 0.5; });

  let visible = false, last = performance.now();
  function render(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now; const t = now / 1000;
    state.progress += (state.target - state.progress) * Math.min(1, dt * 6);
    state.mx += (state.tmx - state.mx) * Math.min(1, dt * 4); state.my += (state.tmy - state.my) * Math.min(1, dt * 4);
    const p = state.progress;
    const spin = seg(p, 0, 0.35), crack = seg(p, 0.3, 0.52), open = easeOut(seg(p, 0.5, 0.78));
    egg.position.y = 0.02 + Math.sin(t * 1.4) * 0.02 * (1 - open) + bump(spin) * 0.06;
    egg.rotation.y = t * 0.25 * (1 - open) + spin * Math.PI * 1.25 + state.mx * 0.6;
    egg.rotation.x = state.my * 0.25 - open * 0.18;
    egg.rotation.z = (1 - open) * -0.12;
    poseEgg(egg, { wobble: Math.sin(crack * Math.PI * 8) * 0.08 * bump(crack), crack, open, fly: 0 });
    yolk.position.y = EGG.H * 0.42 + open * 0.07 + Math.sin(t * 2) * 0.004 * open;
    yolk.scale.setScalar(1 + bump(seg(p, 0.62, 0.86)) * 0.12);
    yolkMat.emissiveIntensity = 0.25 + open * 0.5;
    under.intensity = open * 2.2;
    fx.userData.set(new THREE.Vector3(0, EGG.H * S * 0.72, 0), (p - 0.56) * 3, 1, 1.6);
    camera.position.set(Math.sin(state.mx * 0.3) * 4.6, 1.25 + open * 0.55, Math.cos(state.mx * 0.3) * 4.6 - open * 0.4);
    camera.lookAt(0, 0.7 + open * 0.08, 0);
    renderer.render(scene, camera);
  }
  function tick(now) { requestAnimationFrame(tick); if (visible || capture) render(now); }
  resize(); window.addEventListener("resize", resize);
  if (!capture && "IntersectionObserver" in window) new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(canvas);
  else visible = true;
  requestAnimationFrame(tick);
  render(performance.now());
  return { setProgress: (v) => (state.target = clamp(v)), resize, state };
}
