// All locations of episode 1. options.kind picks one. People are about 2.5 tall; camera looks toward -z.
import * as THREE from 'three';
import { setRoot, rnd, mat, glow, add, box, cyl, ball, textPlane, label } from '/engine/kit.js';
import { dress } from './dress.js';
import { building, paintBuilding } from './building.js';
import { makeActor } from '/engine/actor.js';
import { CAST, STUDENTS } from './cast.js';

const clamp = (x) => Math.max(0, Math.min(1, x));
let S;   // scene being built

export const hemi = (a, b, i) => { const l = new THREE.HemisphereLight(a, b, i); S.add(l); return l; };
export const point = (c, i, x, y, z, d = 9, shadow = false) => {
  const l = new THREE.PointLight(c, i, d, 1.8); l.position.set(x, y, z);
  if (shadow) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.002; l.shadow.radius = 4; }
  S.add(l); return l;
};
export const spot = (c, i, from, to, angle = 1.1) => {
  const l = new THREE.SpotLight(c, i, 20, angle, 0.7, 1.5); l.position.set(...from); l.target.position.set(...to);
  l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0004; l.shadow.radius = 5; S.add(l, l.target); return l;
};
export const air = (bg, fog, near = 12, far = 30) => { S.background = new THREE.Color(bg); S.fog = new THREE.Fog(fog, near, far); };

export function dust(color, count = 220, w = 12, h = 4.2, size = 0.016) {
  const geo = new THREE.BufferGeometry();
  const d = Array.from({ length: count }, () => [(rnd() - 0.5) * w, rnd() * h, -3 + rnd() * 6, rnd() * 6.28]);
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  const p = new THREE.Points(geo, new THREE.PointsMaterial({ color, size, transparent: true, opacity: 0.5, depthWrite: false }));
  p.frustumCulled = false; S.add(p);
  return (t) => {
    const a = geo.attributes.position;
    d.forEach((q, j) => a.setXYZ(j, q[0] + Math.sin(t * 0.3 + q[3]) * 0.18, (q[1] + t * 0.035) % h, q[2] + Math.cos(t * 0.25 + q[3]) * 0.12));
    a.needsUpdate = true;
  };
}
export function floor(a, b, rough = 0.5, size = 1.1) {
  for (let i = -9; i <= 9; i++) for (let j = -5; j <= 7; j++) box(size - 0.015, 0.1, size - 0.015, mat((i + j) & 1 ? a : b, { roughness: rough }), i * size, -0.05, j * size, S, 0.004);
}
export const walls = (back, side, z = -4.1, half = 7.2, trim) => {
  box(half * 2 + 0.4, 6, 0.2, mat(back), 0, 3, z);
  for (const x of [-half, half]) box(0.2, 6, 11, mat(side), x, 3, z + 5.4);
  if (trim) { box(half * 2, 1.5, 0.05, mat(trim), 0, 0.75, z + 0.12); box(half * 2, 0.08, 0.08, mat('#d8cfb8'), 0, 1.52, z + 0.14); }
};
export function chair(x, z, color = '#8a5a34', parent = S) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  box(0.62, 0.07, 0.5, mat(color), 0, 0.62, 0, g); box(0.62, 0.62, 0.06, mat(color), 0, 1.07, -0.25, g);
  for (const dx of [-0.26, 0.26]) for (const dz of [-0.2, 0.2]) box(0.05, 0.6, 0.05, mat('#39414c', { metalness: 0.5 }), dx, 0.31, dz, g);
  return g;
}
export function desk(x, z, w = 1.2, color = '#a9774a') {
  box(w, 0.08, 0.7, mat(color), x, 1.02, z);
  for (const dx of [-w / 2 + 0.06, w / 2 - 0.06]) for (const dz of [-0.28, 0.28]) box(0.06, 1.0, 0.06, mat('#39414c', { metalness: 0.5 }), x + dx, 0.5, z + dz);
}
export function door(x, z, color = '#6d5138', number = null) {
  box(1.4, 3.1, 0.12, mat('#3a2c22'), x, 1.55, z);
  box(1.22, 2.95, 0.06, mat(color), x, 1.48, z + 0.07);
  box(0.7, 0.8, 0.02, mat('#0b1220', { roughness: 0.15, metalness: 0.4 }), x, 2.2, z + 0.11);
  box(0.04, 0.8, 0.03, mat('#3a2c22'), x, 2.2, z + 0.12);
  ball(0.055, mat('#c9a54e', { metalness: 0.8, roughness: 0.3 }), x + 0.45, 1.35, z + 0.14);
  if (number) textPlane(0.55, 0.22, label('#e8e2cc', '#222', [number], 40), x, 2.85, z + 0.12);
}
export const nightSky = (moon = true) => (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#060c26'); gr.addColorStop(1, '#2c3d74'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = '#cfd8ff'; for (let i = 0; i < 90; i++) g.fillRect(rnd() * w, rnd() * h * 0.6, 2, 2);
  if (moon) { g.fillStyle = '#f5f3dc'; g.beginPath(); g.arc(w * 0.78, h * 0.2, w * 0.045, 0, 7); g.fill(); }
};
export function windowFrame(x, y, z, w, h, draw, e = 0.8) {
  box(w + 0.18, h + 0.18, 0.08, mat('#2d3a48'), x, y, z);
  textPlane(w, h, draw, x, y, z + 0.06, e);
  box(0.06, h, 0.04, mat('#2d3a48'), x, y, z + 0.09); box(w, 0.06, 0.04, mat('#2d3a48'), x, y, z + 0.09);
}
// a person who is part of the set (drawn when needed), facing the +z side
export function extra(look, x, z, pose, y = 0) {
  const a = makeActor(S, look);
  const draw = (p = pose) => a.set(true, x, z, { t: 0, turn: 0.2, y, phone: false, ...p }, { position: new THREE.Vector3(x, 0, z + 20) });
  draw(); return { a, draw };
}

// ---------------------------------------------------------------- classroom (day)
function classroom() {
  air('#bcd6e6', '#cfe0e8', 16, 40);
  floor('#b99b78', '#c7aa86', 0.55);
  walls('#e6dcc3', '#d3c7aa', -4.1, 7.2, '#8fa890');
  box(5.4, 2.1, 0.08, mat('#8a6a44'), -0.4, 2.75, -3.97);
  textPlane(5.2, 1.92, (g, w, h) => { g.fillStyle = '#f4f6f2'; g.fillRect(0, 0, w, h); g.fillStyle = '#2c4f8f'; g.font = '600 62px P'; g.fillText('การตลาด 201', 60, 100); g.strokeStyle = '#c0453a'; g.lineWidth = 6; g.beginPath(); g.moveTo(80, 380); g.lineTo(300, 300); g.lineTo(450, 340); g.lineTo(700, 190); g.stroke(); g.font = '400 40px P'; g.fillStyle = '#333'; g.fillText('• ลูกค้าคือใคร', 760, 200); g.fillText('• ส่งงานวันศุกร์', 760, 280); }, -0.4, 2.75, -3.9, 0.25);
  for (const x of [4.2, 5.9]) windowFrame(x, 2.6, -3.97, 1.4, 2.0, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fd0f5'); gr.addColorStop(1, '#fdf1d0'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#4f8a52'; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(rnd() * w, h - rnd() * 90, 50 + rnd() * 40, 0, 7); g.fill(); } }, 0.9);
  for (const x of [-4.4, -2.2, 2.2, 4.4]) { desk(x, -0.9); chair(x, -1.45); box(0.35, 0.03, 0.28, mat('#e9e4d4'), x + 0.2, 1.08, -0.85); }
  chair(-2.45, -0.1); chair(-0.75, -0.1); desk(-1.6, 0.62, 2.4);
  box(0.5, 0.05, 0.36, mat('#3a6fb0'), -2.1, 1.09, 0.62); box(0.4, 0.04, 0.3, mat('#d9594c'), -0.9, 1.09, 0.6);
  box(1.4, 1.15, 0.6, mat('#9a6f46'), 3.2, 0.58, -2.9);
  const c = new THREE.Group(); c.position.set(-4.4, 3.5, -3.93); S.add(c); cyl(0.36, 0.36, 0.08, mat('#334'), 0, 0, 0, c).rotation.x = Math.PI / 2; add(new THREE.CircleGeometry(0.31, 36), mat('#f6f2e6'), 0, 0, 0.05, c); box(0.03, 0.2, 0.01, mat('#222'), 0, 0.09, 0.06, c); box(0.22, 0.025, 0.01, mat('#222'), 0.1, 0, 0.06, c);
  hemi('#fff6e0', '#9a8466', 0.85);
  spot('#ffe2ae', 55, [6.5, 5.5, 2], [0, 0, -1.5]);
  point('#fff2d8', 6, -3, 3.8, 0, 10);
  const d = dust('#fff3cf', 160);
  return { update: (t) => d(t) };
}

// ---------------------------------------------------------------- guard booth (evening)
function booth() {
  air('#1b1c34', '#2a2745', 10, 26);
  floor('#6d5d55', '#776660', 0.8);
  walls('#c3b394', '#a99a7e', -3.1, 4.2, '#6f7f74');
  windowFrame(0.2, 2.55, -2.97, 3.0, 1.7, (g, w, h) => { nightSky(false)(g, w, h); paintBuilding(g, w, h); }, 0.85);
  desk(0.2, -0.6, 3.0, '#8b6240');
  box(2.7, 0.5, 0.6, mat('#7a5436'), 0.2, 0.73, -0.62); box(0.7, 0.06, 0.04, mat('#c9a54e', { metalness: 0.7 }), -0.4, 0.75, -0.31);
  // keys, torch, inhaler, rule paper
  add(new THREE.TorusGeometry(0.11, 0.014, 8, 30), mat('#d8b45a', { metalness: 0.85, roughness: 0.3 }), -0.75, 1.08, -0.45).rotation.x = -Math.PI / 2;
  for (let i = 0; i < 4; i++) box(0.04, 0.02, 0.22, mat('#c9ced4', { metalness: 0.85, roughness: 0.3 }), -0.82 + i * 0.05, 1.08, -0.28).rotation.y = (i - 1.5) * 0.35;
  const torch = cyl(0.07, 0.07, 0.55, mat('#2c3a46', { metalness: 0.5 }), 1.0, 1.13, -0.55); torch.rotation.z = Math.PI / 2; cyl(0.1, 0.08, 0.14, mat('#c9ced4', { metalness: 0.8 }), 1.32, 1.13, -0.55).rotation.z = Math.PI / 2;
  cyl(0.045, 0.045, 0.2, mat('#2f9d5c'), 0.62, 1.16, -0.35); cyl(0.047, 0.047, 0.06, mat('#f2f2ee'), 0.62, 1.28, -0.35);
  const paper = textPlane(0.62, 0.85, (g, w, h) => { g.fillStyle = '#f1ead2'; g.fillRect(0, 0, w, h); g.fillStyle = '#22306a'; g.font = '600 17px P'; ['กฎปิดตึก', '1 ปิดไฟ ชั้น 5 ลงมา', '2 ถูกเรียก อย่าขานรับ', '3 ห้องน้ำ อย่าเคาะตอบ', '4 ห้อง 402 อย่านั่ง', '5 ลิฟต์เปิด อย่าเข้า', '6 ออกก่อนเที่ยงคืน', '7 สมุด อย่าอ่าน'].forEach((l, i) => g.fillText(l, 10, 28 + i * 25)); }, 0.12, 1.07, -0.42, 0.25);
  paper.rotation.x = -Math.PI / 2; paper.rotation.z = 0.08;
  box(0.5, 0.34, 0.3, mat('#222a33'), -1.0, 1.24, -0.85); textPlane(0.42, 0.26, label('#0d2a33', '#7fe8d0', ['CCTV'], 30), -1.0, 1.25, -0.69, 0.8);
  chair(-1.6, -1.5);
  textPlane(0.9, 1.1, label('#f2ead2', '#7a1f1f', ['ตารางเวร', 'ลุงชัย', 'ทุกคืน', '— — —'], 26), -2.6, 2.4, -2.97);
  textPlane(1.1, 0.36, label('#17324d', '#aef4ff', ['ป้อมยาม'], 56), 2.9, 3.2, -2.97, 0.9);
  for (let i = 0; i < 8; i++) { box(0.03, 0.22, 0.02, mat('#d8b45a', { metalness: 0.8 }), 2.45 + i * 0.13, 2.2, -2.96); ball(0.04, mat('#d8b45a', { metalness: 0.8 }), 2.45 + i * 0.13, 2.33, -2.95); }
  box(1.2, 0.08, 0.05, mat('#6b4a30'), 2.9, 2.4, -2.98);
  hemi('#8da0e0', '#2c2030', 0.45);
  spot('#ffcf8a', 38, [-0.5, 4.2, 1.2], [0.2, 0.9, -0.8], 0.9);
  point('#ffb45e', 5, 0.9, 1.9, -0.3, 5); point('#6a86ff', 8, 2.5, 3, -1.6, 7);
  const d = dust('#ffdcae', 140, 7, 3.6, 0.013);
  return { update: (t) => d(t) };
}

// ---------------------------------------------------------------- building front (night or day)
function exterior() {
  const here = S;
  air('#0a1232', '#16224a', 22, 60);
  box(60, 0.1, 40, mat('#2a2f3c', { roughness: 0.9 }), 0, -0.05, 4, S, 0.001);
  const sky = textPlane(60, 26, nightSky(true), 0, 11, -14, 0.9);
  const noon = textPlane(60, 26, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#6fb9ee'); gr.addColorStop(1, '#fbe9c4'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, 0, 11, -13.9, 0.85);
  for (const m of [sky, noon]) { m.material.fog = false; m.castShadow = false; }
  const { panes } = building(S, { z: -6.6 });
  // trees, lamp posts, bushes
  for (const x of [-8.8, 8.8, -11, 11.5]) {
    const z = Math.abs(x) > 10 ? -9 : -4.5; cyl(0.22, 0.3, 3.2, mat('#3a2c26'), x, 1.6, z);
    for (let i = 0; i < 16; i++) ball(0.6 + rnd() * 0.45, mat(i % 2 ? '#1d4234' : '#265241'), x + (rnd() - 0.5) * 2.4, 3.4 + rnd() * 2, z + (rnd() - 0.5) * 1.4);
  }
  for (let i = 0; i < 22; i++) ball(0.35 + rnd() * 0.2, mat('#234a3a'), (i < 11 ? -6.6 + i * 0.45 : 2.1 + (i - 11) * 0.45), 0.28, -5.3 + rnd() * 0.3);
  const lamps = [-3.9, 3.9].map((x) => { cyl(0.06, 0.09, 3.4, mat('#222a36', { metalness: 0.6 }), x, 1.7, -2.6); ball(0.2, glow('#ffd9a0', 2.2), x, 3.5, -2.6); return point('#ffbf72', 12, x, 3.4, -2.4, 8); });
  // motorbike
  const bike = new THREE.Group(); bike.position.set(2.3, 0, -0.9); S.add(bike);
  for (const x of [-0.62, 0.62]) { add(new THREE.TorusGeometry(0.3, 0.09, 10, 30), mat('#14161c'), x, 0.39, 0, bike); cyl(0.12, 0.12, 0.1, mat('#9aa4ae', { metalness: 0.8 }), x, 0.39, 0, bike).rotation.x = Math.PI / 2; }
  box(1.1, 0.35, 0.34, mat('#b03030', { roughness: 0.3, metalness: 0.4 }), -0.05, 0.62, 0, bike, 0.14); box(0.7, 0.13, 0.3, mat('#17181e'), -0.28, 0.85, 0, bike, 0.06);
  cyl(0.04, 0.04, 0.85, mat('#aab', { metalness: 0.8 }), 0.55, 0.75, 0, bike).rotation.z = 0.35; box(0.1, 0.08, 0.62, mat('#222'), 0.4, 1.17, 0, bike); ball(0.12, glow('#fff3c8', 1.8), 0.62, 0.98, 0, bike);
  // someone waving from the third floor
  const ghost = extra({ ...CAST.boy, top: '#8c4a30' }, -1.7, -5.95, { mode: 'stand', wide: 1, brow: 1, mouth: 0.8, turn: 0.1, lit: 0.7 }, 3.72);
  ghost.a.mesh.rotation.y = 0;
  {   // cut the figure off at the window's bottom edge (y 5.02) instead of standing a block in front of it
    const m = ghost.a.mesh; m.geometry.computeBoundingBox();
    const bb = m.geometry.boundingBox, lo = m.position.y + bb.min.y * m.scale.y, hi = m.position.y + bb.max.y * m.scale.y, v = ((4.98 - lo) / (hi - lo)).toFixed(4);
    m.material.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `if (vMapUv.y < ${v}) discard;\n#include <map_fragment>`); };
    m.material.customProgramCacheKey = () => 'window-cut' + v;
  }
  const h = hemi('#7f95d8', '#1e1a2a', 0.5);
  const moon = spot('#a9c0ff', 120, [9, 14, 8], [0, 3, -6], 0.9);
  const d = dust('#bcd0ff', 200, 16, 6, 0.02);
  const sun = new THREE.DirectionalLight('#fff0cf', 0); sun.position.set(5, 9, 10); S.add(sun);
  return {
    /** fx: lit:[floor numbers 1..5 with lights on], day:true, bike:true, ghost:true */
    update(t, fx = {}) {
      const day = !!fx.day, on = fx.lit || [];
      sky.visible = !day; noon.visible = day; bike.visible = !!fx.bike;
      sun.intensity = day ? 2.2 : 0;
      h.intensity = day ? 1.5 : 0.5; h.color.set(day ? '#fff4da' : '#7f95d8'); moon.color.set(day ? '#ffe5b0' : '#a9c0ff'); moon.intensity = day ? 320 : 120;
      here.fog.color.set(day ? '#cfe0ea' : '#16224a');
      lamps.forEach((l) => { l.intensity = day ? 0 : 12; });
      panes.forEach((p) => { const yes = on.includes(p.f + 1) || (fx.window3 && p.f === 2 && p.i === 2); p.m.emissive.set('#ffd88a'); p.m.emissiveIntensity = yes ? 0.85 : 0; });
      ghost.a.mesh.visible = !!fx.ghost; ghost.a.blob.visible = false;
      if (fx.ghost) {   // waves; fx.acts = [[time, gesture]] changes what the hands do
        let gesture = 'wave', from = 0;
        for (const [at, name] of fx.acts || []) if (t >= at) { gesture = name; from = at; }
        ghost.draw({ mode: 'stand', wide: 1, brow: 1, mouth: Math.abs(Math.sin(t * 6)) * 0.8, turn: 0.1, lit: 0.7, gesture, gt: fx.acts ? t - from : 9, t });
        ghost.a.mesh.rotation.y = 0; ghost.a.blob.visible = false;
      }
      d(t);
    },
  };
}

// ---------------------------------------------------------------- corridor
function corridor(o) {
  air('#070d1c', '#101c33', 8, 24);
  floor('#4e5e68', '#5a6c76', 0.28);
  walls('#8c9c8e', '#76857a', -3.1, 8, '#4a6258');
  const signs = {};
  for (const [x, n] of [[-5.2, '01'], [-1.7, '02'], [3.6, '03']]) { door(x, -3.0); signs[n] = textPlane(0.55, 0.22, label('#e8e2cc', '#222', [n], 40), x, 2.85, -2.88); }
  const floors = [1, 2, 3, 4, 5].map((n) => textPlane(0.85, 0.85, label('#17324d', '#ffd98a', [`ชั้น ${n}`], 60), 1.0, 2.65, -2.96, 0.55));
  box(0.22, 0.3, 0.05, mat('#e8e6de'), -0.55, 1.65, -2.97); box(0.08, 0.13, 0.03, mat('#9aa'), -0.55, 1.65, -2.93);
  box(0.5, 0.7, 0.2, mat('#b03a30'), 5.4, 1.3, -2.9); textPlane(0.34, 0.14, label('#fff', '#b03a30', ['ถังดับเพลิง'], 12), 5.4, 1.45, -2.78);
  textPlane(1.4, 0.8, label('#d9c9a0', '#3a2a1a', ['ประกาศ', 'ปิดอาคาร 22.00 น.'], 30), -3.45, 2.25, -2.97);
  const tubes = [-4.5, 0, 4.5].map((x) => { box(1.7, 0.08, 0.2, mat('#d8dee0'), x, 3.95, -1.8); return { m: add(new THREE.BoxGeometry(1.55, 0.06, 0.1), glow('#dff4ff', 1.5).clone(), x, 3.89, -1.8), l: point('#cfeaff', 7, x, 3.6, -1.6, 7, x === 0) }; });
  box(16, 0.3, 0.3, mat('#2c3a44'), 0, 4.25, -2.9);
  const h = hemi('#7d98d0', '#1c1a28', 0.3);
  point('#4f6fd0', 6, -7, 2.4, 0.5, 8);
  const d = dust('#d9f1ff', 200);
  return {
    /** fx: floor:1..5, off:[tube indexes that are out], flicker:true */
    update(t, fx = {}) {
      const n = fx.floor || o.floor || 5;
      floors.forEach((f, i) => { f.visible = i === n - 1; });
      tubes.forEach((u, i) => {
        let k = (fx.off || []).includes(i) ? 0 : 1;
        if (k && fx.flicker !== false && i === 2) k = Math.sin(t * 23) + Math.sin(t * 7.3) > 1.2 ? 0.15 : 1;
        u.m.material.emissiveIntensity = 1.5 * k; u.l.intensity = 7 * k;
      });
      d(t);
    },
  };
}

// ---------------------------------------------------------------- dark room with a ceiling fan
function fanroom() {
  air('#050a16', '#0b1428', 8, 22);
  floor('#3d4350', '#464d5b', 0.45);
  walls('#4b5568', '#3e475a', -4.1, 6);
  for (const x of [-3, 0, 3]) windowFrame(x, 2.6, -3.97, 1.7, 1.5, nightSky(x === 3), 0.55);
  for (const x of [-3.4, -1.1, 1.2, 3.5]) for (const z of [-2.6, -1.0]) { desk(x, z, 1.1, '#6d5642'); if (!(x === 1.2 && z === -1.0)) chair(x, z - 0.55, '#5c4632'); }
  const moved = chair(1.2, -1.55, '#7a5a3c');
  const fan = new THREE.Group(); fan.position.set(0, 3.7, -1.2); S.add(fan);
  cyl(0.03, 0.03, 0.7, mat('#9aa4ae', { metalness: 0.7 }), 0, 4.1, -1.2); cyl(0.2, 0.2, 0.18, mat('#c9ced4', { metalness: 0.6 }), 0, 0, 0, fan);
  for (let i = 0; i < 3; i++) { const b = new THREE.Group(); b.rotation.y = i * 2.094; fan.add(b); box(1.25, 0.03, 0.3, mat('#d5d9dc', { metalness: 0.4, roughness: 0.4 }), 0.8, 0, 0, b); }
  hemi('#93a8e8', '#2a2644', 1.25);
  spot('#b4caff', 130, [5, 4.8, -2.6], [0, 0, -0.4], 0.85);
  point('#ffd9a8', 9, -3.5, 2.8, 2.5, 11); point('#9ab4ff', 9, 0.5, 3.1, 0.2, 7);
  const d = dust('#b9ccff', 180);
  return {
    /** fx: spin: speed (0 = still), chairAt: time the chair starts to slide and turn to the door */
    update(t, fx = {}) {
      fan.rotation.y = t * (fx.spin ?? 9);
      const k = fx.chairAt === undefined ? 0 : clamp((t - fx.chairAt) / 2.2);
      moved.position.set(1.2 + k * 0.9, 0, -1.55 + k * 1.1); moved.rotation.y = k * 0.75;
      d(t);
    },
  };
}

// ---------------------------------------------------------------- library
function library() {
  air('#07060e', '#141020', 8, 22);
  floor('#4a3326', '#553b2c', 0.6, 0.9);
  walls('#2e2530', '#271f2a', -4.4, 7);
  const spines = ['#7c3030', '#2f5470', '#3f6a48', '#b08438', '#5a416c', '#8a7a60'];
  for (const sx of [-4.6, -2.2, 2.2, 4.6]) {
    box(2.2, 3.9, 0.55, mat('#3b281c'), sx, 1.95, -3.95);
    for (let r = 0; r < 5; r++) {
      box(2.1, 0.07, 0.6, mat('#573a27'), sx, 0.3 + r * 0.74, -3.9);
      let x = sx - 0.98;
      while (x < sx + 0.92) { const w = 0.07 + rnd() * 0.09, h = 0.38 + rnd() * 0.24; box(w, h, 0.34, mat(spines[Math.floor(rnd() * 6)]), x + w / 2, 0.34 + r * 0.74 + h / 2, -3.72, S, 0.008); x += w + 0.012 + (rnd() > 0.93 ? 0.16 : 0); }
    }
  }
  windowFrame(0, 2.7, -4.27, 1.5, 2.1, nightSky(true), 0.6);
  // reading table with one lamp and the open notebook
  box(2.9, 0.1, 1.3, mat('#7a4f30', { roughness: 0.45 }), 0, 1.02, -0.8);
  for (const dx of [-1.32, 1.32]) for (const dz of [-0.55, 0.55]) box(0.1, 1.0, 0.1, mat('#4a2f1e'), dx, 0.5, -0.8 + dz);
  const page = (side) => (g, w, h) => {
    g.fillStyle = '#efe5cb'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b6bfca'; g.lineWidth = 2;
    for (let y = 34; y < h - 10; y += 22) { g.beginPath(); g.moveTo(8, y); g.lineTo(w - 8, y); g.stroke(); }
    if (side) { g.fillStyle = '#1d2f6b'; g.font = '600 20px P'; g.fillText('คืนที่…', 20, 55); g.strokeStyle = '#26386f'; for (let y = 78; y < h - 30; y += 22) { g.beginPath(); g.moveTo(20, y); for (let x = 20; x < 60 + rnd() * (w - 80); x += 9) g.lineTo(x, y - rnd() * 9); g.stroke(); } }
  };
  for (const [dx, side] of [[-0.31, 0], [0.31, 1]]) { box(0.6, 0.05, 0.8, mat('#5b2222'), dx, 1.09, -0.7); const p = textPlane(0.55, 0.74, page(side), dx, 1.125, -0.7, 0.32); p.rotation.x = -Math.PI / 2; }
  cyl(0.17, 0.2, 0.05, mat('#b08d46', { metalness: 0.8, roughness: 0.3 }), 0.95, 1.1, -1.05); cyl(0.025, 0.025, 0.55, mat('#b08d46', { metalness: 0.8 }), 0.95, 1.38, -1.05);
  const shade = add(new THREE.CylinderGeometry(0.13, 0.3, 0.26, 28, 1, true), mat('#2f7a55', { side: THREE.DoubleSide, roughness: 0.4 }), 0.78, 1.66, -0.98); shade.rotation.z = 0.28;
  const bulb = ball(0.09, glow('#ffe1a0', 3).clone(), 0.75, 1.6, -0.97);
  chair(-0.9, -1.8, '#5c3a24'); chair(1.9, -0.7, '#5c3a24').rotation.y = -1.2;
  const lamp = point('#ffbd66', 9, 0.7, 1.6, -0.8, 6, true);
  hemi('#5a64a8', '#150f18', 0.28);
  spot('#7f9cff', 40, [-3, 5, 1], [0, 1, -3], 0.8);
  const d = dust('#ffd79a', 220, 6, 3.4, 0.012);
  return {
    update(t, fx = {}) { const k = fx.lamp === false ? 0 : 1 - (Math.sin(t * 31) > 0.97 ? 0.5 : 0); lamp.intensity = 9 * k; bulb.material.emissiveIntensity = 3 * k; d(t); },
  };
}

// ---------------------------------------------------------------- fourth-floor toilet
function toilet() {
  air('#0d0c08', '#1c1a10', 7, 20);
  floor('#8e9488', '#a2a79a', 0.25, 0.55);
  walls('#b4b89c', '#9a9e86', -4.1, 5);
  for (let x = -4.8; x < 5; x += 0.4) box(0.012, 6, 0.01, mat('#8b8f78'), x, 3, -3.99);
  for (let y = 0.4; y < 6; y += 0.4) box(10, 0.012, 0.01, mat('#8b8f78'), 0, y, -3.99);
  const doors = [-2.4, 0, 2.4].map((x, i) => {
    for (const dx of [-1.17, 1.17]) box(0.09, 2.75, 1.7, mat('#5f8279'), x + dx, 1.65, -3.2);
    box(2.34, 0.14, 0.1, mat('#46625b'), x, 3.0, -2.36);
    const g = new THREE.Group(); g.position.set(x - 1.08, 0, -2.36); S.add(g);
    box(2.14, 2.55, 0.08, mat('#74998e', { roughness: 0.55 }), 1.08, 1.66, 0, g);      // gap underneath
    ball(0.06, mat('#c9ced4', { metalness: 0.85, roughness: 0.25 }), 1.92, 1.45, 0.07, g);
    box(0.16, 0.09, 0.02, glow(i === 2 ? '#ff4136' : '#5fd08a', 0.8), 1.92, 1.65, 0.05, g);
    box(0.5, 0.5, 0.55, mat('#e8eae6', { roughness: 0.2 }), x, 0.27, -3.55);
    return g;
  });
  // hand that takes the tissue
  const hand = new THREE.Group(); S.add(hand);
  const skin = mat('#d4e2df', { emissive: '#8fa8a4', emissiveIntensity: 0.25 });
  const limb = (r1, r2, a, b) => {      // a tapered finger or arm segment from a to b, with a round joint
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
    const m = add(new THREE.CylinderGeometry(r2, r1, d.length(), 14), skin, 0, 0, 0, hand);
    m.position.copy(A).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    ball(r2, skin, ...b, hand);
  };
  limb(0.085, 0.062, [0, 0.03, -0.75], [0, 0.0, -0.02]);
  ball(0.1, skin, 0, -0.01, 0.1, hand, [1.2, 0.55, 1.15]);
  for (let i = 0; i < 4; i++) {
    const x = -0.087 + i * 0.058, len = 0.15 - Math.abs(i - 1.4) * 0.02;
    limb(0.027, 0.024, [x, 0.0, 0.15], [x * 1.25, 0.045, 0.15 + len]);
    limb(0.024, 0.017, [x * 1.25, 0.045, 0.15 + len], [x * 1.45, -0.04, 0.17 + len * 1.9]);
  }
  limb(0.036, 0.028, [-0.08, -0.01, 0.04], [-0.18, 0.0, 0.14]); limb(0.028, 0.019, [-0.18, 0.0, 0.14], [-0.2, -0.04, 0.25]);
  const tissue = new THREE.Group(); tissue.position.set(0, 0.12, -1.55); S.add(tissue);
  box(0.44, 0.18, 0.3, mat('#3a7fc0', { roughness: 0.5 }), 0, 0, 0, tissue, 0.08);
  box(0.24, 0.012, 0.1, mat('#1e4f80'), 0, 0.092, 0, tissue); ball(0.09, mat('#f6f6f2'), 0, 0.12, 0, tissue, [1.2, 0.7, 0.5]);
  textPlane(0.34, 0.11, label('#e8f2fb', '#1e4f80', ['ทิชชู่'], 22), 0, 0, 0.153, 0.25, tissue);
  cyl(0.012, 0.012, 1.1, mat('#222'), 0.2, 4.0, -1.2);
  const swing = new THREE.Group(); swing.position.set(0.2, 3.45, -1.2); S.add(swing);
  ball(0.13, glow('#ffe9a0', 3.2), 0, 0, 0, swing); cyl(0.07, 0.07, 0.12, mat('#444'), 0, 0.15, 0, swing);
  const lamp = point('#ffd978', 16, 0.2, 3.3, -1.1, 9, true);
  hemi('#9aa88a', '#181608', 0.3);
  point('#4a7a6a', 5, -4, 1.5, 0, 6);
  const d = dust('#ffeaa8', 120, 8);
  return {
    /** fx: open: time stall 3 opens, hand:true (hand under the door), tissue:true */
    update(t, fx = {}) {
      const k = fx.open === undefined ? 0 : clamp((t - fx.open) / 2);
      doors[2].rotation.y = -k * 1.35;
      hand.visible = !!fx.hand; hand.position.set(2.2, 0.17, -2.25 + Math.sin(t * 1.4) * 0.05); hand.rotation.y = -0.18;
      tissue.visible = !!fx.tissue; tissue.position.x = 2.12;
      const s = Math.sin(t * 1.7) * 0.06; swing.position.x = 0.2 + s; lamp.position.x = 0.2 + s;
      lamp.intensity = Math.sin(t * 19) + Math.sin(t * 3.1) > 1.75 ? 3 : 16;
      d(t);
    },
  };
}

// ---------------------------------------------------------------- room 402
function room402() {
  air('#040a12', '#0a1822', 9, 24);
  floor('#39454c', '#424f57', 0.4);
  walls('#52656a', '#43545a', -5.1, 7);
  box(6.4, 2.2, 0.08, mat('#6a4e34'), 0, 2.6, -4.97);
  textPlane(6.2, 2.0, (g, w, h) => { g.fillStyle = '#16332a'; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = 'rgba(230,240,232,.85)'; g.font = '600 74px P'; g.fillText('ใบเช็กชื่อ', 90, 130); g.font = '400 54px P'; g.fillText('402', w - 220, 120); g.lineWidth = 3; for (let y = 220; y < h - 60; y += 72) { g.beginPath(); g.moveTo(90, y); for (let x = 90; x < 400 + rnd() * 900; x += 16) g.lineTo(x, y - rnd() * 22); g.stroke(); } }, 0, 2.6, -4.9, 0.4);
  box(1.5, 1.2, 0.7, mat('#4e3a2a'), -4.1, 0.6, -3.9);
  door(5.4, -5.0, '#56412e', '402');
  const students = [];
  let n = 0;
  for (const z of [-2.6, -0.9]) for (const x of [-4.2, -2.2, 0, 2.2, 4.2]) {
    if (z === -2.6 && x === 0) continue;          // the empty seat in the front row
    desk(x, z - 0.5, 1.15, '#5b4636');
    students.push(extra(STUDENTS[n++ % 4], x, z, { mode: 'back' }, -0.42));
  }
  desk(0, -3.1, 1.15, '#8a6a4a'); chair(0, -2.55, '#9a744e');
  const seatLight = point('#ffe6b0', 0, 0, 2.4, -2.6, 3.5);
  hemi('#6c93a8', '#121a1e', 0.5);
  spot('#a8d8e8', 55, [-6, 4.6, 1], [0.5, 0.5, -2.6], 0.9);
  point('#58e0c0', 6, 0, 3.6, -4.2, 7);
  const d = dust('#c4f0e8', 220);
  let turned = null;
  return {
    /** fx: turned:true (every head turns round), seat:true (light on the empty seat) */
    update(t, fx = {}) {
      if (!!fx.turned !== turned) { turned = !!fx.turned; students.forEach((s) => s.draw({ mode: 'back', headFront: turned, dead: true })); }
      seatLight.intensity = fx.seat ? 7 : 0;
      d(t);
    },
  };
}

// ---------------------------------------------------------------- third-floor lift
function lift() {
  air('#070b18', '#101a2e', 9, 24);
  floor('#4e5e68', '#5a6c76', 0.28);
  for (const x of [-4.7, 4.7]) box(6.4, 6, 0.25, mat('#84948a'), x, 3, -2.9);   // wall edge ends inside the door post (no shared faces)
  box(3.0, 2.7, 0.25, mat('#84948a'), 0, 4.65, -2.9);
  for (const x of [-1.5, 1.5]) box(0.2, 3.35, 0.35, mat('#b9c0c6', { metalness: 0.8, roughness: 0.3 }), x, 1.65, -2.82);
  box(3.2, 0.2, 0.35, mat('#b9c0c6', { metalness: 0.8, roughness: 0.3 }), 0, 3.35, -2.82);
  // inside the car: mirror walls
  box(3.2, 3.4, 0.1, mat('#bfd0d8', { metalness: 0.75, roughness: 0.18 }), 0, 1.7, -4.9);
  for (const x of [-1.6, 1.6]) box(0.1, 3.4, 1.9, mat('#a8bac4', { metalness: 0.7, roughness: 0.25 }), x, 1.7, -3.95);
  box(3.1, 0.06, 1.9, mat('#6a5a4a'), 0, 0.01, -3.95);
  for (const x of [-1.0, 0, 1.0]) box(0.03, 3.3, 0.02, mat('#dfe8ec', { metalness: 0.9, roughness: 0.15 }), x, 1.7, -4.83);
  const inside = point('#eaf6ff', 0, 0, 3.0, -3.7, 6);
  const strip = add(new THREE.BoxGeometry(2.4, 0.06, 0.3), glow('#eefaff', 0).clone(), 0, 3.22, -3.9);
  const leaf = [-1, 1].map((s) => { const d = box(1.42, 3.2, 0.08, mat('#97a2aa', { metalness: 0.85, roughness: 0.32 }), s * 0.72, 1.6, -2.84); for (let k = -0.45; k <= 0.5; k += 0.45) box(0.015, 3.1, 0.02, mat('#7d8890', { metalness: 0.85 }), k, 0, 0.05, d); return d; });
  box(0.28, 0.6, 0.06, mat('#c9ced4', { metalness: 0.8 }), 1.95, 1.5, -2.74);
  const button = ball(0.06, glow('#ffb040', 0).clone(), 1.95, 1.62, -2.68); ball(0.05, mat('#555'), 1.95, 1.4, -2.7);
  textPlane(0.8, 0.28, label('#0c0c10', '#ff5040', ['▲ 3'], 48), 0, 3.65, -2.74, 1.1);
  textPlane(0.85, 1.05, label('#f2ead2', '#8a1f1f', ['ลิฟต์เสีย', 'งดใช้', '✕'], 42), -2.5, 2.1, -2.76);
  door(-4.8, -2.72); door(4.8, -2.72);
  hemi('#7d98d0', '#1c1a28', 0.34);
  point('#cfeaff', 7, -3.5, 3.6, -1, 8, true); point('#4f6fd0', 5, 4, 2.4, 0.5, 8);
  const d = dust('#d9f1ff', 160);
  return {
    /** fx: open: 0..1 or openAt: time the doors start to open */
    update(t, fx = {}) {
      const k = fx.closeAt !== undefined ? 1 - clamp((t - fx.closeAt) / 2) : fx.openAt !== undefined ? clamp((t - fx.openAt) / 1.4) : fx.open ?? 0;
      leaf.forEach((m, i) => { m.position.x = (i ? 1 : -1) * (0.72 + k * 1.3); m.visible = k < 0.98; });
      inside.intensity = 3.2 * k; strip.material.emissiveIntensity = 0.6 * k; button.material.emissiveIntensity = k ? 2 : 0;
      d(t);
    },
  };
}

// ---------------------------------------------------------------- stairs
function stairs() {
  air('#060b18', '#0f1a2e', 9, 24);
  floor('#46535c', '#4f5d66', 0.4);
  walls('#8c9c8e', '#76857a', -5.4, 5.5, '#4a6258');
  for (let i = 0; i < 11; i++) { box(3.2, 0.24, 0.5, mat('#7b8288'), 0.4, 0.12 + i * 0.24, -1.1 - i * 0.38); box(3.2, 0.04, 0.06, mat('#d0a83c'), 0.4, 0.245 + i * 0.24, -0.87 - i * 0.38); }
  for (const x of [-1.25, 2.05]) {
    for (let i = 0; i < 11; i += 2) cyl(0.03, 0.03, 1.1, mat('#2c3844', { metalness: 0.7 }), x, 0.75 + i * 0.24, -1.1 - i * 0.38);
    const rail = box(0.09, 0.09, 4.7, mat('#8a5a34'), x, 2.52, -3.0); rail.rotation.x = Math.atan(0.24 / 0.38);
  }
  windowFrame(-3.2, 3.2, -5.27, 1.3, 1.6, nightSky(true), 0.7);
  textPlane(0.8, 0.8, label('#17324d', '#ffd98a', ['1'], 140), 3.6, 2.7, -5.26, 0.55);
  hemi('#7d98d0', '#1c1a28', 0.36);
  spot('#a9c0ff', 55, [-5, 5.5, -2], [0.5, 0.5, -2], 0.8);
  point('#ffd0a0', 5, 2.8, 2.6, 0.5, 7, true);
  const d = dust('#c9dcff', 180);
  return { update: (t) => d(t) };
}

// ---------------------------------------------------------------- teachers' room with the copier
function copyroom() {
  air('#05090f', '#0b1618', 8, 20);
  floor('#4a5258', '#535c62', 0.4);
  walls('#566460', '#475450', -3.6, 6);
  windowFrame(-3.4, 2.7, -3.47, 2.0, 1.4, nightSky(false), 0.5);
  desk(-3.4, -2.3, 1.8, '#6d5642'); desk(3.8, -2.3, 1.8, '#6d5642');
  for (const x of [-3.8, -3.1, 3.5, 4.2]) for (let k = 0; k < 4; k++) box(0.4, 0.07, 0.3, mat(['#d9d4c4', '#c9a15a', '#7a93ad'][k % 3]), x + (rnd() - 0.5) * 0.1, 1.1 + k * 0.075, -2.3);
  box(1.9, 1.35, 0.95, mat('#c9ced0', { roughness: 0.4 }), 0.2, 0.68, -2.1, S, 0.08);
  box(1.95, 0.22, 1.0, mat('#3c4650'), 0.2, 1.46, -2.1); box(1.85, 0.12, 0.9, mat('#d8dcde'), 0.2, 1.66, -2.2);
  for (let k = 0; k < 3; k++) box(1.6, 0.05, 0.02, mat('#8a949c'), 0.2, 0.3 + k * 0.36, -1.61);
  box(0.5, 0.18, 0.04, glow('#6dffb0', 0.9), 0.75, 1.3, -1.6);
  box(1.0, 0.04, 0.45, mat('#aab2b8'), 0.2, 1.0, -1.45);
  const bar = add(new THREE.BoxGeometry(0.09, 0.03, 0.86), glow('#4dff8a', 4).clone(), 0.2, 1.59, -2.15);
  const green = point('#4dff90', 8, 0.2, 1.9, -1.8, 6);
  const photo = (stage) => (g, w, h) => {      // a bad photocopy: ton from behind, and someone closer each sheet
    g.fillStyle = '#e9e9e4'; g.fillRect(0, 0, w, h); g.fillStyle = '#bfc0bb'; g.fillRect(10, 10, w - 20, h - 20);
    const man = (x, y, s, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, 18 * s, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - 30 * s, y + 90 * s); g.quadraticCurveTo(x - 28 * s, y + 18 * s, x, y + 18 * s); g.quadraticCurveTo(x + 28 * s, y + 18 * s, x + 30 * s, y + 90 * s); g.fill(); };
    if (stage === 6) { g.fillStyle = '#111'; g.font = '700 34px P'; g.textAlign = 'center'; g.fillText('หมูกระทะ', w / 2, h / 2); return; }
    man(w * 0.45, h * 0.38, 1.3, '#3a3a38');
    if (stage >= 3) man(w * (stage >= 5 ? 0.62 : 0.72), h * (stage >= 5 ? 0.35 : 0.3), stage >= 5 ? 1.35 : stage >= 4 ? 1.05 : 0.7, '#101010');
    if (stage >= 5) { g.fillStyle = '#eee'; for (const dx of [-8, 8]) { g.beginPath(); g.arc(w * 0.62 + dx, h * 0.34, 3.5, 0, 7); g.fill(); } }
    for (let i = 0; i < 700; i++) { g.fillStyle = rnd() > 0.5 ? 'rgba(0,0,0,.25)' : 'rgba(255,255,255,.3)'; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
  };
  for (let i = 0; i < 26; i++) { const p = textPlane(0.5, 0.68, photo(1 + (i % 2)), 0.2 + (rnd() - 0.5) * 3.6, 0.012 + i * 0.0012, -0.9 + (rnd() - 0.5) * 1.6, 0.18); p.rotation.set(-Math.PI / 2, 0, rnd() * 6.28); }
  const sheets = [1, 2, 3, 4, 5, 6].map((s) => textPlane(1.15, 1.55, photo(s), 0.1, 1.9, 0.2, 0.42));
  const out = box(0.7, 0.015, 0.5, mat('#f0f0ea'), 0.2, 1.04, -1.3);
  hemi('#5f8890', '#10181a', 0.38);
  spot('#8fb8d0', 35, [-5, 4.5, 1], [0, 0.5, -2], 0.9);
  const d = dust('#bfffe0', 120, 8);
  return {
    /** fx: copying (default true), sheet: 1..6 holds that print up to the camera */
    update(t, fx = {}) {
      const run = fx.copying !== false, s = (t % 1.3) / 1.3;
      bar.visible = run; bar.position.x = 0.2 + Math.sin(s * Math.PI * 2) * 0.8;
      green.intensity = run ? 5 + 5 * Math.abs(Math.sin(s * Math.PI * 2)) : 0; green.position.x = bar.position.x;
      out.position.z = -1.55 + (run ? s * 0.35 : 0.3);
      sheets.forEach((m, i) => { m.visible = fx.sheet === i + 1; });
      d(t);
    },
  };
}

// ---------------------------------------------------------------- dorm room
function dorm() {
  air('#12101e', '#1e1a2e', 9, 22);
  floor('#8a6a4e', '#946f52', 0.65, 0.8);
  walls('#93a4ac', '#7f9098', -3.4, 4.4);
  windowFrame(1.9, 2.6, -3.27, 1.5, 1.4, nightSky(true), 0.75);
  box(2.6, 0.35, 1.3, mat('#6b4a36'), -2.2, 0.3, -2.4); box(2.5, 0.3, 1.2, mat('#e6e0d0'), -2.2, 0.58, -2.4, S, 0.12);
  box(0.7, 0.22, 1.0, mat('#f2efe6'), -3.085, 0.82, -2.4, S, 0.1); box(1.65, 0.2, 1.24, mat('#4a6fa0'), -1.75, 0.8, -2.38, S, 0.09);
  chair(-0.35, -0.12); desk(0.85, 0.1, 1.3);
  cyl(0.19, 0.14, 0.26, mat('#d8453a'), 0.75, 1.19, 0.12); cyl(0.195, 0.19, 0.03, mat('#f4efe0'), 0.75, 1.33, 0.12);
  for (const dx of [-0.03, 0.04]) cyl(0.01, 0.01, 0.45, mat('#c9a06a'), 0.78 + dx, 1.45, 0.12).rotation.z = -0.6;
  for (let i = 0; i < 4; i++) textPlane(0.42, 0.55, label('#f4efe2', '#b3261e', ['ค้างชำระ', i % 2 ? 'ค่าหอ' : '฿'], 20), -0.6 + i * 0.5, 2.3 + (i % 2) * 0.12, -3.27).rotation.z = (rnd() - 0.5) * 0.3;
  cyl(0.28, 0.3, 0.05, mat('#333'), 3.3, 0.03, -2.2); cyl(0.025, 0.025, 1.4, mat('#aab', { metalness: 0.6 }), 3.3, 0.72, -2.2); add(new THREE.TorusGeometry(0.36, 0.02, 8, 36), mat('#cdd'), 3.3, 1.55, -2.1);
  hemi('#a8b0e0', '#3a2a30', 0.6);
  spot('#ffd49a', 30, [0, 4.2, 1.5], [0, 0.8, -1], 1.0);
  point('#6f8dff', 9, 2.0, 2.6, -2.4, 6);
  const d = dust('#ffe0c0', 100, 7, 3.4, 0.012);
  return { update: (t) => d(t) };
}

// ---------------------------------------------------------------- hospital room (the guard's phone call)
function hospital() {
  air('#cfe0e4', '#d8e8ea', 14, 30);
  floor('#b8c4c6', '#c6d0d2', 0.35);
  walls('#dfeae6', '#c9d8d4', -3.2, 4.4, '#9fc4bc');
  windowFrame(2.2, 2.6, -3.07, 1.5, 1.4, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f7a964'); gr.addColorStop(1, '#fbe3b0'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, 0.9);
  box(2.9, 0.3, 1.2, mat('#f4f6f6'), -0.7, 0.55, -1.1, S, 0.1); box(2.9, 0.12, 1.2, mat('#9aa8b0', { metalness: 0.6 }), -0.7, 0.34, -1.1);
  box(0.12, 1.3, 1.25, mat('#9aa8b0', { metalness: 0.6 }), -2.2, 0.75, -1.1); box(0.7, 0.25, 0.9, mat('#e8f0f8'), -1.75, 0.82, -1.1, S, 0.12);
  chair(-0.45, -0.12, '#7fb0a8');
  cyl(0.025, 0.025, 2.4, mat('#aab', { metalness: 0.7 }), 1.1, 1.2, -1.3); box(0.28, 0.42, 0.1, mat('#d8f0f4', { transparent: true, opacity: 0.75 }), 1.1, 2.3, -1.3);
  box(0.8, 0.55, 0.12, mat('#222a33'), -2.6, 2.5, -3.0); textPlane(0.68, 0.42, label('#0d2a20', '#6dffb0', ['39.2 °C'], 30), -2.6, 2.5, -2.93, 0.9);
  textPlane(1.3, 0.36, label('#2f7f6a', '#fff', ['ห้องผู้ป่วย 7'], 44), 0, 3.3, -3.08, 0.3);
  hemi('#fff4e4', '#8a9a9c', 0.9); spot('#ffd9a8', 40, [4, 4.5, 0], [-0.5, 0.5, -1], 0.9);
  return { update: () => {} };
}

const KINDS = { classroom, booth, exterior, corridor, fanroom, library, toilet, room402, lift, stairs, copyroom, dorm, hospital };
export const use = (scene) => { S = scene; setRoot(scene); return scene; };
export function build(scene, opts) {
  S = scene; setRoot(scene);
  const world = KINDS[opts.kind](opts);
  dress(opts.kind, scene);
  return world;
}
