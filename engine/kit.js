// Shared building blocks for sets. Call setRoot(scene) before building.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
let root = null;
export const setRoot = (r) => { root = r; };
let seed = 7;
export const reseed = (n = 7) => { seed = n; };
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ---------- helpers ----------
export const mats = new Map();
export const mat = (color, o = {}) => {
  const k = color + JSON.stringify(o);
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0.02, ...o }));
  return mats.get(k);
};
export const glow = (color, i = 2) => new THREE.MeshStandardMaterial({ color: '#000', emissive: color, emissiveIntensity: i });
export function add(geo, m, x = 0, y = 0, z = 0, parent = root) {
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.set(x, y, z);
  mesh.castShadow = true; mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
export const box = (w, h, d, m, x, y, z, p, r = 0.03) => add(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 3, h / 3, d / 3)), m, x, y, z, p);
export const cyl = (rt, rb, h, m, x, y, z, p, n = 28) => add(new THREE.CylinderGeometry(rt, rb, h, n), m, x, y, z, p);
export const ball = (r, m, x, y, z, p, s = [1, 1, 1]) => { const b = add(new THREE.SphereGeometry(r, 28, 20), m, x, y, z, p); b.scale.set(...s); return b; };
export const cap = (r, l, m, x, y, z, p) => add(new THREE.CapsuleGeometry(r, l, 6, 16), m, x, y, z, p);
export function textPlane(w, h, draw, x, y, z, emissive = 0, parent = root) {
  const c = document.createElement('canvas'); c.width = Math.round(w * 256); c.height = Math.round(h * 256);
  draw(c.getContext('2d'), c.width, c.height);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const m = emissive ? new THREE.MeshStandardMaterial({ color: '#000', emissive: '#fff', emissiveMap: tx, emissiveIntensity: emissive })
    : new THREE.MeshStandardMaterial({ map: tx, roughness: 0.9 });
  return add(new THREE.PlaneGeometry(w, h), m, x, y, z, parent);
}
export const label = (bg, fg, lines, size) => (g, w, h) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((l, i) => { g.font = `700 ${size}px P`; g.fillText(l, w / 2, h * (i + 0.5) / lines.length); });
};

await Promise.all(['400', '600', '700'].map((w) => document.fonts.load(`${w} 40px P`, 'กขค')));

