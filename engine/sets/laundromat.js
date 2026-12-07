// Set: Thai 24h laundromat at night. Usable spots (x, z): bench seat (-2.95, 0.14), floor (-1.5..2.6, -1.8..1.5), washer 4 front (0.6, -1.6).
import * as THREE from 'three';
import { setRoot, reseed, rnd, mat, glow, add, box, cyl, ball, textPlane, label } from '../kit.js';

export function build(scene, opts = {}) {
setRoot(scene); reseed(7);
scene.background = new THREE.Color('#0a1226');
scene.fog = new THREE.Fog('#16233f', 12, 30);
// ---------- room ----------
function room() {
  // tiled floor
  for (let i = -9; i <= 9; i++) for (let j = -5; j <= 5; j++) {
    const c = (i + j) & 1 ? '#7f93a0' : '#a9b8bd';
    box(0.89, 0.1, 0.89, mat(c, { roughness: 0.38 }), i * 0.9, -0.05, j * 0.9, scene, 0.005);
  }
  box(17, 5.4, 0.2, mat('#7fa8a4'), 0, 2.7, -4.1);
  box(17, 1.5, 0.05, mat('#3f6a72'), 0, 0.75, -3.98);
  box(17, 0.09, 0.08, mat('#e6d9b8'), 0, 1.52, -3.96);
  for (let x = -8.4; x <= 8.4; x += 0.6) box(0.012, 1.44, 0.01, mat('#33565e'), x, 0.74, -3.945);
  box(0.2, 5.4, 9, mat('#6f9894'), -7.2, 2.7, 0);
  // ceiling beam and fluorescent tubes
  box(17, 0.35, 0.3, mat('#2c3f52'), 0, 4.55, -3.8);
  for (const x of [-4.2, 0, 4.2]) {
    box(1.9, 0.09, 0.22, mat('#d8dee0'), x, 4.12, -2.3);
    box(1.75, 0.07, 0.1, glow('#e8fbff', x === 0 ? 1.9 : 1.4), x, 4.05, -2.3);
    box(0.02, 0.5, 0.02, mat('#333'), x - 0.8, 4.4, -2.3); box(0.02, 0.5, 0.02, mat('#333'), x + 0.8, 4.4, -2.3);
  }
}

const drums = [];
function washer(x, n, haunted) {
  const g = new THREE.Group(); g.position.set(x, 0, -3.25); scene.add(g);
  box(1.14, 1.42, 1.0, mat('#e4e8e6', { roughness: 0.4 }), 0, 0.76, 0, g, 0.07);
  box(1.0, 0.24, 0.04, mat('#364b63'), 0, 1.3, 0.51, g);
  box(0.24, 0.11, 0.02, glow(haunted ? '#ff4a3d' : '#65e8c2', haunted ? 1.6 : 0.9), 0.26, 1.3, 0.54, g, 0.01);
  for (const dx of [-0.34, -0.19]) cyl(0.05, 0.05, 0.05, mat('#d9b45a', { metalness: 0.5 }), dx, 1.3, 0.55, g).rotation.x = Math.PI / 2;
  textPlane(0.3, 0.16, label('#f3c64e', '#14213a', [String(n)], 34), 0, 1.6, 0.4, 0, g);
  add(new THREE.TorusGeometry(0.4, 0.065, 14, 44), mat('#aebbc2', { metalness: 0.65, roughness: 0.28 }), 0, 0.68, 0.53, g);
  add(new THREE.CircleGeometry(0.38, 44), mat(haunted ? '#2a0d12' : '#111c2c', { roughness: 0.2 }), 0, 0.68, 0.505, g);
  const spin = new THREE.Group(); spin.position.set(0, 0.68, 0.52); g.add(spin);
  const cols = haunted ? ['#a8202c', '#8e1822', '#c4333a', '#5d1018'] : ['#4f7fb0', '#d9d4c4', '#d58a54', '#5d9a82'];
  for (let i = 0; i < (haunted ? 9 : 4); i++) {
    const a = i * 2.4 + n, r = 0.08 + rnd() * 0.16;
    if (haunted && i < 3) {   // red-soaked shirts
      const sh = new THREE.Shape([[-.13, .09], [-.05, .13], [0, .09], [.05, .13], [.13, .09], [.17, .01], [.1, -.02], [.09, -.14], [-.09, -.14], [-.1, -.02], [-.17, .01]].map((p) => new THREE.Vector2(p[0], p[1])));
      add(new THREE.ShapeGeometry(sh), mat(cols[i], { side: THREE.DoubleSide }), Math.cos(a * 2) * 0.12, Math.sin(a * 2) * 0.12, i * 0.008, spin).rotation.z = a;
    } else if (haunted) {     // strands of long black hair
      add(new THREE.TorusGeometry(0.09 + (i % 3) * 0.07, 0.006, 6, 40, 2.6), mat('#0d0709'), Math.cos(a) * 0.04, Math.sin(a) * 0.04, 0.03, spin).rotation.z = a;
    } else ball(0.08 + rnd() * 0.05, mat(cols[i % 4]), Math.cos(a) * r, Math.sin(a) * r, 0, spin, [1.3, 0.75, 0.3]).rotation.z = a;
  }
  add(new THREE.CircleGeometry(0.37, 44), new THREE.MeshPhysicalMaterial({ color: haunted ? '#ff8a80' : '#bfe6ff', transparent: true, opacity: 0.08, roughness: 0.25 }), 0, 0.68, 0.6, g).castShadow = false;
  add(new THREE.TorusGeometry(0.27, 0.007, 8, 30, 1.3), glow('#cfefff', 0.5), 0, 0.68, 0.61, g).rotation.z = 1.4;
  drums.push({ spin, haunted });
}

function props() {
  [-2.5, -1.28, -0.06, 1.16, 2.38].forEach((x, i) => washer(x, i + 1, i === 3));
  // stacked dryers
  for (const x of [-5.9, -4.5]) for (const y of [0.86, 2.28]) {
    box(1.3, 1.38, 1.0, mat('#c9d0cf', { roughness: 0.45 }), x, y, -3.3);
    add(new THREE.TorusGeometry(0.45, 0.06, 12, 40), mat('#7d8c96', { metalness: 0.6, roughness: 0.3 }), x, y - 0.05, -2.78);
    add(new THREE.CircleGeometry(0.43, 40), mat('#1a2638', { roughness: 0.2 }), x, y - 0.05, -2.79);
    box(0.5, 0.1, 0.03, mat('#364b63'), x, y + 0.55, -2.79);
  }
  // vending machine
  box(1.35, 2.7, 0.8, mat('#b4453f'), 4.35, 1.35, -3.45, scene, 0.08);
  box(0.98, 1.75, 0.03, glow('#ffe7c2', 0.55), 4.2, 1.6, -3.04);
  const cans = ['#2f7fd0', '#e04a4a', '#3fae6a', '#e8a132', '#8a5ac2'];
  for (let r = 0; r < 4; r++) {
    box(0.98, 0.04, 0.1, mat('#7b8790'), 4.2, 0.88 + r * 0.42, -2.99);
    for (let i = 0; i < 5; i++) cyl(0.065, 0.065, 0.25, mat(cans[(r + i) % 5], { roughness: 0.35 }), 3.85 + i * 0.175, 1.03 + r * 0.42, -2.98);
  }
  textPlane(1.2, 0.28, label('#7c1f24', '#ffe9b0', ['น้ำยาซักผ้า'], 42), 4.35, 2.55, -3.03, 0.9);
  // sign, rules, clock
  textPlane(3.4, 0.62, label('#17324d', '#aef4ff', ['ซักอบ 24 ชั่วโมง'], 96), -0.1, 3.4, -3.97, 1.25);
  textPlane(1.0, 1.15, label('#f2ead2', '#7a1f1f', ['กฎของร้าน', 'หยอดเหรียญก่อน', 'ห้ามนอนค้าง', '— — — —'], 28), -2.75, 2.5, -3.97);
  const clock = new THREE.Group(); clock.position.set(2.45, 3.05, -3.92); scene.add(clock);
  cyl(0.38, 0.38, 0.08, mat('#243447'), 0, 0, 0, clock).rotation.x = Math.PI / 2;
  add(new THREE.CircleGeometry(0.33, 40), mat('#f4f1e6'), 0, 0, 0.05, clock);
  const hand = (len, wid, a) => { const p = new THREE.Group(); p.rotation.z = -a; p.position.z = 0.065; clock.add(p); box(wid, len, 0.01, mat('#222'), 0, len / 2 - 0.02, 0, p, 0.003); };
  hand(0.19, 0.035, (2.12 / 12) * Math.PI * 2); hand(0.28, 0.022, (7 / 60) * Math.PI * 2);
  // night window with city lights
  box(2.5, 2.3, 0.08, mat('#2d4256'), 6.6, 2.4, -3.97);
  textPlane(2.3, 2.1, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0b1740'); gr.addColorStop(1, '#3b4f8c');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 74) { const bh = 90 + rnd() * 210; g.fillStyle = '#0a1128'; g.fillRect(x, h - bh, 66, bh);
      for (let y = h - bh + 14; y < h - 10; y += 28) for (let k = 8; k < 56; k += 22) if (rnd() > 0.68) { g.fillStyle = '#ffd47a'; g.fillRect(x + k, y, 10, 13); } }
    g.fillStyle = '#f5f3dc'; g.beginPath(); g.arc(w * 0.72, h * 0.2, 30, 0, 7); g.fill();
  }, 6.6, 2.4, -3.91, 0.8);
  box(0.07, 2.2, 0.04, mat('#2d4256'), 6.6, 2.4, -3.88); box(2.4, 0.07, 0.04, mat('#2d4256'), 6.6, 2.4, -3.88);
  // bench
  for (const dz of [-0.2, 0.02, 0.24]) box(2.5, 0.08, 0.19, mat('#a9713f'), -3.1, 0.62, -0.5 + dz);
  for (const dx of [-1.1, 1.1]) box(0.09, 0.6, 0.55, mat('#27333f'), -3.1 + dx, 0.3, -0.48);
  // laundry basket
  const bk = new THREE.Group(); bk.position.set(3.1, 0, -1.5); scene.add(bk);
  cyl(0.42, 0.33, 0.6, mat('#3f8fc4'), 0, 0.31, 0, bk);
  for (let i = 0; i < 7; i++) ball(0.17, mat(['#e9e2d0', '#d8788a', '#6aa889', '#e6b450'][i % 4]), (rnd() - 0.5) * 0.45, 0.62 + rnd() * 0.12, (rnd() - 0.5) * 0.4, bk, [1.2, 0.6, 1]);
  // plant, bin, detergent
  cyl(0.26, 0.2, 0.45, mat('#b5653f'), 5.6, 0.23, -2.6);
  for (let i = 0; i < 18; i++) { const l = ball(0.17, mat(i % 2 ? '#2f6e4c' : '#3f8a5c'), 5.6 + (rnd() - 0.5) * 0.55, 0.65 + rnd() * 0.65, -2.6 + (rnd() - 0.5) * 0.4, scene, [0.55, 1.25, 0.25]); l.rotation.z = (rnd() - 0.5) * 1.4; }
  for (const [x, c] of [[-2.5, '#e8a132'], [-2.25, '#3f9fd0'], [0.15, '#d85f70']]) { box(0.17, 0.3, 0.14, mat(c), x, 1.62, -3.2); cyl(0.035, 0.035, 0.07, mat('#eee'), x, 1.8, -3.2); }
}

room(); props();
// ---------- lights ----------
scene.add(new THREE.HemisphereLight('#8fb0e8', '#2a1e34', 0.42));
const key = new THREE.SpotLight('#d6f2ff', 42, 18, 1.15, 0.7, 1.6);
key.position.set(-0.8, 5.2, 1.6); key.target.position.set(-0.5, 0, -2); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.radius = 5;
scene.add(key, key.target);
const point = (c, i, x, y, z, d = 9) => { const l = new THREE.PointLight(c, i, d, 1.8); l.position.set(x, y, z); scene.add(l); return l; };
point('#d8f4ff', 4.5, -4.2, 3.7, -2); point('#d8f4ff', 4.5, 4.2, 3.7, -2);
point('#ffb067', 7, 4.0, 1.7, -2.3, 5);
point('#6f8dff', 14, 6.2, 2.6, -2.4, 7);
point('#ff5fa8', 5, -6.4, 2.8, 0.5, 8);
point('#ffe3c4', 3.5, -1.5, 2.2, 2.5, 7);
const red = point('#ff2a24', 0, 1.16, 0.75, -2.2, 4.5);

// dust motes
const dustGeo = new THREE.BufferGeometry();
const dust = Array.from({ length: 260 }, () => [(rnd() - 0.5) * 13, rnd() * 4.2, -3 + rnd() * 6, rnd() * 6.28]);
dustGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(dust.length * 3), 3));
scene.add(new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: '#d9f1ff', size: 0.016, transparent: true, opacity: 0.55, depthWrite: false })));


return {
  /** fx: { hauntAt: seconds (washer 4 starts spinning), close: true for a close-up on it } */
  update(t, fx = {}) {
    const start = opts.hauntAt ?? Infinity;
    drums.forEach((d, j) => { d.spin.rotation.z = d.haunted ? -Math.max(0, t - start) * (fx.close ? 7 : 5) : 0.4 * j; });
    red.intensity = (t > start ? 1 : 0) * (fx.close ? 1.1 : 4) * (1 + Math.sin(t * 9) * 0.22);
    const pos = dustGeo.attributes.position;
    dust.forEach((d, j) => pos.setXYZ(j, d[0] + Math.sin(t * 0.3 + d[3]) * 0.18, (d[1] + t * 0.035) % 4.2, d[2] + Math.cos(t * 0.25 + d[3]) * 0.12));
    pos.needsUpdate = true;
  },
};
}
