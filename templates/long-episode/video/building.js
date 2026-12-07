// The one teaching building of the story. Every place that shows it builds it from here, so it is always the same building:
// five storeys, seven windows across, one flat roof, lower wings on both sides.
// Local space: x = 0 middle of the front, y = 0 ground, z = 0 middle of the main block (front face looks +z).
import * as THREE from 'three';
import { rnd, mat, glow, add, box, cyl, textPlane, label } from '/engine/kit.js';

const FH = 2.15;

export function building(parent, { x = 0, z = 0, scale = 1, back = false, sideLight = true } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(scale); parent.add(g);
  const wall = mat('#8d8478', { roughness: 0.95 }), band = mat('#6d655c'), roof = mat('#5d5650'), frame = mat('#37323a');
  box(13, 11.6, 1, wall, 0, 5.8, 0, g);
  box(13.5, 0.4, 1.3, roof, 0, 11.8, 0.1, g);
  const panes = [];
  for (let f = 0; f < 5; f++) {
    box(13.1, 0.14, 1.12, band, 0, 2.45 + f * FH, 0.04, g);
    for (let i = 0; i < 7; i++) {
      if (f === 0 && i === 3 && !back) continue;
      const px = -5.1 + i * 1.7, y = 1.35 + f * FH;
      box(1.18, 1.42, 0.08, frame, px, y, 0.52, g);
      const m = glow('#ffd88a', 0).clone(); m.color = new THREE.Color('#141c33'); m.roughness = 0.15; m.metalness = 0.5;
      add(new THREE.PlaneGeometry(1.04, 1.28), m, px, y, 0.57, g);
      box(0.05, 1.3, 0.04, frame, px, y, 0.6, g); box(1.04, 0.05, 0.04, frame, px, y, 0.6, g);
      panes.push({ f, i, m });
    }
  }
  for (const px of [-6.35, 6.35]) cyl(0.07, 0.07, 11.6, mat('#4a4640', { metalness: 0.6 }), px, 5.8, 0.62, g);
  if (!back) {
    box(1.9, 2.25, 0.1, mat('#3d2c20'), 0, 1.12, 0.56, g);
    for (const dx of [-0.43, 0.43]) { box(0.8, 2.1, 0.06, mat('#55392a'), dx, 1.05, 0.63, g); box(0.5, 1.0, 0.02, mat('#0d1424', { metalness: 0.5, roughness: 0.2 }), dx, 1.4, 0.67, g); }
    box(2.7, 0.18, 1.1, roof, 0, 2.4, 1.0, g);
    textPlane(3.6, 0.5, label('#2b2420', '#e7d9ae', ['อาคารเรียนรวม ๑'], 66), 0, 2.78, 1.6, 0.45, g);
    for (let k = 0; k < 3; k++) box(3.2 - k * 0.3, 0.12, 0.5, mat('#6b6660'), 0, 0.06 + k * 0.1, 1.4 - k * 0.3, g);
  }
  for (const s of [-1, 1]) {
    wing(g, s * 9.5, -0.8, 6.1, 4); wing(g, s * 15.5, -1.8, 6.2, 5); wing(g, s * 21.6, -2.8, 6.2, 4);
    if (sideLight) { const l = new THREE.PointLight('#ffc890', 14 * scale, 9 * scale, 1.8); l.position.set(s * 9.5, 4, 2.0); g.add(l); }
  }
  return { group: g, panes };
}

// a neighbouring block of the same campus: flat roof, floor bands, a grid of windows, a few lit
function wing(g, x, z, w, floors) {
  const h = floors * FH + 0.25, frame = mat('#34303a');
  box(w, h, 0.8, mat('#857b70', { roughness: 0.95 }), x, h / 2, z, g);
  box(w + 0.25, 0.28, 1.1, mat('#4a4440'), x, h + 0.1, z + 0.05, g);
  const cols = Math.floor(w / 1.4), step = w / cols;
  for (let f = 0; f < floors; f++) {
    box(w + 0.05, 0.1, 0.9, mat('#58514a'), x, (f + 1) * FH + 0.05, z + 0.02, g);
    for (let i = 0; i < cols; i++) {
      const wx = x - w / 2 + step * (i + 0.5), y = f * FH + FH * 0.55, lit = rnd() > 0.62;
      box(step * 0.66, FH * 0.62, 0.06, frame, wx, y, z + 0.4, g);
      box(step * 0.56, FH * 0.52, 0.02, lit ? glow('#ffd88a', 0.6) : mat('#1a2340', { roughness: 0.2, metalness: 0.5 }), wx, y, z + 0.44, g, 0.004);
      box(0.04, FH * 0.52, 0.02, frame, wx, y, z + 0.46, g, 0.004);
    }
  }
}

/** light the panes where pick(floorIndex, column) is true */
export const lightPanes = (panes, pick, level = 0.85) => panes.forEach((p) => { p.m.emissive.set('#ffd88a'); p.m.emissiveIntensity = pick(p.f, p.i) ? level : 0; });

/** the same building painted flat, for a view through a window (canvas draw function) */
export function paintBuilding(g, w, h) {
  const u = h * 0.8 / 11.8, cx = w / 2, base = h * 0.96;
  const block = (x, bw, floors, cols, color, lit) => {
    const bh = floors * FH + (floors === 5 ? 0.85 : 0.25);
    g.fillStyle = color; g.fillRect(cx + (x - bw / 2) * u, base - bh * u, bw * u, bh * u);
    g.fillStyle = '#2a2b3c'; g.fillRect(cx + (x - bw / 2 - 0.2) * u, base - (bh + 0.3) * u, (bw + 0.4) * u, 0.35 * u);
    const step = bw / cols;
    for (let f = 0; f < floors; f++) for (let i = 0; i < cols; i++) {
      if (floors === 5 && cols === 7 && f === 0 && i === 3) continue;
      g.fillStyle = lit(f, i) ? '#ffd47a' : '#1a2448';
      g.fillRect(cx + (x - bw / 2 + step * i + step * 0.2) * u, base - (f * FH + 1.9) * u, step * 0.6 * u, 1.2 * u);
    }
  };
  for (const s of [-1, 1]) block(s * 9.5, 6.1, 4, 4, '#2c2f47', (f, i) => (f * 3 + i * 5 + (s > 0 ? 2 : 0)) % 9 === 0);
  block(0, 13, 5, 7, '#3a3a52', (f, i) => (f * 5 + i * 3) % 8 === 0);
  g.fillStyle = '#241a1c'; g.fillRect(cx - 0.95 * u, base - 2.25 * u, 1.9 * u, 2.25 * u);
}
