// More locations and object close-ups, so that pictures do not repeat. Same conventions as sets.js.
import * as THREE from 'three';
import { rnd, mat, glow, add, box, cyl, ball, textPlane, label } from '/engine/kit.js';
import { use, hemi, point, spot, air, dust, floor, walls, chair, desk, door, windowFrame, nightSky, extra } from './sets.js';
import { CAST, STUDENTS } from './cast.js';
import { dress, chainRun, closeUpRoom } from './dress.js';
import { building, lightPanes } from './building.js';

const clamp = (x) => Math.max(0, Math.min(1, x));
const metal = (c, r = 0.3) => mat(c, { metalness: 0.8, roughness: r });
let S;

const flat = (w, h, color, x, y, z, e = 0) => textPlane(w, h, (g, a, b) => { g.fillStyle = color; g.fillRect(0, 0, a, b); }, x, y, z, e, S);
const gradient = (a, b) => (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, w, h); };
const ground = (color, rough = 0.9) => box(60, 0.1, 40, mat(color, { roughness: rough }), 0, -0.05, 4, S, 0.001);
const backdrop = (draw, y = 9, z = -14, e = 0.85) => { const m = textPlane(60, 24, draw, 0, y, z, e); m.material.fog = false; m.castShadow = false; return m; };
function tree(x, z, s = 1, c = '#24503c') {
  cyl(0.18 * s, 0.26 * s, 2.8 * s, mat('#3a2c26'), x, 1.4 * s, z);
  for (let i = 0; i < 12; i++) ball((0.5 + rnd() * 0.4) * s, mat(c), x + (rnd() - 0.5) * 2 * s, (2.9 + rnd() * 1.5) * s, z + (rnd() - 0.5) * s);
}
function lampPost(x, z, i = 12) { cyl(0.06, 0.09, 3.6, metal('#222a36', 0.5), x, 1.8, z); ball(0.2, glow('#ffd9a0', 2.2), x, 3.7, z); return point('#ffbf72', i, x, 3.6, z + 0.2, 9); }
function motorbike(x, z, color = '#b03030') {
  for (const dx of [-0.62, 0.62]) { add(new THREE.TorusGeometry(0.3, 0.09, 10, 30), mat('#14161c'), x + dx, 0.39, z); cyl(0.12, 0.12, 0.1, metal('#9aa4ae'), x + dx, 0.39, z).rotation.x = Math.PI / 2; }
  box(1.1, 0.35, 0.34, mat(color, { roughness: 0.3, metalness: 0.4 }), x - 0.05, 0.62, z, S, 0.14); box(0.7, 0.13, 0.3, mat('#17181e'), x - 0.28, 0.85, z, S, 0.06);
  cyl(0.04, 0.04, 0.85, metal('#aab'), x + 0.55, 0.75, z).rotation.z = 0.35; box(0.1, 0.08, 0.62, mat('#222'), x + 0.4, 1.17, z); ball(0.12, glow('#fff3c8', 1.6), x + 0.62, 0.98, z);
}
function locker(x, z, c) { box(0.62, 2.3, 0.45, mat(c, { metalness: 0.4, roughness: 0.45 }), x, 1.15, z); for (let k = 0; k < 3; k++) box(0.3, 0.025, 0.02, mat('#222'), x, 2.0 - k * 0.08, z + 0.24); ball(0.03, metal('#ccc'), x + 0.2, 1.2, z + 0.25); }
function bench(x, z, c = '#7a5436') { box(2.0, 0.1, 0.55, mat(c), x, 0.62, z); box(2.0, 0.5, 0.08, mat(c), x, 1.05, z - 0.26); for (const dx of [-0.9, 0.9]) box(0.08, 0.6, 0.45, metal('#333', 0.6), x + dx, 0.3, z); }
function plant(x, z) { cyl(0.26, 0.2, 0.45, mat('#a8633c'), x, 0.23, z); for (let i = 0; i < 9; i++) ball(0.18 + rnd() * 0.1, mat(i % 2 ? '#2f6a45' : '#3d7d4f'), x + (rnd() - 0.5) * 0.5, 0.65 + rnd() * 0.6, z + (rnd() - 0.5) * 0.3); }
function bookshelf(x, z, w = 2.2, h = 3.9, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; S.add(g);
  const spines = ['#7c3030', '#2f5470', '#3f6a48', '#b08438', '#5a416c', '#8a7a60'];
  box(w, h, 0.45, mat('#3b281c'), 0, h / 2, -0.1, g);
  for (let r = 0; r * 0.74 + 0.9 < h; r++) {
    box(w - 0.1, 0.07, 0.55, mat('#573a27'), 0, 0.3 + r * 0.74, 0, g);
    let p = -w / 2 + 0.1;
    while (p < w / 2 - 0.2) { const bw = 0.08 + rnd() * 0.1, bh = 0.38 + rnd() * 0.24; box(bw, bh, 0.3, mat(spines[Math.floor(rnd() * 6)]), p + bw / 2, 0.34 + r * 0.74 + bh / 2, 0.12, g, 0.008); p += bw + 0.014; }
  }
}
const still = (d) => ({ update: (t) => d(t) });

// ------------------------------------------------ university gate, evening / day
function gate() {
  air('#1a1c3c', '#2c2a4e', 18, 48);
  ground('#2e3240');
  const dusk = backdrop(gradient('#2b2f66', '#f09a6a'));
  const noon = backdrop(gradient('#3f8fd0', '#cfe6f0'), 9, -13.9, 0.55);
  for (const x of [-4.2, 4.2]) { box(1.1, 4.4, 1.1, mat('#b0a48e'), x, 2.2, -4); box(1.4, 0.3, 1.4, mat('#7a705f'), x, 4.55, -4); ball(0.26, glow('#ffd9a0', 1.8), x, 5, -4); }
  box(9.6, 0.9, 0.5, mat('#8a7d66'), 0, 4.0, -4);
  textPlane(6.4, 0.7, label('#2b2420', '#f1e2b0', ['มหาวิทยาลัยสุขใจ'], 100), 0, 4.0, -3.72, 0.5);
  for (let i = -8; i <= 8; i++) if (Math.abs(i) > 5) box(0.1, 2.4, 0.1, metal('#2a3040', 0.5), i * 0.95, 1.2, -4);
  const { panes } = building(S, { z: -12, scale: 0.72 });
  const school = (day) => lightPanes(panes, (f, i) => !day && (i * 5 + f * 3) % 7 < 3, 0.8);
  for (const x of [-8, -10.5]) tree(x, -6);
  tree(11.8, -7.5, 1.15);
  const lamps = [lampPost(-2.8, -2.4), lampPost(6, -1.5)];
  const h = hemi('#a9a0e0', '#2c2430', 0.8), sun = new THREE.DirectionalLight('#ffd2a0', 1); sun.position.set(-6, 6, 8); S.add(sun);
  const d = dust('#ffe0c0', 120, 14, 5, 0.018);
  return { update(t, fx = {}) { school(!!fx.day); dusk.visible = !fx.day; noon.visible = !!fx.day; h.intensity = fx.day ? 1.6 : 0.8; sun.intensity = fx.day ? 2.2 : 1; lamps.forEach((l) => { l.intensity = fx.day ? 0 : 12; }); d(t); } };
}

// ------------------------------------------------ night road home
function road() {
  air('#070c22', '#111a3a', 16, 46);
  ground('#23262e', 0.7);
  backdrop(nightSky(true));
  box(40, 0.02, 3.4, mat('#1a1c22', { roughness: 0.55 }), 0, 0.02, 0.2);
  for (let x = -18; x < 18; x += 2.4) box(1.1, 0.01, 0.12, mat('#d8cfa0'), x, 0.04, 0.9);
  box(40, 0.18, 0.5, mat('#8a8f98'), 0, 0.09, -1.8);
  for (let i = 0; i < 9; i++) { const x = -16 + i * 4; box(3, 2.4 + rnd() * 2.2, 1, mat('#262c46'), x, 1.6, -8.5); for (let k = 0; k < 5; k++) if (rnd() > 0.45) flat(0.4, 0.35, '#ffd47a', x - 0.9 + (k % 3) * 0.9, 0.9 + Math.floor(k / 3) * 0.9, -7.98, 0.75); }
  for (const x of [-9, -3.2, 3.2, 9]) lampPost(x, -2.0, 16);
  tree(-6.5, -4.2, 1.1); tree(6.5, -4.4);
  hemi('#7f95d8', '#1e1a2a', 0.55);
  spot('#a9c0ff', 80, [-8, 10, 8], [0, 0, -2], 0.9);
  return still(dust('#ffd9a0', 160, 16, 5, 0.018));
}

// ------------------------------------------------ mookata place (warm)
function mookata() {
  air('#160d14', '#2a1620', 10, 28);
  floor('#6a4436', '#74503f', 0.7, 0.9);
  walls('#7a3b34', '#683229', -4.2, 7);
  textPlane(3.4, 0.9, label('#2a1208', '#ffb347', ['หมูกระทะ บุฟเฟต์'], 88), 0, 3.35, -4.08, 1.0);
  textPlane(1.1, 1.3, label('#f4ecd8', '#8a1f1f', ['ราคา', '199.-', 'ไม่รวมน้ำ'], 44), -3.6, 2.4, -4.08, 0.3);
  for (let i = -6; i <= 6; i++) { ball(0.07, glow(['#ffd27a', '#ff8a6a', '#8ad8ff'][(i + 9) % 3], 2.2), i * 0.9, 4.1 - Math.abs(Math.sin(i)) * 0.25, -3.9); }
  const table = (x, z) => {
    box(2.2, 0.1, 1.1, mat('#b9bec4', { metalness: 0.6, roughness: 0.35 }), x, 1.02, z); cyl(0.09, 0.2, 1.0, metal('#555', 0.5), x, 0.5, z);
    cyl(0.44, 0.36, 0.14, metal('#4a4446', 0.55), x, 1.14, z); add(new THREE.TorusGeometry(0.37, 0.045, 10, 40), mat('#c9a050', { roughness: 0.6 }), x, 1.22, z).rotation.x = Math.PI / 2;
    ball(0.27, mat('#2e2a2c', { roughness: 0.65 }), x, 1.2, z, S, [1, 0.62, 1]);
    for (let i = 0; i < 11; i++) { const a = i * 0.571, r = i % 2 ? 0.19 : 0.12, m = box(0.12, 0.018, 0.075, mat(['#8e3a34', '#a8564a', '#7a4a30'][i % 3], { roughness: 0.6 }), x + Math.cos(a) * r, 1.2 + 0.17 * Math.sqrt(1 - (r / 0.27) ** 2) , z + Math.sin(a) * r); m.rotation.set(Math.sin(a) * 0.6, -a, -Math.cos(a) * 0.6); }
    for (let i = 0; i < 14; i++) { const a = i * 0.449; ball(0.045, mat(['#4f9a48', '#e8e0c8', '#d8742f'][i % 3]), x + Math.cos(a) * 0.36, 1.23, z + Math.sin(a) * 0.36, S, [1.1, 0.5, 0.8]); }
    for (const dx of [-0.75, 0.8]) cyl(0.09, 0.07, 0.24, mat('#d8e8f0', { transparent: true, opacity: 0.8 }), x + dx, 1.2, z + 0.2);
    for (const dx of [-0.65, 0.65]) cyl(0.18, 0.16, 0.05, mat('#f2efe6'), x + dx, 1.1, z - 0.2);
  };
  table(0, 0.35); table(-3.8, -2); table(3.8, -2);
  chair(-0.55, -0.45, '#c9453a'); chair(0.55, -0.45, '#c9453a');
  hemi('#ffd0a0', '#3a2020', 0.75);
  spot('#ffb868', 22, [0, 4.4, 2], [0, 1, 0], 0.9);
  point('#ff7040', 1.8, 0, 1.6, 0.5, 4); point('#ffd090', 8, -3.8, 2.8, -1.4, 8);
  return still(dust('#ffffff', 90, 3, 3, 0.03));
}

// ------------------------------------------------ canteen (day)
function canteen() {
  air('#cfe3ea', '#dcebee', 16, 40);
  floor('#c9c2b4', '#d6d0c2', 0.5);
  walls('#efe6cf', '#ded3ba', -5, 8, '#c0584a');
  const stalls = [['ข้าวราดแกง', '#d8642f'], ['ก๋วยเตี๋ยว', '#2f7a55'], ['น้ำปั่น', '#3a6fb0']];
  stalls.forEach(([n, c], i) => { const x = -4.4 + i * 4.4; box(3.4, 1.15, 0.8, mat('#e8e2d2'), x, 0.58, -4.4); box(3.6, 0.2, 1.1, mat(c), x, 3.2, -4.4); textPlane(2.4, 0.55, label(c, '#fff', [n], 70), x, 2.8, -3.82, 0.4); for (let k = 0; k < 4; k++) cyl(0.22, 0.18, 0.2, metal('#c9ced4'), x - 1.1 + k * 0.72, 1.28, -4.2); });
  for (const x of [-4.6, 4.6]) for (const z of [-2.2, 0.2]) { desk(x, z, 2.0, '#d9d4c4'); chair(x - 0.5, z - 0.55, '#3a6fb0'); chair(x + 0.5, z - 0.55, '#d8642f'); }
  desk(0, 0.55, 2.4, '#e4dfd0'); chair(-0.6, -0.1, '#3a6fb0'); chair(0.6, -0.1, '#d8642f');
  cyl(0.09, 0.07, 0.24, mat('#d8742f'), -0.2, 1.18, 0.6); cyl(0.18, 0.15, 0.1, mat('#f4f2ea'), 0.4, 1.11, 0.6);
  extra(STUDENTS[1], -4.4, -3.0, { mode: 'back' }); extra(STUDENTS[0], 4.2, -3.0, { mode: 'back' });
  hemi('#fff6e0', '#9a8466', 1.0);
  spot('#ffe2ae', 60, [-7, 5.5, 3], [0, 0, -1.5]);
  return still(dust('#fff3cf', 100));
}

// ------------------------------------------------ dorm corridor with the landlord's note
function dormhall() {
  air('#14101c', '#221a2c', 9, 24);
  floor('#7a6a62', '#85736a', 0.4);
  walls('#c8b89c', '#b0a084', -2.8, 7, '#8a6a52');
  for (const [x, n] of [[-4.6, '301'], [-1.2, '302'], [2.2, '303'], [5.6, '304']]) door(x, -2.7, '#7a5a40', n);
  textPlane(0.75, 0.6, label('#fff7d8', '#b3261e', ['ค้างค่าหอ', '1 เดือน', 'ด่วน!'], 28), -1.2, 2.15, -2.52, 0.35).rotation.z = 0.06;
  for (const x of [-3, 1, 4.2]) { cyl(0.17, 0.15, 0.26, mat('#2a2a30'), x, 0.13, -2.4); }
  for (let i = 0; i < 4; i++) box(0.3, 0.09, 0.55, mat(['#3a6fb0', '#d8453a', '#222', '#2f9d5c'][i]), -2.4 + i * 0.4, 0.05, -2.2);
  box(1.2, 0.06, 0.12, glow('#fff0d0', 1.8), 0.5, 3.95, -1.6);
  point('#ffdcae', 14, 0.5, 3.6, -1.2, 9, true); point('#8da0e0', 6, -6, 2.5, 0.5, 8);
  hemi('#c0b0d8', '#2c2030', 0.45);
  return still(dust('#ffe0c0', 90, 10, 3.6, 0.013));
}

// ------------------------------------------------ the friend's bedroom: dark, phone light
function boyroom() {
  air('#080812', '#10101e', 8, 20);
  floor('#4a3c40', '#534347', 0.7, 0.8);
  walls('#3c4260', '#333852', -3.2, 4.4);
  windowFrame(2.1, 2.6, -3.07, 1.4, 1.3, nightSky(false), 0.6);
  box(3.2, 0.45, 1.5, mat('#4a3226'), -0.35, 0.28, -0.75); box(3.1, 0.3, 1.45, mat('#c8c4d4'), -0.35, 0.62, -0.75, S, 0.14);
  box(2.14, 0.16, 1.52, mat('#8a5ab0', { roughness: 0.95 }), -0.85, 0.8, -0.75, S, 0.07); for (let i = 0; i < 4; i++) box(0.07, 0.17, 1.53, mat('#a87ac8', { roughness: 0.95 }), -1.65 + i * 0.5, 0.81, -0.75); box(0.8, 0.28, 1.1, mat('#e8e4ee'), 1.05, 0.9, -0.75, S, 0.14);
  textPlane(0.9, 1.2, label('#16324a', '#ffd98a', ['ทีม', 'หมูกระทะ', 'สามัคคี'], 40), -2.3, 2.5, -3.08, 0.2);
  box(1.45, 0.06, 0.07, mat('#5a3a24'), 1.1, 2.3, -3.06); for (let i = 0; i < 6; i++) { const x = 0.55 + i * 0.22, y = 1.85 - (i % 2) * 0.14; for (const dx of [-0.05, 0.05]) chainRun([[x + dx, 2.28, -3.05], [x, y + 0.09, -3.04]], 0.014, S); box(0.12, 0.17, 0.045, metal('#c9a54e'), x, y, -3.04, S, 0.04); box(0.07, 0.11, 0.02, mat('#5a3a20'), x, y, -3.012); }
  for (let i = 0; i < 7; i++) ball(0.09, mat('#f0ead8'), 1.9 + (i % 3) * 0.13, 0.12 + Math.floor(i / 3) * 0.13, -0.2);
  hemi('#5a64a8', '#120e1c', 0.55);
  point('#9fc8ff', 7, 0.3, 1.9, 0.9, 4.5); point('#6f8dff', 9, 2.0, 2.6, -2.2, 6);
  return still(dust('#b9ccff', 80, 7, 3.4, 0.012));
}

// ------------------------------------------------ mum's bedroom: warm, sleepy
function momroom() {
  air('#1a120e', '#2a1c14', 8, 20);
  floor('#7a5438', '#855c3e', 0.65, 0.8);
  walls('#b08a6a', '#98765a', -3.2, 4.4);
  windowFrame(-2.2, 2.6, -3.07, 1.3, 1.3, nightSky(true), 0.55);
  box(2.9, 0.4, 1.4, mat('#5a3a24'), -0.4, 0.3, -0.75); box(2.8, 0.3, 1.35, mat('#f0e4d0'), -0.4, 0.6, -0.75, S, 0.13); box(0.16, 1.6, 1.45, mat('#5a3a24'), -1.9, 0.9, -0.75);
  box(0.8, 0.95, 0.7, mat('#6a452c'), 1.75, 0.48, -0.9); cyl(0.04, 0.12, 0.45, metal('#b08d46'), 1.75, 1.18, -0.9); add(new THREE.CylinderGeometry(0.2, 0.36, 0.36, 24, 1, true), glow('#ffcf8a', 0.9), 1.75, 1.55, -0.9);
  textPlane(1.0, 0.75, (g, w, h) => { g.fillStyle = '#f4ecd8'; g.fillRect(0, 0, w, h); for (const [x, r, c] of [[0.35, 28, '#3a2a22'], [0.62, 22, '#231c22']]) { g.fillStyle = c; g.beginPath(); g.arc(w * x, h * 0.4, r, 0, 7); g.fill(); g.fillStyle = '#8a6fa8'; g.fillRect(w * x - r, h * 0.55, r * 2, h * 0.4); } }, 0.4, 2.5, -3.08, 0.25);
  hemi('#ffd8b0', '#2a1c18', 0.4);
  point('#ffb868', 11, 1.6, 1.9, -0.4, 7, true);
  return still(dust('#ffdcae', 70, 6, 3.2, 0.012));
}

// ------------------------------------------------ ground-floor lobby, seen from inside
function lobby(o) {
  air('#070d1c', '#101c33', 9, 26);
  floor('#6a6660', '#77726a', 0.22);
  walls('#9a9484', '#827c6e', -4.1, 7.5, '#5a4a3c');
  box(3.9, 3.5, 0.14, mat('#3d2c20'), 0, 1.75, -4.0);
  for (const dx of [-0.88, 0.88]) { textPlane(1.5, 3.0, (g, w, h) => { nightSky(false)(g, w, h); g.fillStyle = '#ffbf72'; g.beginPath(); g.arc(w * 0.5, h * 0.62, 9, 0, 7); g.fill(); g.fillStyle = '#10182c'; g.fillRect(0, h * 0.8, w, h * 0.2); }, dx, 1.65, -3.91, 0.75); box(0.07, 0.7, 0.08, metal('#c9a54e'), dx * 0.14, 1.5, -3.82); }
  const chain = new THREE.Group(); S.add(chain);
  chainRun([[-0.13, 1.72, -3.78], [-0.07, 1.4, -3.72], [0, 1.3, -3.71], [0.07, 1.4, -3.72], [0.13, 1.72, -3.78]], 0.045, chain);
  chainRun([[-0.13, 1.4, -3.8], [0, 1.47, -3.7], [0.13, 1.4, -3.8]], 0.045, chain);
  box(0.2, 0.2, 0.09, metal('#d8b45a'), 0, 1.15, -3.71, chain); add(new THREE.TorusGeometry(0.065, 0.018, 8, 20, Math.PI), metal('#c9ced4'), 0, 1.25, -3.71, chain);
  const clocks = {};
  for (const time of ['23:30', '23:59', '22:30', '22:00']) clocks[time] = textPlane(1.25, 0.46, label('#0c0c10', '#ff5040', [time], 90), 0, 3.85, -3.9, 1.2);
  for (const x of [-4.6, -3.9]) locker(x, -3.8, '#4a6258');
  textPlane(1.7, 1.2, label('#d9c9a0', '#3a2a1a', ['อาคารเรียนรวม ๑', 'ชั้น 1', 'ปิด 22.00 น.'], 36), 3.8, 2.3, -3.98, 0.15);
  bench(3.8, -3.2); plant(-2.6, -3.5); plant(2.5, -3.5);
  for (const x of [-5.5, 5.5]) cyl(0.28, 0.28, 5, mat('#a8a292'), x, 2.5, -2.2);
  hemi('#7d98d0', '#1c1a28', 0.45);
  point('#cfeaff', 9, -3, 3.8, -0.5, 9, true); point('#ffbf72', 6, 0, 2.6, -3.0, 5); point('#4f6fd0', 5, 4.5, 2.4, 1, 8);
  const d = dust('#d9f1ff', 150);
  return { update(t, fx = {}) { for (const [k, m] of Object.entries(clocks)) m.visible = k === (fx.time || o.time || '23:30'); chain.visible = fx.chain !== false; d(t); } };
}

// ------------------------------------------------ two more floors that do not look like floor 5
function hallLockers() {
  air('#060a18', '#0e1630', 8, 24);
  floor('#3e4660', '#485270', 0.25);
  walls('#6c7698', '#596284', -3.1, 8, '#363e60');
  for (let x = -6.6; x <= -2.2; x += 0.66) locker(x, -2.8, '#8a4a52');
  for (let x = 2.2; x <= 4.9; x += 0.66) locker(x, -2.8, '#4a6a8a');
  door(0, -3.0, '#45354a'); textPlane(0.9, 0.32, label('#e8e2cc', '#222', ['ชั้น 4'], 56), 0, 3.45, -2.9, 0.4);
  door(6.4, -3.0, '#45354a');
  for (const x of [-4, 1.5]) { box(0.14, 0.14, 2.2, glow('#bcd4ff', 1.4), x, 4.0, -1.8); point('#9fc0ff', 9, x, 3.5, -1.5, 8, x < 0); }
  box(0.5, 0.5, 0.05, mat('#e8e6de'), 1.35, 2.56, -2.97);
  hemi('#8a98e0', '#1c1a30', 0.4); point('#c070ff', 3, 7, 2.2, 0.5, 8);
  return still(dust('#c9d4ff', 180));
}
function hallWindows() {
  air('#0b0a14', '#18142a', 9, 26);
  floor('#6a4a38', '#745440', 0.35, 0.7);
  walls('#b49a72', '#988260', -3.1, 8, '#6a4a34');
  for (const x of [-5, -2.2, 0.6, 3.4]) windowFrame(x, 2.55, -2.97, 2.0, 1.9, (g, w, h) => { nightSky(x === 0.6)(g, w, h); g.fillStyle = '#0e1a22'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(rnd() * w, h - rnd() * 40, 40 + rnd() * 50, 0, 7); g.fill(); } }, 0.8);
  bench(-3.6, -2.5); bench(2.0, -2.5); plant(5.2, -2.5); plant(-6.4, -2.5);
  for (const x of [-3.6, 2]) { cyl(0.02, 0.02, 0.5, mat('#333'), x, 4.2, -1.4); add(new THREE.CylinderGeometry(0.1, 0.34, 0.26, 24, 1, true), mat('#2c3a46', { side: THREE.DoubleSide }), x, 3.9, -1.4); ball(0.1, glow('#ffd9a0', 2.4), x, 3.82, -1.4); point('#ffc47a', 8, x, 3.6, -1.3, 7, x < 0); }
  hemi('#8a90d0', '#2a1c18', 0.35); spot('#8fb0ff', 35, [6, 4, 2], [0, 0, -2], 0.8);
  return still(dust('#ffd79a', 170));
}

// ------------------------------------------------ washroom: sinks and long mirror
function sinks() {
  air('#0b100c', '#18201a', 8, 20);
  floor('#8e9488', '#a2a79a', 0.2, 0.55);
  walls('#a8b4a4', '#8e9a8a', -3.0, 5);
  for (let x = -4.8; x < 5; x += 0.4) box(0.012, 6, 0.01, mat('#7f8f7c'), x, 3, -2.89);
  box(7.6, 2.0, 0.08, mat('#46625b'), 0, 2.4, -2.88);
  textPlane(7.4, 1.82, (g, w, h) => { gradient('#5a7a78', '#233a3c')(g, w, h); g.strokeStyle = 'rgba(220,240,235,.25)'; g.lineWidth = 26; for (const x of [0.12, 0.2, 0.7]) { g.beginPath(); g.moveTo(w * x, h); g.lineTo(w * x + 140, 0); g.stroke(); } }, 0, 2.4, -2.82, 0.35);
  box(7.6, 0.18, 0.7, mat('#c9cfc4', { roughness: 0.25 }), 0, 1.05, -2.6);
  for (const x of [-2.5, 0, 2.5]) { ball(0.42, mat('#e8ece6', { roughness: 0.2 }), x, 1.08, -2.5, S, [1, 0.35, 0.75]); cyl(0.04, 0.04, 0.32, metal('#c9ced4'), x, 1.3, -2.75); box(0.05, 0.05, 0.22, metal('#c9ced4'), x, 1.45, -2.65); }
  box(0.4, 0.55, 0.18, mat('#e8e6de'), 4.2, 1.9, -2.8); textPlane(0.5, 0.2, label('#fff', '#1d5a4a', ['ชั้น 4'], 36), -4.3, 2.9, -2.86, 0.3);
  box(2.4, 0.08, 0.18, glow('#e6ffe8', 1.5), 0, 3.65, -2.7);
  point('#d8ffe0', 8, 0, 3.4, -1.9, 7, true); point('#ffd978', 4, -4, 2, 0.5, 6);
  hemi('#9ab0a0', '#181a10', 0.35);
  return still(dust('#dfffe8', 90, 8));
}

// ------------------------------------------------ library: aisle between tall shelves
function aisle() {
  air('#06050c', '#140f1c', 6, 20);
  floor('#4a3326', '#553b2c', 0.5, 0.9);
  for (let z = -7; z <= 0.5; z += 2.3) { bookshelf(-2.5, z, 2.2, 4.2, Math.PI / 2); bookshelf(2.5, z, 2.2, 4.2, -Math.PI / 2); }
  windowFrame(0, 2.5, -8.4, 1.3, 2.3, nightSky(true), 0.9);
  box(6, 5.5, 0.2, mat('#241c24'), 0, 2.75, -8.55);
  cyl(0.02, 0.02, 0.8, mat('#222'), 0, 4.3, -2); ball(0.12, glow('#ffe1a0', 2.6), 0, 3.85, -2);
  point('#ffbd66', 12, 0, 3.6, -2, 8, true); point('#6f8dff', 10, 0, 2.6, -7, 7);
  hemi('#5a64a8', '#150f18', 0.3);
  return still(dust('#ffd79a', 200, 4, 4, 0.012));
}

// ------------------------------------------------ library doorway seen from the corridor
function libdoor() {
  air('#070d1c', '#101826', 9, 24);
  floor('#4e5e68', '#5a6c76', 0.28);
  for (const x of [-4.4, 4.4]) box(6.4, 6, 0.25, mat('#8c9c8e'), x, 3, -2.9);
  box(2.5, 2.8, 0.25, mat('#8c9c8e'), 0, 4.6, -2.9);
  box(2.4, 3.2, 0.1, mat('#1c1218'), 0, 1.6, -4.6);
  bookshelf(-0.9, -4.3, 1.1, 3.0); bookshelf(0.95, -4.3, 1.0, 3.0);
  box(0.9, 0.07, 0.5, mat('#7a4f30'), 0.1, 1.0, -3.6); ball(0.1, glow('#ffe1a0', 3), 0.35, 1.45, -3.65); box(0.36, 0.04, 0.26, mat('#efe5cb'), -0.05, 1.06, -3.55);
  point('#ffbd66', 10, 0.2, 1.9, -3.4, 7);
  for (const x of [-1.3, 1.3]) box(0.14, 3.35, 0.35, mat('#4a3326'), x, 1.65, -2.8);
  box(2.75, 0.18, 0.35, mat('#4a3326'), 0, 3.28, -2.8);
  const leaf = box(1.15, 3.1, 0.09, mat('#6d4a32'), -1.75, 1.57, -2.35); leaf.rotation.y = -1.0;
  textPlane(1.5, 0.45, label('#2b2420', '#e7d9ae', ['ห้องสมุด ชั้น 3'], 56), 0, 3.65, -2.74, 0.45);
  textPlane(0.8, 0.5, label('#f2ead2', '#5a2020', ['งดใช้เสียง'], 28), 2.5, 2.2, -2.76);
  bench(3.9, -2.5, '#5c3a24');
  hemi('#7d98d0', '#1c1a28', 0.3); point('#cfeaff', 6, -3.5, 3.6, -1, 8, true);
  return still(dust('#ffd79a', 160));
}

// ------------------------------------------------ stair landing on the top floor, looking at the head of the stairs
function landing() {
  air('#050a16', '#0c1428', 9, 24);
  floor('#46535c', '#4f5d66', 0.35);
  walls('#6e7e92', '#5c6a7c', -4.2, 6, '#3c4a66');
  windowFrame(0, 2.9, -4.07, 2.6, 1.9, nightSky(true), 1.0);
  for (let x = -3.2; x <= -0.9; x += 0.45) cyl(0.03, 0.03, 1.15, metal('#2c3844', 0.5), x, 0.58, -2.4);
  for (let x = 0.9; x <= 3.2; x += 0.45) cyl(0.03, 0.03, 1.15, metal('#2c3844', 0.5), x, 0.58, -2.4);
  for (const x of [-2.05, 2.05]) box(2.5, 0.1, 0.1, mat('#8a5a34'), x, 1.18, -2.4);
  for (let i = 0; i < 5; i++) box(1.5, 0.12, 0.34, mat('#6b7278'), 0, -0.01 - i * 0.02, -2.7 - i * 0.3);
  textPlane(0.8, 0.8, label('#17324d', '#ffd98a', ['5'], 140), -3.9, 2.7, -4.06, 0.55);
  textPlane(1.2, 0.5, label('#0d3a24', '#d8ffe8', ['ทางหนีไฟ ↓'], 40), 3.6, 2.7, -4.06, 0.8);
  spot('#a9c0ff', 80, [0, 4.6, -3.6], [0, 0, 0], 0.9); point('#9affc0', 3, 3.5, 2.5, -3, 6);
  hemi('#7d98d0', '#1c1a28', 0.45);
  return still(dust('#c9dcff', 180));
}

// ------------------------------------------------ behind the building: grass and the toilet window
function behind() {
  air('#060c22', '#101c38', 16, 44);
  ground('#1c3026');
  backdrop(nightSky(true));
  // the back of the same building, sized so that the fourth-floor toilet window sits at y 5.8
  const { panes } = building(S, { x: -2.87, z: -5.1, scale: 0.744, back: true });
  lightPanes(panes, (f, i) => (f * 3 + i * 5) % 11 === 2, 0.55);
  box(1.4, 1.2, 0.1, mat('#37323a'), -1.6, 5.8, -4.66); flat(1.2, 1.0, '#ffe39a', -1.6, 5.8, -4.58, 1.1); box(0.65, 1.0, 0.06, mat('#74998e'), -2.5, 5.8, -4.4).rotation.y = -0.9;
  for (let y = 0.3; y < 5.2; y += 0.36) box(0.75, 0.045, 0.05, metal('#8a3a30', 0.5), 0.1, y, -4.62);
  for (const x of [-0.3, 0.5]) box(0.05, 5.3, 0.06, metal('#8a3a30', 0.5), x, 2.65, -4.62);
  for (let i = 0; i < 90; i++) { const b = box(0.03, 0.18 + rnd() * 0.2, 0.03, mat(i % 2 ? '#2f5a3c' : '#3a6a46'), -7 + rnd() * 14, 0.1, -3.5 + rnd() * 5); b.rotation.z = (rnd() - 0.5) * 0.5; }
  tree(4.6, -5, 1.2); tree(7.4, -3.5); lampPost(3.0, -3.6, 10);
  point('#ffd88a', 9, -1.6, 5.4, -3.8, 8);
  hemi('#7f95d8', '#14201a', 0.55); spot('#a9c0ff', 90, [7, 12, 8], [0, 2, -4], 0.9);
  return still(dust('#bcd0ff', 180, 14, 6, 0.02));
}

// ------------------------------------------------ teachers' office at night
function office() {
  air('#070c14', '#101a24', 8, 22);
  floor('#6a5a4a', '#736354', 0.45);
  walls('#7a8480', '#667070', -3.8, 6.5, '#54483a');
  windowFrame(0, 2.8, -3.67, 3.0, 1.5, nightSky(false), 0.55);
  for (const x of [-3.6, 3.6]) { desk(x, -1.6, 2.0, '#8a6a48'); chair(x - 0.5, -2.15); box(0.75, 0.55, 0.08, mat('#222a33'), x + 0.3, 1.42, -1.83); for (let k = 0; k < 5; k++) box(0.45, 0.07, 0.32, mat(['#d9d4c4', '#c9a15a', '#7a93ad'][k % 3]), x - 0.6 + (rnd() - 0.5) * 0.08, 1.1 + k * 0.075, -1.55); }
  for (const x of [-5.4, 5.4]) { box(1.1, 2.6, 0.55, metal('#8a949c', 0.5), x, 1.3, -3.4); for (let k = 0; k < 4; k++) box(0.4, 0.05, 0.04, mat('#333'), x, 0.5 + k * 0.6, -3.1); }
  textPlane(1.3, 0.36, label('#17324d', '#fff', ['ห้องพักอาจารย์ ชั้น 2'], 34), -2.7, 3.4, -3.68, 0.3);
  box(0.9, 0.9, 0.6, mat('#aeb4b8', { roughness: 0.45 }), 1.7, 0.45, -3.2); box(0.95, 0.12, 0.64, mat('#3c4650'), 1.7, 0.96, -3.2); box(0.86, 0.07, 0.56, mat('#d8dcde'), 1.7, 1.12, -3.25); for (let k = 0; k < 3; k++) box(0.72, 0.03, 0.02, mat('#6a747c'), 1.7, 0.2 + k * 0.2, -2.89); box(0.5, 0.03, 0.3, mat('#f0f0ea'), 1.7, 0.78, -2.8); const lamp = box(0.5, 0.04, 0.04, glow('#4dff8a', 4), 1.7, 1.04, -2.87);
  const green = point('#4dff90', 6, 1.7, 1.7, -2.6, 6);
  hemi('#6a88a0', '#121618', 0.4); spot('#8fb8d0', 35, [-5, 4.5, 1], [0, 0.5, -2], 0.9);
  const d = dust('#bfffe0', 120, 8);
  return { update(t) { const k = Math.abs(Math.sin(t * 4.8)); lamp.position.x = 1.7 + Math.sin(t * 4.8) * 0.12; green.intensity = 3 + 4 * k; d(t); } };
}

// ================================================ object close-ups
// One hero object on a surface. options.item picks it. Camera looks at about (0, 1, 0).
const canvasCard = (w, h, draw, y = 1.02, e = 0.22) => { const p = textPlane(w, h, draw, 0, y, 0, e); p.rotation.x = -Math.PI / 2; return p; };
const lines = (bg, fg, rows, size = 30, first = '700') => (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg; rows.forEach((r, i) => { g.font = `${i ? '400' : first} ${size}px P`; g.fillText(r, w / 2, h * (i + 0.8) / (rows.length + 0.6)); }); };
function phoneAt(draw, tilt = 0) {
  const g = new THREE.Group(); g.position.set(0, 1.06, 0); g.rotation.y = tilt; S.add(g);
  box(0.74, 0.07, 1.42, mat('#15161c', { roughness: 0.3, metalness: 0.5 }), 0, 0, 0, g, 0.09);
  const s = textPlane(0.66, 1.3, draw, 0, 0.042, 0, 0.8, g); s.rotation.x = -Math.PI / 2;
  point('#9fc8ff', 1.6, 0, 1.7, 0.2, 3);
}
const note = (w, h, x, z, c, ry = 0, y = 1.01) => { const m = box(w, 0.012, h, mat(c), x, y, z, S, 0.004); m.rotation.y = ry; return m; };
const ITEMS = {
  keys() {
    add(new THREE.TorusGeometry(0.26, 0.032, 10, 40), metal('#d8b45a'), -0.2, 1.04, 0).rotation.x = -Math.PI / 2;
    for (let i = 0; i < 4; i++) { const g = new THREE.Group(); g.position.set(-0.2, 1.04, 0); g.rotation.y = 0.5 + i * 0.4; S.add(g); box(0.62, 0.03, 0.09, metal('#c9ced4'), 0.52, 0, 0, g); for (let k = 0; k < 3; k++) box(0.06, 0.03, 0.07, metal('#c9ced4'), 0.62 + k * 0.09, 0, 0.07, g); cyl(0.12, 0.12, 0.04, metal('#c9ced4'), 0.24, 0, 0, g); }
    box(0.3, 0.05, 0.2, mat('#b03a30'), -0.62, 1.04, 0.1);
  },
  inhaler() { const a = cyl(0.14, 0.14, 0.62, mat('#2f9d5c', { roughness: 0.35 }), 0, 1.16, 0); a.rotation.set(0, 0.5, Math.PI / 2); const b = cyl(0.145, 0.145, 0.2, mat('#f2f2ee'), -0.35, 1.16, 0.19); b.rotation.set(0, 0.5, Math.PI / 2); textPlane(0.34, 0.14, label('#2f9d5c', '#fff', ['ยาดม'], 28), 0.07, 1.31, 0, 0.3).rotation.x = -Math.PI / 2; },
  rules() { canvasCard(1.0, 1.36, lines('#f1ead2', '#22306a', ['กฎปิดตึก', '1 ปิดไฟ ชั้น 5 ลงมา', '2 ถูกเรียก อย่าขานรับ', '3 ห้องน้ำ อย่าเคาะตอบ', '4 ห้อง 402 อย่านั่ง', '5 ลิฟต์เปิด อย่าเข้า', '6 ออกก่อนเที่ยงคืน', '7 สมุด อย่าอ่าน'], 20)); },
  rulesBack() { canvasCard(1.0, 1.36, (g, w, h) => { g.fillStyle = '#e9e0c4'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(40,50,110,.12)'; g.lineWidth = 3; for (let y = 40; y < h * 0.6; y += 28) { g.beginPath(); g.moveTo(30, y); g.lineTo(w - 30, y); g.stroke(); } g.fillStyle = '#8a1f1f'; g.font = '700 23px P'; g.textAlign = 'center'; g.fillText('ห้ามพาใครเข้าตึกด้วย', w / 2, h * 0.76); }); },
  money(o) { const n = o.count || 7; for (let i = 0; i < n; i++) { const a = (i - n / 2) * 0.16; const p = textPlane(1.05, 0.5, (g, w, h) => { g.fillStyle = '#a98ac8'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9b4de'; g.fillRect(10, 10, w - 20, h - 20); g.fillStyle = '#4a2c6a'; g.font = '700 52px P'; g.fillText('500', 22, 70); g.fillText('500', w - 108, h - 22); g.beginPath(); g.arc(w / 2, h / 2, 34, 0, 7); g.strokeStyle = '#4a2c6a'; g.lineWidth = 4; g.stroke(); }, Math.sin(a) * 0.5, 1.012 + i * 0.006, -Math.cos(a) * 0.15 + 0.15, 0.2); p.rotation.set(-Math.PI / 2, 0, -a); } },
  phoneCall() { phoneAt((g, w, h) => { gradient('#16324a', '#0a1420')(g, w, h); g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '700 44px P'; g.fillText('บอย', w / 2, h * 0.25); g.font = '400 20px P'; g.fillText('สายเรียกเข้า', w / 2, h * 0.32); g.fillStyle = '#d8642f'; g.beginPath(); g.arc(w / 2, h * 0.5, 38, 0, 7); g.fill(); for (const [x, c] of [[0.26, '#e04a3a'], [0.74, '#3ac060']]) { g.fillStyle = c; g.beginPath(); g.arc(w * x, h * 0.82, 24, 0, 7); g.fill(); } }, 0.12); },
  phonePhoto() { phoneAt((g, w, h) => { g.fillStyle = '#0a0d12'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8e2cc'; g.font = '600 18px P'; g.fillText('บอย', 14, 30); g.fillStyle = '#241c18'; g.fillRect(10, 60, w - 20, h * 0.5); g.fillStyle = '#e8dcc0'; g.fillRect(24, 90, w - 48, h * 0.36); g.fillStyle = '#1d2f6b'; g.font = '700 17px P'; g.textAlign = 'center'; g.fillText('คืนที่แปด', w / 2, 130); g.font = '400 14px P'; g.fillText('ต้นจะกลับมารับ', w / 2, 165); g.fillText('เพื่อนตัวจริง', w / 2, 190); }, -0.1); },
  phoneBoss() { phoneAt((g, w, h) => { g.fillStyle = '#dfe8dc'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f7a55'; g.fillRect(0, 0, w, 48); g.fillStyle = '#fff'; g.font = '700 20px P'; g.fillText('เจ๊หอ', 16, 32); const bub = (y, t) => { g.fillStyle = '#fff'; g.fillRect(12, y, w - 40, 44); g.fillStyle = '#222'; g.font = '400 15px P'; g.fillText(t, 20, y + 28); }; bub(80, 'ค่าหอเดือนนี้'); bub(134, 'จ่ายภายในศุกร์นะคะ'); bub(188, 'ไม่งั้นล็อกห้องค่ะ'); }, 0.15); },
  phoneBuddy() { phoneAt((g, w, h) => { g.fillStyle = '#dfe4ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8642f'; g.fillRect(0, 0, w, 48); g.fillStyle = '#fff'; g.font = '700 20px P'; g.fillText('บอย', 16, 32); g.fillStyle = '#fff'; g.fillRect(12, 90, w - 40, 76); g.fillStyle = '#222'; g.font = '400 16px P'; g.fillText('เดี๋ยวกูไปรอรับ', 20, 120); g.fillText('หน้าตึกนะมึง', 20, 148); }, -0.14); },
  phoneClock(o) { phoneAt((g, w, h) => { gradient('#1c2448', '#070a14')(g, w, h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '700 58px P'; g.fillText(o.time || '23:30', w / 2, h * 0.3); g.font = '400 18px P'; g.fillText(o.sub || '', w / 2, h * 0.38); }); },
  clockDial() { const f = new THREE.Group(); f.position.set(0, 1.05, 0); f.rotation.x = -0.15; S.add(f); cyl(0.8, 0.8, 0.12, mat('#2a3040'), 0, 0, 0, f); const face = add(new THREE.CircleGeometry(0.72, 48), mat('#f2ead2'), 0, 0.07, 0, f); face.rotation.x = -Math.PI / 2; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; box(0.03, 0.01, 0.1, mat('#222'), Math.sin(a) * 0.62, 0.08, -Math.cos(a) * 0.62, f).rotation.y = -a; } const hand = (a, l, w, c) => { const g = new THREE.Group(); g.rotation.y = -a; f.add(g); box(w, 0.02, l, mat(c), 0, 0.1, -l / 2, g); return g; }; hand(-0.26, 0.4, 0.06, '#222'); hand(-0.52, 0.6, 0.04, '#222'); const sec = hand(0, 0.62, 0.015, '#c0392b'); return (t) => { sec.rotation.y = -Math.floor(t) * 0.1047; }; },
  lock() {      // two door leaves, two bar handles, a chain wound round both and a padlock hanging from it
    for (const s of [-1, 1]) { box(1.7, 3.2, 0.12, mat('#55392a'), s * 0.86, 1.3, -0.62); box(1.1, 1.0, 0.04, mat('#10182c', { roughness: 0.15, metalness: 0.5 }), s * 0.95, 2.15, -0.54); box(1.2, 0.8, 0.04, mat('#4a2f22'), s * 0.92, 0.5, -0.54);
      box(0.09, 0.9, 0.09, metal('#c9a54e'), s * 0.22, 1.45, -0.38); for (const y of [1.07, 1.83]) box(0.09, 0.09, 0.2, metal('#c9a54e'), s * 0.22, y, -0.48); }
    box(0.03, 3.2, 0.04, mat('#1c120c'), 0, 1.3, -0.54);
    for (const [y, sag] of [[1.5, 0.13], [1.36, 0.2]]) chainRun([[-0.32, y + 0.05, -0.36], [-0.2, y, -0.27], [0, y - sag, -0.24], [0.2, y, -0.27], [0.32, y + 0.05, -0.36]], 0.05, S);
    box(0.28, 0.27, 0.12, metal('#d8b45a', 0.35), 0, 0.98, -0.24); add(new THREE.TorusGeometry(0.09, 0.025, 8, 24, Math.PI), metal('#c9ced4'), 0, 1.11, -0.24);
    ball(0.028, mat('#111'), 0, 1.0, -0.17); box(0.022, 0.07, 0.02, mat('#111'), 0, 0.955, -0.175);
  },
  switches() { box(2.6, 2.2, 0.12, mat('#8c9c8e'), 0, 1.4, -0.5); box(0.95, 1.1, 0.08, mat('#eceae2'), 0, 1.35, -0.4); const keys = [-0.24, 0.24].map((x) => { const k = box(0.3, 0.55, 0.08, mat('#d8d5cc'), x, 1.35, -0.33); k.rotation.x = 0.18; return k; }); const led = ball(0.03, glow('#ffb040', 2), 0, 0.92, -0.35); return (t, fx) => { keys.forEach((k) => { k.rotation.x = fx.off ? -0.18 : 0.18; }); led.visible = !!fx.off; }; },
  earphones() { for (const x of [-0.34, 0.34]) { ball(0.13, mat('#f2f2f4', { roughness: 0.25 }), x, 1.12, -0.25); cyl(0.04, 0.045, 0.34, mat('#f2f2f4'), x, 1.03, -0.1).rotation.x = Math.PI / 2; const pts = [new THREE.Vector3(x, 1.02, 0.05), new THREE.Vector3(x * 1.6, 1.02, 0.35), new THREE.Vector3(x * 0.3, 1.02, 0.45), new THREE.Vector3(0, 1.02, 0.75)]; add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.014, 6), mat('#e8e8ec'), 0, 0, 0); } box(0.4, 0.06, 0.7, mat('#15161c'), 0.7, 1.04, 0.35); },
  tissues() { box(0.85, 0.28, 0.5, mat('#3a7fc0', { roughness: 0.5 }), 0, 1.14, 0, S, 0.1); ball(0.22, mat('#f6f6f2'), 0, 1.34, 0, S, [1, 0.55, 0.6]); textPlane(0.6, 0.2, label('#3a7fc0', '#fff', ['ทิชชู่'], 36), 0, 1.15, 0.255, 0.3); box(0.8, 0.26, 0.48, mat('#e07a9a'), -0.9, 1.13, -0.35, S, 0.1).rotation.y = 0.3; },
  amulets() { for (let i = 0; i < 5; i++) { const x = -0.72 + i * 0.36, z = (i % 2) * 0.2 - 0.25; chainRun([[x, 1.02, z - 0.15], [x - 0.08, 1.02, z - 0.34], [x, 1.02, z - 0.46], [x + 0.08, 1.02, z - 0.34], [x + 0.01, 1.02, z - 0.15]], 0.017, S); box(0.24, 0.06, 0.3, metal('#c9a54e'), x, 1.03, z, S, 0.08); box(0.14, 0.02, 0.2, mat('#6a4a2a'), x, 1.07, z); } for (let i = 0; i < 6; i++) { const x = -0.45 + (i % 4) * 0.28, z = 0.35 + Math.floor(i / 4) * 0.22; ball(0.14, mat('#f0ead8'), x, 1.13, z, S, [1, 0.85, 1]); cyl(0.015, 0.04, 0.11, mat('#d8ceb0'), x, 1.27, z); } },
  plug() { box(2.4, 2.0, 0.12, mat('#566460'), 0, 1.3, -0.55); box(0.7, 0.7, 0.07, mat('#eceae2'), -0.3, 1.35, -0.47); for (const x of [-0.42, -0.18]) box(0.05, 0.13, 0.03, mat('#222'), x, 1.38, -0.42); const g = new THREE.Group(); S.add(g); box(0.34, 0.34, 0.28, mat('#222a30'), -0.3, 1.35, -0.25, g, 0.07); const pts = [new THREE.Vector3(-0.3, 1.35, -0.1), new THREE.Vector3(0, 1.1, 0.15), new THREE.Vector3(0.45, 0.75, 0.1), new THREE.Vector3(1.4, 0.6, 0)]; add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.04, 8), mat('#222a30'), 0, 0, 0, g); return (t, fx) => { const k = fx.pullAt === undefined ? 0 : clamp((t - fx.pullAt) / 0.5); g.position.set(k * 0.12, -k * 0.1, k * 0.45); }; },
  noodle() { cyl(0.5, 0.34, 0.5, mat('#d8453a', { roughness: 0.4 }), 0, 1.26, 0); add(new THREE.CircleGeometry(0.46, 40), mat('#e8c46a'), 0, 1.515, 0).rotation.x = -Math.PI / 2; for (let i = 0; i < 26; i++) add(new THREE.TorusGeometry(0.07 + rnd() * 0.08, 0.016, 6, 18), mat('#f2d98a'), (rnd() - 0.5) * 0.55, 1.52 + rnd() * 0.03, (rnd() - 0.5) * 0.55).rotation.x = Math.PI / 2 + (rnd() - 0.5) * 0.5; for (const dz of [0.1, 0.24]) { const s = cyl(0.016, 0.016, 1.3, mat('#c9a06a'), 0.15, 1.62, dz); s.rotation.z = Math.PI / 2 - 0.12; } box(0.5, 0.16, 0.45, mat('#e8c46a'), -0.95, 1.08, 0.1, S, 0.05).rotation.y = 0.4; },
  calendar(o) { canvasCard(1.5, 1.2, (g, w, h) => { g.fillStyle = '#f6f2e6'; g.fillRect(0, 0, w, h); g.fillStyle = '#b03a30'; g.fillRect(0, 0, w, 58); g.fillStyle = '#fff'; g.font = '700 32px P'; g.textAlign = 'center'; g.fillText('จ็อบปิดตึก', w / 2, 40); for (let i = 0; i < 7; i++) { const x = 20 + i * (w - 40) / 7, cw = (w - 40) / 7 - 8; g.strokeStyle = '#999'; g.lineWidth = 2; g.strokeRect(x, 110, cw, 120); g.fillStyle = '#333'; g.font = '600 28px P'; g.fillText(String(i + 1), x + cw / 2, 145); if (i < (o.done ?? 7)) { g.strokeStyle = '#c0392b'; g.lineWidth = 6; g.beginPath(); g.moveTo(x + 6, 160); g.lineTo(x + cw - 6, 220); g.moveTo(x + cw - 6, 160); g.lineTo(x + 6, 220); g.stroke(); } } g.fillStyle = '#2c4f8f'; g.font = '600 26px P'; g.fillText('คืนละ 500', w / 2, h - 30); }); },
  rollsheet() { box(1.3, 0.05, 1.5, mat('#6a4a2a'), 0, 0.99, 0); canvasCard(1.1, 1.36, (g, w, h) => { g.fillStyle = '#eef0e8'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a2a3a'; g.font = '700 24px P'; g.fillText('ใบเช็กชื่อ ห้อง 402', 24, 38); g.strokeStyle = '#99a'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { const y = 70 + i * 30; g.beginPath(); g.moveTo(20, y); g.lineTo(w - 20, y); g.stroke(); if (i < 8) { g.beginPath(); g.moveTo(32, y - 8); for (let x = 32; x < 130 + rnd() * 90; x += 10) g.lineTo(x, y - 8 - rnd() * 12); g.stroke(); } } g.fillStyle = '#b01818'; g.font = '700 28px P'; g.fillText('ต้น', 32, 70 + 8 * 30 - 6); }, 1.025); },
  notebook(o) { box(1.7, 0.1, 1.3, mat('#5b2222'), 0, 0.99, 0); for (const [dx, side] of [[-0.4, 0], [0.4, 1]]) { const p = textPlane(0.76, 1.14, (g, w, h) => { g.fillStyle = '#efe5cb'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b6bfca'; g.lineWidth = 2; for (let y = 40; y < h - 12; y += 28) { g.beginPath(); g.moveTo(12, y); g.lineTo(w - 12, y); g.stroke(); } g.fillStyle = '#1d2f6b'; g.textAlign = 'center'; if (side && o.words) o.words.forEach((s, i) => { g.font = '700 24px P'; g.fillText(s, w / 2, 90 + i * 56); }); else if (!side && !o.blank) { g.strokeStyle = '#26386f'; for (let y = 66; y < h - 40; y += 28) { g.beginPath(); g.moveTo(24, y); for (let x = 24; x < 60 + rnd() * (w - 90); x += 9) g.lineTo(x, y - rnd() * 10); g.stroke(); } } }, dx, 1.048, 0, 0.3); p.rotation.x = -Math.PI / 2; } point('#ffbd66', 2.5, 0.8, 1.7, -0.5, 4); },
  flashlight() { const a = cyl(0.14, 0.14, 1.0, mat('#2c3a46', { metalness: 0.5 }), -0.35, 1.15, 0.3); a.rotation.set(0, 0.5, Math.PI / 2); const b = cyl(0.22, 0.15, 0.28, metal('#c9ced4'), 0.22, 1.15, -0.01); b.rotation.set(0, 0.5, -Math.PI / 2); const lens = ball(0.14, glow('#fff3c8', 2.4), 0.36, 1.15, -0.09, S, [0.5, 1, 1]); const l = spot('#fff3c8', 30, [0.35, 1.5, -0.1], [2.2, 1, -1.2], 0.5); return (t) => { l.intensity = Math.sin(t * 13) > 0.96 ? 6 : 30; lens.visible = true; }; },
};
const SURFACE = { lock: null, switches: null, plug: null, money: '#6d5642', rules: '#8b6240', rulesBack: '#8b6240', notebook: '#5a3a24', phoneCall: '#2c3444', phonePhoto: '#2c3444', noodle: '#8a6a48', calendar: '#9a774a', amulets: '#6a2c34', flashlight: '#2a2c34' };

function insert(o) {
  air('#090a14', '#101222', 6, 18);
  const top = o.item in SURFACE ? SURFACE[o.item] : '#7a5a40';
  if (top) closeUpRoom(S, o, top);
  else { box(14, 6, 0.1, mat('#3c4a58'), 0, 2, -0.75); for (const x of [-1.9, 1.9]) box(0.12, 5, 0.1, mat('#2a3440'), x, 2, -0.68); }
  hemi('#a8b4e8', '#241a24', 0.65);
  spot(o.light || '#ffd9a0', 22, [-1.6, 4.2, 1.8], [0, 1, 0], 0.7);
  point('#6f8dff', 4, 2.4, 2.2, -1.4, 6);
  const tick = ITEMS[o.item](o);
  const d = dust('#ffe0c0', 50, 4, 3, 0.01);
  return { update(t, fx = {}) { if (tick) tick(t, fx); d(t); } };
}

const KINDS = { gate, road, mookata, canteen, dormhall, boyroom, momroom, lobby, hallLockers, hallWindows, sinks, aisle, libdoor, landing, behind, office, insert };
export function build(scene, opts) {
  S = use(scene);
  const world = KINDS[opts.kind](opts);
  dress(opts.kind, scene, opts);
  return world;
}
