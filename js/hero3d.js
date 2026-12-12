// =========================================================
// GreenNest — Hero 3D story
// A hen walks in, hops into her nest, lays three eggs, incubates them
// through a 21-day time-lapse, then the eggs crack and chicks hatch.
// The whole timeline is a pure function of time → deterministic & seekable.
// =========================================================
import * as THREE from "three";
import {
  createHen, poseHen, createChick, poseChick, createEgg, poseEgg, createNest,
  createGround, createFarmBackdrop, createFireflies, createSparkles,
  clamp, lerp, seg, smooth, easeInOut, easeOut, easeOutBack, bump, rng,
} from "./farm3d.js";

const LOOP = 20;
const T = {
  walkA: [0, 1.5], peck: [1.5, 2.35], walkB: [2.35, 3.75], hop: [3.75, 4.35], settle: [4.35, 4.95],
  lays: [5.0, 6.2, 7.4], incubate: [8.6, 11.8], hopOff: [12.15, 12.85],
  hatch: [13.0, 13.75, 14.5], out: [15.75, 16.1, 16.45], cheer: [16.6, 17.3], fade: [19.3, 20],
};
const STAGES = [[0, 4.95], [4.95, 8.6], [8.6, 15.6], [15.6, 20]];

const SEAT = new THREE.Vector3(0.14, 0.05, -0.04);
const SEAT2 = new THREE.Vector3(-0.2, 0.05, 0.04);
const HEN_END = new THREE.Vector3(1.12, 0, 0.5);
const SLOTS = [
  { p: new THREE.Vector3(-0.36, 0.1, 0.1), r: [0.45, 0.4, 0.35] },
  { p: new THREE.Vector3(-0.12, 0.1, 0.28), r: [0.3, -0.6, -0.25] },
  { p: new THREE.Vector3(-0.22, 0.1, -0.17), r: [-0.35, 1.2, 0.3] },
];
const CHICK_END = [new THREE.Vector3(0.5, 0, 0.82), new THREE.Vector3(0.0, 0, 1.0), new THREE.Vector3(0.86, 0, 1.12)];

export function initHero({ canvas, section, onStage, capture = false, layout = "hero" }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance", preserveDrawingBuffer: capture });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x0a1d14, 11, 22);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);

  // lights
  const hemi = new THREE.HemisphereLight(0xffe3b8, 0x0d2418, 0.9); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff0d8, 2.2);
  key.position.set(-3.5, 6, 5); key.castShadow = true;
  key.shadow.mapSize.set(1536, 1536); key.shadow.camera.left = -3.5; key.shadow.camera.right = 3.5; key.shadow.camera.top = 3.5; key.shadow.camera.bottom = -3.5;
  key.shadow.camera.near = 1; key.shadow.camera.far = 20; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 4;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffa83a, 3.2); rim.position.set(4.5, 2.6, -4.5); scene.add(rim);
  const warm = new THREE.PointLight(0xffb347, 1.6, 4.5, 1.6); warm.position.set(0.2, 1.4, 1.2); scene.add(warm);

  const uniforms = { uTime: { value: 0 } };
  const world = new THREE.Group(); scene.add(world);
  world.add(createGround(uniforms));
  const backdrop = createFarmBackdrop(); world.add(backdrop);
  const flies = createFireflies(); world.add(flies);
  const nest = createNest(); world.add(nest);
  const hen = createHen(); world.add(hen);
  const eggs = SLOTS.map((s, i) => { const e = createEgg({ brown: true }); nest.add(e); return e; });
  const chicks = SLOTS.map((s, i) => { const c = createChick(i); world.add(c); return c; });
  const layFx = SLOTS.map(() => { const s = createSparkles(16); nest.add(s); return s; });
  const hatchFx = SLOTS.map(() => { const s = createSparkles(22); nest.add(s); return s; });
  const cheerFx = createSparkles(26); world.add(cheerFx);

  // ---------- layout / framing ----------
  let W = 1, H = 1, portrait = false;
  const frame = { x: 0.7, y: 0.53, dist: 10.6 };
  function resize() {
    const r = canvas.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    portrait = W / H < 0.9;
    const mobile = W < 1100;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, capture ? 2 : 1.6));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    if (portrait) { frame.x = 0.5; frame.y = layout === "stage" ? 0.5 : 0.68; frame.dist = 9.6; camera.fov = 30; }
    else if (mobile) { frame.x = 0.5; frame.y = 0.6; frame.dist = 8.4; camera.fov = 30; }
    else if (layout === "stage") { frame.x = 0.5; frame.y = 0.55; frame.dist = 8.2; camera.fov = 30; }
    else { frame.x = 0.69; frame.y = 0.5; frame.dist = 9.1; camera.fov = 30; }
    camera.setViewOffset(W, H, -(frame.x - 0.5) * W, -(frame.y - 0.5) * H, W, H);
    camera.updateProjectionMatrix();
  }

  // ---------- mouse parallax ----------
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  if (!capture) window.addEventListener("pointermove", (e) => { mouse.tx = e.clientX / window.innerWidth - 0.5; mouse.ty = e.clientY / window.innerHeight - 0.5; }, { passive: true });

  // ---------- timeline ----------
  const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3();
  const henPose = {};
  const camTarget = new THREE.Vector3();
  let lastStage = -1;

  function henState(t) {
    const P = henPose; for (const k in P) delete P[k];
    P.blink = 1; P.walk = 0; P.phase = 0; P.sit = 0;
    let pos = tmpV.set(0, 0, 0), ry = Math.PI / 2;
    const zPath = (x) => 0.45 * Math.sin((x + 4.2) * 0.5) * 0.4 + 0.1;
    // natural blinks
    const bl = (t * 0.73) % 1; if (bl < 0.04) P.blink = 0.1;

    if (t < T.walkA[1]) {
      const k = seg(t, ...T.walkA); const x = lerp(-4.4, -2.25, k);
      pos.set(x, 0, zPath(x)); P.walk = 1; P.phase = t * 2.4; ry = Math.PI / 2 - 0.12;
    } else if (t < T.peck[1]) {
      const k = seg(t, ...T.peck); pos.set(-2.25, 0, zPath(-2.25)); ry = Math.PI / 2 - 0.12 + bump(k) * 0.35;
      P.peck = Math.max(bump(seg(k, 0.08, 0.42)), bump(seg(k, 0.5, 0.84))); P.tailUp = bump(k) * 0.4;
      P.look = bump(seg(k, 0.85, 1)) * 0.4;
    } else if (t < T.walkB[1]) {
      const k = seg(t, ...T.walkB); const x = lerp(-2.25, -0.86, k);
      pos.set(x, 0, lerp(zPath(x), 0.0, smooth(k))); P.walk = 1 - seg(k, 0.85, 1); P.phase = t * 2.4; ry = Math.PI / 2 - 0.12 * (1 - k);
    } else if (t < T.hop[1]) {
      const k = seg(t, ...T.hop); const e = easeInOut(k);
      pos.set(lerp(-0.86, SEAT.x, e), SEAT.y * e + bump(k) * 0.55, lerp(0, SEAT.z, e));
      ry = Math.PI / 2 + 0.22 * e; P.flap = bump(k) * Math.abs(Math.sin(k * Math.PI * 5)); P.pitch = -bump(k) * 0.2;
      P.sit = seg(k, 0.8, 1) * 0.2;
    } else if (t < T.lays[2] + 1.2) {
      pos.copy(SEAT); ry = Math.PI / 2 + 0.22;
      const s = seg(t, T.settle[0], T.settle[1]);
      P.sit = lerp(0.2, 1, easeOut(s)); P.roll = Math.sin(s * Math.PI * 4) * 0.12 * (1 - s);
      for (const L of T.lays) {
        const k = seg(t, L - 0.2, L + 1.05);
        if (k > 0 && k < 1) {
          const rise = bump(seg(k, 0, 0.75));
          P.sit = lerp(1, 0.45, rise); P.tailUp = rise; P.pitch = rise * 0.22; P.blink = k > 0.35 && k < 0.5 ? 0.15 : P.blink;
          P.roll = Math.sin(k * Math.PI * 6) * 0.04 * rise;
        }
      }
      P.look = Math.sin(t * 0.9) * 0.25;
    } else if (t < T.incubate[1] + 0.35) {
      const shuffle = seg(t, T.incubate[0] - 0.95, T.incubate[0] - 0.1);
      pos.copy(SEAT).lerp(SEAT2, easeInOut(shuffle)); ry = Math.PI / 2 + 0.22 - bump(shuffle) * 0.15;
      P.sit = 1 - bump(shuffle) * 0.5; P.roll = Math.sin(shuffle * Math.PI * 3) * 0.08 * bump(shuffle);
      const inc = seg(t, T.incubate[0], T.incubate[1]);
      P.blink = inc > 0.02 && inc < 0.98 ? 0.08 : P.blink;
      P.bodyY = Math.sin(t * 5) * 0.008; // breathing
      P.neckX = bump(inc) * 0.25; P.headX = bump(inc) * 0.1; // dozing
    } else if (t < T.hopOff[1]) {
      const k = seg(t, T.incubate[1] + 0.35, T.hopOff[1]); const e = easeInOut(seg(k, 0.25, 1));
      pos.set(lerp(SEAT2.x, HEN_END.x, e), lerp(SEAT2.y, 0, e) + bump(seg(k, 0.25, 1)) * 0.6, lerp(SEAT2.z, HEN_END.z, e));
      ry = lerp(Math.PI / 2 + 0.22, -1.2, easeInOut(seg(k, 0.6, 1)));
      P.sit = 1 - seg(k, 0, 0.3); P.flap = bump(seg(k, 0.25, 1)) * Math.abs(Math.sin(k * Math.PI * 6)); P.pitch = -bump(seg(k, 0.25, 1)) * 0.2;
    } else {
      pos.copy(HEN_END); ry = -1.2;
      const cheer = seg(t, ...T.cheer);
      P.flap = bump(cheer) * Math.abs(Math.sin(cheer * Math.PI * 4)) * 0.9; P.pitch = -bump(cheer) * 0.12;
      const hatchWatch = seg(t, T.hatch[0] - 0.3, T.out[2] + 0.4);
      P.look = Math.sin(t * 1.3) * 0.25 * (1 - hatchWatch * 0.5) + (t < T.out[0] ? 0.35 : 0); P.tiltHead = t < T.out[0] ? 0.25 : Math.sin(t * 2) * 0.1;
      P.neckX = t < T.out[0] ? 0.25 : 0;
      // proud pecks with chicks
      const pk = seg(t, 17.9, 18.6); P.peck = bump(pk) * 0.9;
      P.bodyY = bump(seg(t, 13.0 + 0.8, 13.0 + 1.1)) * 0.05;
    }
    hen.position.copy(pos);
    hen.rotation.y = ry;
    poseHen(hen, P);
  }

  function eggsState(t) {
    SLOTS.forEach((slot, i) => {
      const egg = eggs[i], L = T.lays[i];
      const k = seg(t, L + 0.25, L + 0.95);
      egg.visible = t > L + 0.25;
      if (!egg.visible) return;
      // flight from under the hen to the slot
      const from = tmpV2.set(SEAT.x - 0.36, 0.32, SEAT.z + 0.02);
      const e = easeOut(k);
      egg.position.lerpVectors(from, slot.p, e); egg.position.y += bump(k) * 0.22 + bump(seg(k, 0.82, 1)) * 0.04;
      egg.rotation.set(slot.r[0] * e + (1 - e) * 1.2, slot.r[1], slot.r[2] * e + (1 - e) * 2.4);
      const land = seg(t, L + 0.85, L + 1.2);
      const sq = Math.sin(land * Math.PI * 3) * (1 - land) * 0.12;
      egg.scale.set(lerp(0.45, 1, easeOutBack(seg(k, 0, 0.6))) * (1 + sq), lerp(0.45, 1, easeOutBack(seg(k, 0, 0.6))) * (1 - sq), lerp(0.45, 1, easeOutBack(seg(k, 0, 0.6))) * (1 + sq));
      layFx[i].userData.set(slot.p.clone().add(new THREE.Vector3(0, 0.2, 0)), t - (L + 0.88), 0.9, 0.8);

      // hatching
      const H0 = T.hatch[i];
      const wob = seg(t, H0, H0 + 0.75);
      const crack = seg(t, H0 + 0.45, H0 + 0.85);
      const open = easeOut(seg(t, H0 + 0.85, H0 + 1.25));
      poseEgg(egg, { wobble: Math.sin(wob * Math.PI * 9) * 0.22 * bump(wob) + (open > 0 ? 0 : 0), crack, open, lidVisible: t < H0 + 2.2 ? 1 : 0 });
      hatchFx[i].userData.set(slot.p.clone().add(new THREE.Vector3(0, 0.28, 0)), t - (H0 + 0.85), 1.0, 1.1);
    });
  }

  function chicksState(t) {
    chicks.forEach((c, i) => {
      const H0 = T.hatch[i], O = T.out[i], slot = SLOTS[i].p;
      const emerge = seg(t, H0 + 0.88, H0 + 1.3);
      c.visible = emerge > 0;
      if (!c.visible) return;
      const P = {};
      const nestPos = tmpV.copy(slot).add(nest.position);
      if (t < O) {
        const e = easeOutBack(emerge, 2.2);
        c.position.set(nestPos.x, nestPos.y + 0.05 + e * 0.1, nestPos.z);
        c.scale.setScalar(lerp(0.4, 0.82, clamp(e, 0, 1.2)));
        c.rotation.y = -0.6 + Math.sin(t * 3 + i) * 0.4;
        P.squash = bump(seg(emerge, 0, 0.6)) * 0.6 - bump(seg(emerge, 0.6, 1)) * 0.25;
        P.look = Math.sin(t * 4 + i * 2) * 0.5; P.flap = bump(seg(t, H0 + 1.3, H0 + 1.7)) * 0.9;
      } else {
        const k = seg(t, O, O + 0.65);
        const end = CHICK_END[i];
        const start = tmpV2.set(nestPos.x, nestPos.y + 0.15, nestPos.z);
        if (k < 1) {
          const e = easeInOut(k);
          c.position.lerpVectors(start, end, e); c.position.y += bump(k) * 0.45;
          c.scale.setScalar(lerp(0.82, 1, k));
          c.rotation.y = Math.atan2(end.x - start.x, end.z - start.z);
          P.flap = bump(k) * Math.abs(Math.sin(k * 20)) * 1.2; P.squash = bump(k) * 0.35;
        } else {
          // idle: hops, pecks, look at mum
          const lt = t - O - 0.65, ph = (lt * (1.15 + i * 0.17) + i * 0.3) % 1;
          c.position.copy(end); c.position.x += Math.sin(lt * 0.8 + i) * 0.05; c.position.z += Math.cos(lt * 0.6 + i) * 0.04;
          c.position.y = ph < 0.25 ? bump(ph / 0.25) * 0.07 : 0;
          c.scale.setScalar(1);
          const toHen = Math.atan2(HEN_END.x - c.position.x, HEN_END.z - c.position.z);
          c.rotation.y = lerp(toHen, 0.2, 0.5 + 0.5 * Math.sin(lt * 1.3 + i * 2));
          P.squash = ph < 0.25 ? bump(ph / 0.25) * 0.3 : -bump(seg(ph, 0.25, 0.4)) * 0.2;
          const pk = (lt * 0.9 + i * 0.37) % 2.2; P.peck = pk < 0.3 ? bump(pk / 0.3) * 0.9 : 0;
          P.flap = ph > 0.6 && ph < 0.7 ? 0.5 : 0;
        }
      }
      poseChick(c, P);
    });
  }

  function envState(t) {
    const inc = seg(t, T.incubate[0], T.incubate[1]);
    let dawn = 1;
    if (inc > 0 && inc < 1) dawn = 0.5 + 0.5 * Math.cos(inc * Math.PI * 4);
    section.style.setProperty("--dawn", dawn.toFixed(3));
    hemi.intensity = lerp(0.22, 0.95, dawn);
    key.intensity = lerp(0.35, 2.3, dawn);
    rim.color.setRGB(lerp(0.45, 1, dawn), lerp(0.6, 0.66, dawn), lerp(1, 0.23, dawn));
    rim.intensity = lerp(1.6, 3.2, dawn);
    warm.intensity = lerp(0.6, 1.6, dawn);
    backdrop.userData.windows.emissiveIntensity = lerp(1.7, 0.75, dawn);
    // key light sweeps during time-lapse
    const sweep = inc > 0 && inc < 1 ? inc * Math.PI * 4 : 0;
    key.position.set(-3.5 * Math.cos(sweep), 6, 5 * Math.cos(sweep * 0.5));

    // cheer sparkles
    cheerFx.userData.set(HEN_END.clone().add(new THREE.Vector3(0, 1.3, 0)), t - T.cheer[0] - 0.05, 1.2, 1.4);

    // fade loop
    const fadeOut = seg(t, ...T.fade), fadeIn = seg(t, 0, 0.6);
    canvas.style.opacity = (Math.min(1 - fadeOut, fadeIn)).toFixed(3);

    // UI stages
    let stage = STAGES.findIndex(([a, b]) => t >= a && t < b); if (stage < 0) stage = 3;
    let day = 0;
    if (t >= T.incubate[0]) day = Math.round(1 + 20 * smooth(inc));
    onStage && onStage({ stage, progress: STAGES.map(([a, b]) => seg(t, a, b)), day, changed: stage !== lastStage });
    lastStage = stage;
  }

  // capture-only camera direction (trailer): multipliers/offsets on top of the scripted move
  const cam = { dist: 1, orbit: 0, height: 0.3, tx: 0, ty: 0, tz: 0, lock: null, fy: null };
  function cameraState(t, dt) {
    const inc = seg(t, T.incubate[0] - 0.5, T.incubate[1] + 0.4);
    const end = seg(t, T.hopOff[0], T.out[2] + 0.6);
    camTarget.set(lerp(-0.15, 0.42, easeInOut(end)) + lerp(-1.5, 0, easeInOut(seg(t, 0.2, 4.4))), 0.42, lerp(0.05, 0.45, easeInOut(end)));
    const dolly = 1 - bump(inc) * 0.14 - easeInOut(seg(t, 13, 16)) * 0.06;
    mouse.x += (mouse.tx - mouse.x) * Math.min(1, dt * 3); mouse.y += (mouse.ty - mouse.y) * Math.min(1, dt * 3);
    if (cam.lock) camTarget.set(cam.lock[0], cam.lock[1], cam.lock[2]);
    camTarget.x += cam.tx; camTarget.y += cam.ty; camTarget.z += cam.tz;
    if (cam.fy != null) camera.setViewOffset(W, H, -(frame.x - 0.5) * W, -(cam.fy - 0.5) * H, W, H);
    const d = frame.dist * dolly * cam.dist;
    const orbit = Math.sin(t * 0.21) * 0.08 + mouse.x * 0.22 + cam.orbit;
    camera.position.set(camTarget.x + Math.sin(orbit) * d, camTarget.y + d * cam.height - mouse.y * 0.6, camTarget.z + Math.cos(orbit) * d);
    camera.lookAt(camTarget);
  }

  // ---------- loop ----------
  let running = true, visible = true, raf = 0, last = performance.now(), offset = 0;
  const params = new URLSearchParams(location.search);
  if (params.has("herot")) offset = parseFloat(params.get("herot")) || 0;
  const t0 = performance.now();
  function render(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    const elapsed = (now - t0) / 1000 + offset;
    const t = ((elapsed % LOOP) + LOOP) % LOOP;
    uniforms.uTime.value = elapsed;
    henState(t); eggsState(t); chicksState(t); envState(t); cameraState(t, dt);
    flies.userData.update(elapsed);
    renderer.render(scene, camera);
  }
  function tick(now) { raf = requestAnimationFrame(tick); if (visible && running) render(now); }

  resize();
  window.addEventListener("resize", resize);
  if ("IntersectionObserver" in window && !capture) new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0 }).observe(section);
  raf = requestAnimationFrame(tick);
  render(performance.now());
  return { renderer, scene, camera, resize, cam, seek: (s) => (offset = s - (performance.now() - t0) / 1000) };
}
