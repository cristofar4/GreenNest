// =========================================================
// GreenNest — procedural 3D models (hen, chick, egg, nest, farm diorama)
// Everything is built from primitives + canvas textures: no external models.
// =========================================================
import * as THREE from "three";

// ---------- math helpers ----------
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const smooth = (t) => t * t * (3 - 2 * t);
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);
export const easeIn = (t) => t * t * t;
export const easeOutBack = (t, s = 1.70158) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
export const easeOutElastic = (t) => (t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1);
export const bump = (t) => Math.sin(clamp(t) * Math.PI); // 0 → 1 → 0
export function rng(seed = 1) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// ---------- textures ----------
function canvasTex(w, h, draw, repeat = [1, 1]) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat);
  t.anisotropy = 4;
  return t;
}

export function featherTexture(base, edge, light, { rows = 26, cols = 30, seed = 3 } = {}) {
  const r = rng(seed);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const cw = w / cols, rh = h / rows;
    for (let y = -1; y < rows + 1; y++) {
      for (let x = -1; x < cols + 1; x++) {
        const cx = (x + (y % 2 ? 0.5 : 0)) * cw, cy = y * rh;
        const grd = g.createRadialGradient(cx, cy - rh * 0.3, 1, cx, cy, cw * 0.75);
        grd.addColorStop(0, light); grd.addColorStop(0.65, base); grd.addColorStop(1, edge);
        g.globalAlpha = 0.55 + r() * 0.35;
        g.fillStyle = grd; g.beginPath();
        g.ellipse(cx + (r() - 0.5) * cw * 0.3, cy, cw * (0.6 + r() * 0.15), rh * (1.1 + r() * 0.3), (r() - 0.5) * 0.3, 0, Math.PI);
        g.fill();
        g.globalAlpha = 1;
      }
    }
  }, [2, 1]);
}

function strawTexture() {
  const r = rng(11);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#9C7436"; g.fillRect(0, 0, w, h);
    const cols = ["#E2BD6E", "#C99A4B", "#B5853A", "#F0D38D", "#8A6430", "#D8AE5C"];
    for (let i = 0; i < 1400; i++) {
      g.strokeStyle = cols[(r() * cols.length) | 0]; g.lineWidth = 1 + r() * 2.4; g.globalAlpha = 0.6 + r() * 0.4;
      const x = r() * w, y = r() * h, a = r() * Math.PI, l = 20 + r() * 70;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (r() - 0.5) * 10, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
  }, [3, 1]);
}

function speckleTexture(base, dots, amount = 260, seed = 5) {
  const r = rng(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < amount; i++) { g.fillStyle = dots; g.globalAlpha = 0.08 + r() * 0.18; g.beginPath(); g.arc(r() * w, r() * h, 0.6 + r() * 1.8, 0, 7); g.fill(); }
  });
}

export function glowSprite(color = "255,200,90") {
  return canvasTex(64, 64, (g) => {
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, `rgba(${color},1)`); grd.addColorStop(0.25, `rgba(${color},.65)`); grd.addColorStop(1, `rgba(${color},0)`);
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  });
}

// ---------- materials ----------
const fluff = (color, sheenColor, extra = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.86, metalness: 0, sheen: 1, sheenColor, sheenRoughness: 0.45, ...extra });
const glossy = (color, extra = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.35, ...extra });

function mesh(geo, mat, { pos, rot, scale, shadow = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  if (pos) m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  if (scale) Array.isArray(scale) ? m.scale.set(...scale) : m.scale.setScalar(scale);
  m.castShadow = shadow; m.receiveShadow = true;
  return m;
}
const S = (r, w = 32, h = 24) => new THREE.SphereGeometry(r, w, h);

// =========================================================
// HEN
// =========================================================
export function createHen() {
  const tex = {
    body: featherTexture("#9E461F", "#8A3A18", "#B0592A", { seed: 2 }),
    wing: featherTexture("#7E3217", "#6A280F", "#93421F", { rows: 16, cols: 18, seed: 4 }),
    neck: featherTexture("#C26C2F", "#AA5824", "#D9873F", { rows: 30, cols: 34, seed: 7 }),
  };
  const M = {
    body: fluff("#ffffff", "#FFB27A", { map: tex.body }),
    breast: fluff("#ffffff", "#FFC08A", { map: tex.neck }),
    wing: fluff("#ffffff", "#E58A55", { map: tex.wing }),
    neck: fluff("#ffffff", "#FFD08F", { map: tex.neck }),
    tail: fluff("#2E140A", "#7A3A1C", { roughness: 0.6 }),
    comb: glossy("#E0322A", { roughness: 0.45 }),
    beak: glossy("#F2A81D"),
    leg: glossy("#F0B232", { roughness: 0.5 }),
    eye: new THREE.MeshPhysicalMaterial({ color: "#0B0B0B", roughness: 0.08, clearcoat: 1 }),
    eyeRing: glossy("#E8A21E"),
    white: new THREE.MeshBasicMaterial({ color: "#ffffff" }),
  };

  const root = new THREE.Group(); root.name = "hen";
  const body = new THREE.Group(); root.add(body); // bob / sit / tilt
  body.position.y = 0;

  // torso
  body.add(mesh(S(0.5, 48, 36), M.body, { pos: [0, 0.78, -0.02], scale: [0.86, 0.8, 1.02] }));
  body.add(mesh(S(0.38, 40, 30), M.breast, { pos: [0, 0.8, 0.3], scale: [0.95, 1, 0.9] }));
  body.add(mesh(S(0.3, 32, 24), M.body, { pos: [0, 0.98, -0.38], scale: [0.85, 0.8, 1] })); // back/saddle
  // thighs
  for (const s of [-1, 1]) body.add(mesh(S(0.17), M.body, { pos: [0.2 * s, 0.5, 0.02], scale: [1, 1.15, 1.1] }));

  // tail fan
  const tail = new THREE.Group(); tail.position.set(0, 1.0, -0.52); body.add(tail);
  const tailGeo = S(0.5, 24, 16);
  [-0.42, -0.14, 0.14, 0.42].forEach((a, i) => {
    const f = mesh(tailGeo, M.tail, { scale: [0.07, 0.42, 0.17] });
    const p = new THREE.Group(); p.rotation.set(-0.55 - (i % 2) * 0.12, 0, a); f.position.y = 0.3; p.add(f); tail.add(p);
  });
  const tailMid = mesh(S(0.5, 24, 16), M.wing, { pos: [0, 0.2, 0.05], scale: [0.22, 0.32, 0.2], rot: [-0.5, 0, 0] }); tail.add(tailMid);

  // wings (pivot at shoulder)
  const wings = [];
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(0.37 * s, 0.98, 0.16);
    const w = mesh(S(0.5, 32, 24), M.wing, { pos: [0.03 * s, -0.17, -0.22], scale: [0.13, 0.4, 0.62], rot: [0.25, 0, 0.08 * s] });
    const tip = mesh(S(0.5, 24, 16), M.tail, { pos: [0.02 * s, -0.12, -0.58], scale: [0.09, 0.22, 0.3], rot: [0.5, 0, 0] });
    pivot.add(w, tip); body.add(pivot); wings.push(pivot);
  }

  // neck + head (pivots)
  const neck = new THREE.Group(); neck.position.set(0, 1.0, 0.3); body.add(neck);
  neck.add(mesh(S(0.25, 32, 24), M.neck, { pos: [0, 0.18, 0.04], scale: [0.95, 1.35, 0.95] }));
  const head = new THREE.Group(); head.position.set(0, 0.42, 0.1); neck.add(head);
  head.add(mesh(S(0.205, 40, 30), M.neck, { pos: [0, 0, 0], scale: [0.95, 1, 1.05] }));
  // beak
  const beakTop = mesh(new THREE.ConeGeometry(0.065, 0.17, 20), M.beak, { pos: [0, -0.02, 0.24], rot: [Math.PI / 2 + 0.25, 0, 0] });
  const beakBot = mesh(new THREE.ConeGeometry(0.045, 0.11, 16), M.beak, { pos: [0, -0.06, 0.2], rot: [Math.PI / 2 + 0.45, 0, 0] });
  head.add(beakTop, beakBot);
  // comb
  [[0, 0.2, 0.1, 0.07], [0, 0.235, 0.02, 0.078], [0, 0.22, -0.07, 0.07], [0, 0.18, -0.14, 0.055], [0, 0.17, 0.17, 0.05]].forEach(([x, y, z, r]) =>
    head.add(mesh(S(r, 20, 16), M.comb, { pos: [x, y, z], scale: [0.55, 1.15, 1] })));
  // wattles
  for (const s of [-1, 1]) head.add(mesh(S(0.05, 20, 16), M.comb, { pos: [0.035 * s, -0.15, 0.15], scale: [0.6, 1.35, 0.8] }));
  // eyes
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(0.15 * s, 0.05, 0.1); e.rotation.y = 0.5 * s;
    e.add(mesh(S(0.05, 20, 16), M.eyeRing, { scale: [0.5, 1, 1], shadow: false }));
    e.add(mesh(S(0.038, 20, 16), M.eye, { pos: [0.012 * s, 0, 0.004], shadow: false }));
    e.add(mesh(S(0.011, 8, 8), M.white, { pos: [0.04 * s, 0.014, 0.012], shadow: false }));
    head.add(e); eyes.push(e);
  }
  // legs (attached to root so they stay planted)
  const legs = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(0.17 * s, 0.44, 0.04); root.add(hip);
    hip.add(mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.4, 12), M.leg, { pos: [0, -0.2, 0] }));
    const foot = new THREE.Group(); foot.position.set(0, -0.4, 0); hip.add(foot);
    [-0.5, 0, 0.5].forEach((a) => { const toe = mesh(new THREE.CylinderGeometry(0.018, 0.012, 0.17, 8), M.leg, { pos: [Math.sin(a) * 0.08, 0, Math.cos(a) * 0.08], rot: [Math.PI / 2, 0, 0] }); toe.rotation.y = a; toe.rotation.order = "YXZ"; foot.add(toe); });
    foot.add(mesh(new THREE.CylinderGeometry(0.014, 0.01, 0.1, 6), M.leg, { pos: [0, 0, -0.05], rot: [Math.PI / 2, 0, 0] }));
    legs.push(hip);
  }

  root.userData = { body, neck, head, wings, tail, eyes, legs };
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return root;
}

// pose helper: pass a state object, sets the rig
export function poseHen(hen, p) {
  const { body, neck, head, wings, tail, eyes, legs } = hen.userData;
  const walk = p.walk || 0, phase = p.phase || 0;
  const step = Math.sin(phase * Math.PI * 2);
  body.position.y = (p.bodyY || 0) + walk * Math.abs(Math.cos(phase * Math.PI * 2)) * 0.035 - (p.sit || 0) * 0.3;
  body.rotation.z = (p.roll || 0) + walk * step * 0.05;
  body.rotation.x = p.pitch || 0;
  // head bob: hold-then-thrust
  const thrust = walk * (((phase * 2) % 1) < 0.5 ? ((phase * 2) % 1) * 2 : 1 - (((phase * 2) % 1) - 0.5) * 2);
  neck.rotation.x = (p.peck || 0) * 1.15 + thrust * 0.1 - 0.05 + (p.neckX || 0);
  neck.position.z = 0.3 + thrust * 0.05;
  head.rotation.x = -(p.peck || 0) * 0.5 + (p.headX || 0);
  head.rotation.y = p.look || 0;
  head.rotation.z = p.tiltHead || 0;
  const flap = p.flap || 0;
  wings[0].rotation.z = -flap * 1.1; wings[1].rotation.z = flap * 1.1;
  wings[0].rotation.x = wings[1].rotation.x = -flap * 0.3;
  tail.rotation.x = -(p.tailUp || 0) * 0.5;
  const blink = p.blink ?? 1;
  eyes.forEach((e) => (e.scale.y = Math.max(0.08, blink)));
  legs.forEach((l, i) => {
    l.rotation.x = walk * (i ? step : -step) * 0.55;
    const fold = clamp(p.sit || 0);
    l.scale.y = 1 - fold * 0.7;
    l.visible = fold < 0.98;
  });
}

// =========================================================
// CHICK
// =========================================================
export function createChick(seed = 1) {
  const tint = ["#FFD43B", "#FFCF2E", "#FFDB5C", "#FFC928"][seed % 4];
  const M = {
    fluff: fluff(tint, "#FFF6C2"),
    beak: glossy("#FF8A1F"),
    eye: new THREE.MeshPhysicalMaterial({ color: "#090909", roughness: 0.1, clearcoat: 1 }),
    white: new THREE.MeshBasicMaterial({ color: "#ffffff" }),
    leg: glossy("#FF9A2E"),
  };
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  body.add(mesh(S(0.13, 32, 24), M.fluff, { pos: [0, 0.15, 0], scale: [1, 0.96, 1.08] }));
  const head = new THREE.Group(); head.position.set(0, 0.3, 0.05); body.add(head);
  head.add(mesh(S(0.095, 32, 24), M.fluff));
  head.add(mesh(new THREE.ConeGeometry(0.026, 0.06, 12), M.beak, { pos: [0, -0.01, 0.1], rot: [Math.PI / 2, 0, 0] }));
  head.add(mesh(S(0.025, 12, 10), M.fluff, { pos: [0, 0.095, -0.01], scale: [0.6, 1.3, 1] })); // tuft
  for (const s of [-1, 1]) {
    head.add(mesh(S(0.017, 12, 10), M.eye, { pos: [0.055 * s, 0.025, 0.07], shadow: false }));
    head.add(mesh(S(0.006, 6, 6), M.white, { pos: [0.06 * s, 0.032, 0.083], shadow: false }));
  }
  const wings = [];
  for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(0.11 * s, 0.2, 0); w.add(mesh(S(0.5, 16, 12), M.fluff, { pos: [0.01 * s, -0.03, -0.02], scale: [0.04, 0.09, 0.12] })); body.add(w); wings.push(w); }
  for (const s of [-1, 1]) {
    const l = mesh(new THREE.CylinderGeometry(0.01, 0.009, 0.07, 6), M.leg, { pos: [0.045 * s, 0.035, 0.01] });
    const f = mesh(new THREE.BoxGeometry(0.05, 0.008, 0.06), M.leg, { pos: [0.045 * s, 0.004, 0.03] });
    root.add(l, f);
  }
  root.userData = { body, head, wings };
  return root;
}

export function poseChick(c, p) {
  const { body, head, wings } = c.userData;
  const sq = p.squash || 0; // + stretch, - squash
  body.scale.set(1 - sq * 0.25, 1 + sq * 0.4, 1 - sq * 0.25);
  head.rotation.x = p.peck || 0;
  head.rotation.y = p.look || 0;
  const f = p.flap || 0; wings[0].rotation.z = -f; wings[1].rotation.z = f;
}

// =========================================================
// EGG (two halves separated by a zig-zag crack seam)
// =========================================================
const EGG_H = 0.36, EGG_R = 0.135;
function eggPoint(u, v, target) {
  const t = Math.PI * v;
  const r = EGG_R * Math.sin(t) * (1 + 0.13 * Math.cos(t));
  target.set(Math.cos(u) * r, (-Math.cos(t) * EGG_H) / 2 + EGG_H / 2, Math.sin(u) * r);
  return target;
}
const TEETH = 9, SEAM = 0.6, AMP = 0.065;
const seamV = (u) => { const x = ((u / (Math.PI * 2)) * TEETH) % 1; return SEAM + AMP * (Math.abs(x * 2 - 1) * 2 - 1); };

function eggPart(top, U = 72, J = 28, scale = 1) {
  const pos = [], uv = [], idx = [];
  const p = new THREE.Vector3();
  for (let j = 0; j <= J; j++) {
    const s = j / J;
    for (let i = 0; i <= U; i++) {
      const u = (i / U) * Math.PI * 2, sv = seamV(u);
      const v = top ? sv + s * (1 - sv) : s * sv;
      eggPoint(u, v, p); pos.push(p.x * scale, p.y * scale, p.z * scale); uv.push(i / U, v);
    }
  }
  for (let j = 0; j < J; j++) for (let i = 0; i < U; i++) {
    const a = j * (U + 1) + i, b = a + U + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function crackGeometry() {
  const pts = [];
  const p = new THREE.Vector3();
  for (let i = 0; i <= TEETH * 2; i++) { const u = (i / (TEETH * 2)) * Math.PI * 2; eggPoint(u, seamV(u), p); pts.push(p.clone().multiplyScalar(1.012)); }
  const curve = new THREE.CatmullRomCurve3(pts, true, "catmullrom", 0.05);
  return new THREE.TubeGeometry(curve, 160, 0.0055, 5, true);
}

let EGG_CACHE;
function eggAssets() {
  if (EGG_CACHE) return EGG_CACHE;
  const shellTex = speckleTexture("#F3E1C3", "#9A6B3C", 320, 9);
  EGG_CACHE = {
    bottom: eggPart(false), top: eggPart(true), crack: crackGeometry(),
    shell: new THREE.MeshPhysicalMaterial({ color: "#ffffff", map: shellTex, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.4, sheen: 0.4, sheenColor: "#FFF4DD", side: THREE.DoubleSide }),
    brown: new THREE.MeshPhysicalMaterial({ color: "#E7B98A", map: shellTex, roughness: 0.45, clearcoat: 0.3, side: THREE.DoubleSide }),
    crackMat: new THREE.MeshBasicMaterial({ color: "#3A2410" }),
  };
  return EGG_CACHE;
}

export function createEgg({ brown = true } = {}) {
  const A = eggAssets();
  const mat = brown ? A.brown : A.shell;
  const root = new THREE.Group();
  const wob = new THREE.Group(); root.add(wob); // wobble pivot at base
  const bottom = mesh(A.bottom, mat); wob.add(bottom);
  const lid = new THREE.Group(); lid.position.y = EGG_H * SEAM; wob.add(lid);
  const top = mesh(A.top, mat, { pos: [0, -EGG_H * SEAM, 0] }); lid.add(top);
  const crack = new THREE.Mesh(A.crack, A.crackMat); crack.geometry = A.crack; wob.add(crack);
  crack.visible = false;
  root.userData = { wob, lid, bottom, top, crack, crackCount: A.crack.index.count };
  return root;
}
export const EGG = { H: EGG_H, R: EGG_R, SEAM };

export function poseEgg(egg, p) {
  const { wob, lid, crack, crackCount } = egg.userData;
  wob.rotation.z = p.wobble || 0;
  wob.rotation.x = (p.wobble || 0) * 0.5;
  const c = p.crack || 0;
  crack.visible = c > 0.001 && (p.open || 0) < 0.05;
  if (crack.visible) crack.geometry.setDrawRange(0, Math.floor((crackCount * c) / 6) * 6);
  const o = p.open || 0, fly = p.fly ?? 1;
  lid.position.y = EGG_H * SEAM + o * 0.34 * fly + bump(o) * 0.12 * fly + o * 0.07 * (1 - fly);
  lid.position.x = o * 0.22 * fly + o * 0.16 * (1 - fly);
  lid.rotation.z = -o * (2.3 * fly + 1.05 * (1 - fly));
  lid.rotation.x = o * 0.6 * fly + o * 0.15 * (1 - fly);
  lid.visible = (p.lidVisible ?? 1) > 0;
}

// =========================================================
// NEST
// =========================================================
export function createNest() {
  const tex = strawTexture();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, color: "#ffffff" });
  const inner = new THREE.MeshStandardMaterial({ map: tex, roughness: 1, color: "#9a8060" });
  const root = new THREE.Group();
  const torus = new THREE.TorusGeometry(0.6, 0.22, 28, 90);
  torus.rotateX(Math.PI / 2);
  const pa = torus.attributes.position, v = new THREE.Vector3(), r = rng(7);
  const noise = (x, z, y) => Math.sin(x * 9.1 + z * 3.3) * 0.5 + Math.sin(z * 11.7 - x * 4.1 + y * 6) * 0.5;
  for (let i = 0; i < pa.count; i++) {
    v.fromBufferAttribute(pa, i);
    const n = noise(v.x, v.z, v.y) * 0.035;
    v.multiplyScalar(1 + n); v.y *= 0.7; pa.setXYZ(i, v.x, v.y + 0.12, v.z);
  }
  torus.computeVertexNormals();
  root.add(mesh(torus, mat));
  const bowl = new THREE.SphereGeometry(0.62, 48, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  root.add(mesh(bowl, inner, { pos: [0, 0.16, 0], scale: [1, 0.26, 1] }));
  // loose straws
  const stick = new THREE.CylinderGeometry(0.007, 0.007, 0.34, 4);
  const colors = ["#E7C27A", "#C99A4B", "#AD823C", "#F3DA97", "#8F6A33"].map((c) => new THREE.Color(c));
  const inst = new THREE.InstancedMesh(stick, new THREE.MeshStandardMaterial({ roughness: 0.9 }), 260);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), p = new THREE.Vector3();
  for (let i = 0; i < inst.count; i++) {
    const a = r() * Math.PI * 2, rad = 0.5 + r() * 0.3;
    p.set(Math.cos(a) * rad, 0.1 + r() * 0.2, Math.sin(a) * rad);
    e.set((r() - 0.5) * 1.2, -a + (r() - 0.5) * 0.9, Math.PI / 2 + (r() - 0.5) * 0.7);
    q.setFromEuler(e); sc.set(1, 0.6 + r() * 0.9, 1);
    m4.compose(p, q, sc); inst.setMatrixAt(i, m4); inst.setColorAt(i, colors[(r() * colors.length) | 0]);
  }
  inst.castShadow = true; inst.receiveShadow = true;
  root.add(inst);
  return root;
}

// =========================================================
// DIORAMA: ground, grass, fence, barn, silo, trees, fireflies
// =========================================================
export function createGround(uniforms) {
  const group = new THREE.Group();
  const groundTex = canvasTex(512, 512, (g, w, h) => {
    const grd = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
    grd.addColorStop(0, "rgba(58,104,58,1)"); grd.addColorStop(0.35, "rgba(34,74,44,1)"); grd.addColorStop(0.7, "rgba(16,44,28,.9)"); grd.addColorStop(1, "rgba(8,22,16,0)");
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    const r = rng(21);
    for (let i = 0; i < 3500; i++) { g.fillStyle = `rgba(${r() > 0.5 ? "120,170,90" : "10,30,20"},${0.05 + r() * 0.08})`; g.fillRect(r() * w, r() * h, 2, 2); }
  });
  groundTex.wrapS = groundTex.wrapT = THREE.ClampToEdgeWrapping; groundTex.repeat.set(1, 1);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(9, 96), new THREE.MeshStandardMaterial({ map: groundTex, transparent: true, roughness: 1, depthWrite: false }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; group.add(ground);

  // grass
  const blade = new THREE.ConeGeometry(0.016, 0.2, 3); blade.translate(0, 0.1, 0);
  const gm = new THREE.MeshStandardMaterial({ roughness: 0.85 });
  gm.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uniforms.uTime;
    sh.vertexShader = "uniform float uTime;\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      vec4 ip = instanceMatrix[3];
      float hh = max(position.y, 0.0) * 4.5;
      transformed.x += sin(uTime * 1.7 + ip.x * 1.9 + ip.z * 1.2) * 0.07 * hh;
      transformed.z += cos(uTime * 1.2 + ip.x * 1.3) * 0.035 * hh;`);
  };
  const N = 2600, grass = new THREE.InstancedMesh(blade, gm, N);
  const r = rng(5), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const greens = ["#3F7A3A", "#4E8F44", "#2F6332", "#5FA34E", "#7DB85A", "#356B36"].map((c) => new THREE.Color(c));
  let k = 0;
  while (k < N) {
    const a = r() * Math.PI * 2, d = 0.9 + Math.pow(r(), 0.8) * 6.2;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (Math.hypot(x - 0, z - 0) < 0.95) continue; // keep nest clear
    if (z > -0.2 && z < 1.2 && x < -0.6 && x > -5) { if (r() > 0.25) continue; } // path
    p.set(x, 0, z); e.set((r() - 0.5) * 0.4, r() * Math.PI, (r() - 0.5) * 0.4); q.setFromEuler(e);
    const sz = 0.6 + r() * 0.9; s.set(sz, sz * (0.7 + r() * 0.8), sz);
    m4.compose(p, q, s); grass.setMatrixAt(k, m4); grass.setColorAt(k, greens[(r() * greens.length) | 0]); k++;
  }
  grass.receiveShadow = true; grass.castShadow = false; group.add(grass);

  // tiny flowers
  const fl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshStandardMaterial({ color: "#FFD25E", emissive: "#FF9A1F", emissiveIntensity: 0.25 }), 40);
  for (let i = 0; i < 40; i++) { const a = r() * Math.PI * 2, d = 1.4 + r() * 4; p.set(Math.cos(a) * d, 0.2 + r() * 0.08, Math.sin(a) * d); m4.makeTranslation(p.x, p.y, p.z); fl.setMatrixAt(i, m4); }
  group.add(fl);
  return group;
}

export function createFarmBackdrop() {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: "#5B3A22", roughness: 0.9 });
  // fence arc
  const postGeo = new THREE.BoxGeometry(0.09, 0.62, 0.09), railGeo = new THREE.BoxGeometry(1, 0.06, 0.04);
  const R = 3.3, a0 = -2.5, a1 = -0.55, n = 9;
  let prev = null;
  for (let i = 0; i < n; i++) {
    const a = lerp(a0, a1, i / (n - 1));
    const x = Math.cos(a) * R + 0.4, z = Math.sin(a) * R;
    const post = mesh(postGeo, wood, { pos: [x, 0.31, z] }); g.add(post);
    if (prev) {
      for (const y of [0.25, 0.48]) {
        const rail = mesh(railGeo, wood, { pos: [(x + prev.x) / 2, y, (z + prev.z) / 2] });
        const len = Math.hypot(x - prev.x, z - prev.z); rail.scale.x = len + 0.06; rail.rotation.y = -Math.atan2(z - prev.z, x - prev.x); g.add(rail);
      }
    }
    prev = { x, z };
  }
  // barn
  const barn = new THREE.Group(); barn.position.set(3.4, 0, -7.6); barn.rotation.y = -0.4; g.add(barn);
  const red = new THREE.MeshStandardMaterial({ color: "#5E1F15", roughness: 0.85 });
  const trim = new THREE.MeshStandardMaterial({ color: "#D9C7A3", roughness: 0.8 });
  const roof = new THREE.MeshStandardMaterial({ color: "#2A1A14", roughness: 0.7 });
  barn.add(mesh(new THREE.BoxGeometry(2.6, 1.6, 2), red, { pos: [0, 0.8, 0] }));
  const tri = new THREE.Shape(); tri.moveTo(-1.5, 0); tri.lineTo(0, 0.95); tri.lineTo(1.5, 0); tri.lineTo(-1.5, 0);
  const roofGeo = new THREE.ExtrudeGeometry(tri, { depth: 2.2, bevelEnabled: false }); roofGeo.translate(0, 0, -1.1);
  barn.add(mesh(roofGeo, roof, { pos: [0, 1.6, 0] }));
  barn.add(mesh(new THREE.BoxGeometry(3.1, 0.08, 2.3), roof, { pos: [0, 1.62, 0] }));
  const win = new THREE.MeshStandardMaterial({ color: "#3a2208", emissive: "#FF9A1F", emissiveIntensity: 1.6, fog: false });
  barn.add(mesh(new THREE.BoxGeometry(0.8, 1.0, 0.05), trim, { pos: [0, 0.5, 1.01] }));
  barn.add(mesh(new THREE.BoxGeometry(0.66, 0.86, 0.06), win, { pos: [0, 0.5, 1.02], shadow: false }));
  barn.add(mesh(new THREE.BoxGeometry(0.34, 0.34, 0.06), win, { pos: [0, 1.75, 1.02], shadow: false }));
  for (const s of [-1, 1]) barn.add(mesh(new THREE.BoxGeometry(0.34, 0.3, 0.06), win, { pos: [0.85 * s, 0.95, 1.02], shadow: false }));
  g.userData.windows = win;
  // silo
  const silo = new THREE.Group(); silo.position.set(5.6, 0, -8.2); g.add(silo);
  const metal = new THREE.MeshStandardMaterial({ color: "#8FA39A", roughness: 0.35, metalness: 0.6 });
  silo.add(mesh(new THREE.CylinderGeometry(0.55, 0.55, 2.8, 32), metal, { pos: [0, 1.4, 0] }));
  silo.add(mesh(new THREE.SphereGeometry(0.55, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), metal, { pos: [0, 2.8, 0] }));
  for (let i = 0; i < 4; i++) silo.add(mesh(new THREE.TorusGeometry(0.555, 0.012, 6, 40), metal, { pos: [0, 0.5 + i * 0.6, 0], rot: [Math.PI / 2, 0, 0] }));
  // trees
  const leaf = new THREE.MeshStandardMaterial({ color: "#163D26", roughness: 0.9 });
  const leaf2 = new THREE.MeshStandardMaterial({ color: "#1E4D2F", roughness: 0.9 });
  const trunk = new THREE.MeshStandardMaterial({ color: "#2B1A10" });
  [[-1.2, -6.6, 1.3], [-2.6, -5.6, 1], [6.2, -6.2, 1.5], [-6, -6.5, 1.2], [0.2, -7.6, 0.9], [-4.4, -4.8, 0.8], [5.4, -4.4, 0.9]].forEach(([x, z, s], i) => {
    const t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(s);
    t.add(mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.6, 8), trunk, { pos: [0, 0.3, 0] }));
    t.add(mesh(new THREE.IcosahedronGeometry(0.75, 1), i % 2 ? leaf : leaf2, { pos: [0, 1.15, 0], scale: [1, 1.15, 1] }));
    t.add(mesh(new THREE.IcosahedronGeometry(0.5, 1), i % 2 ? leaf2 : leaf, { pos: [0.35, 0.9, 0.2] }));
    g.add(t);
  });
  return g;
}

export function createFireflies(count = 110) {
  const geo = new THREE.BufferGeometry();
  const r = rng(99), base = new Float32Array(count * 3), pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) { base[i * 3] = (r() - 0.5) * 11; base[i * 3 + 1] = 0.2 + r() * 3.2; base[i * 3 + 2] = -5 + r() * 7; }
  pos.set(base);
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ size: 0.075, map: glowSprite(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: "#FFD27A", opacity: 0.75 });
  const pts = new THREE.Points(geo, mat);
  pts.userData.update = (t) => {
    for (let i = 0; i < count; i++) {
      pos[i * 3] = base[i * 3] + Math.sin(t * 0.3 + i) * 0.3;
      pos[i * 3 + 1] = base[i * 3 + 1] + Math.sin(t * 0.5 + i * 1.7) * 0.25;
      pos[i * 3 + 2] = base[i * 3 + 2] + Math.cos(t * 0.27 + i * 0.6) * 0.3;
    }
    geo.attributes.position.needsUpdate = true;
  };
  return pts;
}

// sparkle bursts — deterministic by age
export function createSparkles(n = 18) {
  const geo = new THREE.OctahedronGeometry(0.035, 0);
  const mat = new THREE.MeshBasicMaterial({ color: "#FFE08A" });
  const inst = new THREE.InstancedMesh(geo, mat, n);
  inst.frustumCulled = false;
  const r = rng(42), dirs = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + r() * 0.3, el = 0.3 + r() * 0.9; dirs.push(new THREE.Vector3(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)).multiplyScalar(0.5 + r() * 0.6)); }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), e = new THREE.Euler();
  inst.userData.set = (origin, age, dur = 0.9, size = 1) => {
    const k = clamp(age / dur);
    const on = age > 0 && age < dur;
    for (let i = 0; i < n; i++) {
      p.copy(dirs[i]).multiplyScalar(easeOut(k) * 0.9 * size).add(origin); p.y -= k * k * 0.25;
      e.set(age * 6 + i, age * 4, 0); q.setFromEuler(e);
      const sc = on ? (1 - k) * (0.6 + (i % 3) * 0.3) * size : 0; s.setScalar(sc);
      m4.compose(p, q, s); inst.setMatrixAt(i, m4);
    }
    inst.instanceMatrix.needsUpdate = true;
  };
  inst.userData.set(new THREE.Vector3(), -1);
  return inst;
}
