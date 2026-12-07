// Generic player: loads /ep/episode.js and draws any moment with window.renderAt(t) (deterministic).
import * as THREE from 'three';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { makeActor } from '/engine/actor.js';
import { reseed } from '/engine/kit.js';

const W = 1920, H = 1080;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.92;
document.body.prepend(renderer.domElement);
const camera = new THREE.PerspectiveCamera(34, W / H, 0.1, 80);
const $ = (id) => document.getElementById(id);

await Promise.all(['400', '600', '700'].map((w) => document.fonts.load(`${w} 40px P`, 'กขค')));
const EP = (await import('/ep/episode.js')).default;
const project = await (await fetch('/ep/project.json')).json();
const envText = await fetch('/ep/build/env.js').then((r) => (r.ok ? r.text() : ''));
const ENV = envText ? JSON.parse(envText.slice(envText.indexOf('['), envText.lastIndexOf(']') + 1)) : [];
$('mark').textContent = project.watermark || '';
for (const [k, v] of Object.entries(EP.theme || {})) document.documentElement.style.setProperty(`--${k}`, v);

// EP.set: a built-in name ('laundromat') or a file inside the episode folder ('./myset.js')
// Several locations: EP.sets = { name: 'file.js' | { file, options } }, and each shot picks one with `set: name`.
// Each location is its own scene; EP.set (one location) still works.
const specs = Object.entries(EP.sets || { main: { file: EP.set, options: EP.setOptions } })
  .map(([name, spec]) => [name, typeof spec === 'string' ? { file: spec } : spec]);
const modules = {};
for (const [, { file }] of specs) modules[file] ||= await import(file.startsWith('./') ? `/ep/${file.slice(2)}` : `/engine/sets/${file}.js`);
const built = {};
// built on first use; reseed keeps every location identical whichever frame asks first
const worldOf = (name) => {
  if (built[name]) return built[name];
  const { file, options } = specs.find(([n]) => n === name)[1];
  const scene = new THREE.Scene();
  reseed(7);
  return (built[name] = { scene, ...modules[file].build(scene, options || {}) });
};
const known = new Set(specs.map(([n]) => n));
const first = worldOf(specs[0][0]);
const cast = Object.fromEntries(Object.entries(EP.cast || {}).map(([id, look]) => [id, makeActor(first.scene, look)]));

// depth for the blur must follow the character's cut-out shape, not its flat rectangle
class CutoutBokehPass extends BokehPass {
  render(renderer, writeBuffer, readBuffer) {
    const saved = [], hidden = [];
    this.scene.traverse((o) => {
      if (o.isPoints && o.visible) { o.visible = false; hidden.push(o); }
      if (o.isMesh) { saved.push([o, o.material]); o.material = o.userData.depthMat || this._materialDepth; }
    });
    const clear = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
    renderer.setClearColor(0xffffff, 1);
    renderer.setRenderTarget(this._renderTargetDepth);
    renderer.clear();
    renderer.render(this.scene, this.camera);
    saved.forEach(([o, m]) => { o.material = m; });
    hidden.forEach((o) => { o.visible = true; });
    this.uniforms.tColor.value = readBuffer.texture;
    this.uniforms.nearClip.value = this.camera.near;
    this.uniforms.farClip.value = this.camera.far;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this._fsQuad.render(renderer);
    renderer.setClearColor(clear, alpha);
  }
}

// ---------- post ----------
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType }));
const renderPass = new RenderPass(first.scene, camera);
composer.addPass(renderPass);
const bokeh = new CutoutBokehPass(first.scene, camera, { focus: 8, aperture: 0.001, maxblur: 0.008 });
composer.addPass(bokeh);
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), 0.28, 0.45, 0.95));
composer.addPass(new OutputPass());

const V = (a) => new THREE.Vector3(...a);
const ease = (x) => x * x * (3 - 2 * x);
const clamp = (x) => Math.max(0, Math.min(1, x));
// film grain is off unless an episode asks for it (EP.grain = opacity; 0.03 is a light touch)
$('grain').style.display = EP.grain ? '' : 'none';
if (EP.grain) $('grain').style.opacity = EP.grain;
$('grain').width = 960; $('grain').height = 540;   // 2 px grain, finer than before
const grain = $('grain').getContext('2d');
const noise = grain.createImageData(960, 540);
const esc = (v) => String(v ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const CARDS = {
  rule: (c, k) => `<div class="tag">${esc(c.tag || 'กฎข้อ 1')}</div><div class="a">${esc(c.a)}</div><div class="b">${esc(c.b)}</div><div class="line" style="width:${ease(clamp((k - 0.85) / 0.5)) * 100}%"></div>`,
  name: (c) => `<b>${esc(c.name)}</b><span>${esc(c.role)}</span>`,
  clock: (c) => `${esc(c.time)}<span>${esc(c.place)}</span>`,
  list: (c, k) => `<b>${esc(c.head)}</b>${c.items.map((x, i) => `<div style="opacity:${clamp((k - 0.4 - i * 0.5) / 0.2)}">${i + 1}. ${esc(x)}</div>`).join('')}`,
  title: (c) => `${esc(c.text)}<span>${esc(c.sub)}</span>`,
  // a hand-written notebook page; lines appear one after another
  book: (c, k) => `<b>${esc(c.head)}</b>${c.items.map((x, i) => `<div style="clip-path:inset(0 ${100 - clamp((k - 0.3 - i * (c.step ?? 1.1)) / (c.write ?? 1)) * 100}% 0 0)">${esc(x)}</div>`).join('')}`,
  // a character is introduced in the picture itself: a big name beside them and a line pointing to them
  intro: (c, k) => {
    const p = c.point;
    if (!p) return '';
    const right = c.side ? c.side === 'right' : p.x < 960, gap = Math.min(560, p.size * 0.55 + 150), edge = right ? Math.max(p.x + gap, 1040) : Math.min(p.x - gap, 880);
    const from = Math.round(p.x + (right ? 0.06 : -0.06) * p.size), knee = edge - (right ? 110 : -110), draw = ease(clamp(k / 0.4)), show = ease(clamp((k - 0.2) / 0.3));
    return `<div class="shade" style="background:linear-gradient(${right ? 90 : 270}deg,transparent 45%,rgba(6,8,18,.72) 80%)"></div>
      <svg width="1920" height="1080"><path d="M${from} ${p.y} L${knee} 520 L${edge - (right ? 18 : -18)} 520" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${1 - draw}" fill="none" stroke="#fff" stroke-width="5"/><circle cx="${from}" cy="${p.y}" r="10" fill="var(--accent)"/></svg>
      <div class="who" style="${right ? `left:${Math.min(edge, 1080)}px` : `right:${1920 - Math.max(edge, 840)}px;text-align:right`};opacity:${show};transform:translateX(${(right ? 40 : -40) * (1 - show)}px)"><b>${esc(c.name)}</b><i style="width:${show * 520}px;${right ? '' : 'margin-left:auto'}"></i><span>${esc(c.role)}</span></div>`;
  },
  call: (c) => `<i></i><b>${esc(c.name)}</b><span>${esc(c.note || 'สายเรียกเข้า')}</span>`,
};

window.DUR = EP.dur;
window.renderAt = (t) => {
  let sh = EP.shots.find((s) => t < s.e) || EP.shots[EP.shots.length - 1];
  const lt = Math.max(0, t - sh.s), u = ease(clamp(lt / (sh.e - sh.s)));
  camera.position.lerpVectors(V(sh.cam[0]), V(sh.cam[1] || sh.cam[0]), u);
  const target = V(sh.look[0]).lerp(V(sh.look[1] || sh.look[0]), u);
  if (sh.shake) {   // hand-held sway for POV shots
    const q = sh.shake, w = t * 6.3;
    camera.position.x += Math.sin(w) * 0.012 * q; camera.position.y += Math.sin(w * 1.3 + 1) * 0.012 * q;
    target.x += Math.sin(w * 0.8 + 2) * 0.03 * q; target.y += Math.sin(w * 1.1) * 0.02 * q;
  }
  camera.lookAt(target);

  const world = known.has(sh.set) ? worldOf(sh.set) : first, scene = world.scene;
  renderPass.scene = bokeh.scene = scene;
  renderer.toneMappingExposure = sh.exposure ?? 0.92;
  const level = ENV[Math.floor(t * 30)] || 0;
  const blink = (t % 2.7) < 0.12;
  const list = typeof sh.actors === 'function' ? sh.actors(lt, t) : sh.actors || [];
  for (const [id, actor] of Object.entries(cast)) {
    const a = list.find((x) => x.id === id);
    if (!a) { actor.set(false); continue; }
    if (actor.mesh.parent !== scene) scene.add(actor.mesh, actor.blob);
    let [x, z] = a.at || a.from, mode = a.mode || 'stand', phase = a.phase || 0;
    if (a.from) {   // walk from -> to over `walk` seconds, then take `then`
      const dur = a.walk || sh.e - sh.s, k = clamp(lt / dur);
      x = a.from[0] + (a.to[0] - a.from[0]) * k; z = a.from[1] + (a.to[1] - a.from[1]) * k;
      mode = k < 1 ? 'walk' : a.then || 'stand'; phase = Math.min(lt, dur) * 1.25;
    }
    // lip-sync follows the voice only while this actor is the one talking
    const mouth = a.talk && level > 0.08 ? Math.min(0.6, level * 1.1) * (Math.floor(t * 15) % 3 ? 1 : 0.4) : a.mouth || 0;
    actor.set(true, x, z, { turn: 0.75, ...a, mode, phase, t, blink: a.blink ?? blink, mouth }, camera);
  }
  world.update(t, sh.fx || {});
  bokeh.uniforms.focus.value = camera.position.distanceTo(sh.focus ? V(sh.focus) : target);
  bokeh.uniforms.aperture.value = sh.aperture ?? 0.0016;
  composer.render();

  // where a character is on screen (about chest height), for cards that point at someone
  const onScreen = (who) => {
    const a = list.find((x) => x.id === who || x.id === `${who}U`);
    if (!a) return null;
    const mesh = cast[a.id].mesh, h = EP.cast[a.id]?.height || 1;
    camera.updateMatrixWorld();
    const v = new THREE.Vector3(mesh.position.x, (a.y || 0) + (a.mode === 'sit' ? 1.3 : 1.65) * h, mesh.position.z).project(camera);
    const above = new THREE.Vector3(mesh.position.x, (a.y || 0) + (a.mode === 'sit' ? 2.45 : 2.65) * h, mesh.position.z).project(camera);
    // a seated torso sits behind the middle of the drawing
    const back = a.mode === 'sit' ? (a.flip ? 1 : -1) * 0.11 * Math.abs(above.y - v.y) * 540 : 0;
    return v.z < 1 && Math.abs(v.x) < 0.9 && Math.abs(v.y) < 0.9 ? { x: Math.round((v.x + 1) * 960 + back), y: Math.round(Math.min(900, (1 - v.y) * 540)), size: Math.abs(above.y - v.y) * 540 } : null;
  };
  {
    const pad = (n) => String(Math.floor(n)).padStart(2, '0'), clk = (s) => `${pad(s / 3600)}:${pad(s / 60 % 60)}:${pad(s % 60)}`;
    let pv = '';
    if (sh.pov === 'eye') {
      const bl = (sh.blinks || []).map((b) => { const k = (lt - b) / 0.35; return k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; }).reduce((a, b) => Math.max(a, b), 0);
      pv = `<div class="full povEye"><i style="top:0;height:${bl * 540}px"></i><i style="bottom:0;height:${bl * 540}px"></i></div>`;
    } else if (sh.pov === 'slit') {   // looking through a narrow gap in a door
      pv = `<div class="full povEye"><i style="top:0;height:330px;background:#000"></i><i style="bottom:0;height:330px;background:#000"></i></div>`;
    } else if (sh.pov === 'phone') {
      const on = Math.floor(t * 1.6) % 2 === 0, br = 'border-color:#fff;';
      pv = `<div class="full povPhone"><div class="rec">${on ? '<b></b>' : '<b style="opacity:.15"></b>'}REC ${clk((sh.povStart ?? 0) + lt).slice(3)}</div><div class="tr">4K · 30</div>
        <div class="br" style="left:60px;top:50px;border-top-width:5px;border-left-width:5px;${br}"></div><div class="br" style="right:60px;top:50px;border-top-width:5px;border-right-width:5px;${br}"></div>
        <div class="br" style="left:60px;bottom:50px;border-bottom-width:5px;border-left-width:5px;${br}"></div><div class="br" style="right:60px;bottom:50px;border-bottom-width:5px;border-right-width:5px;${br}"></div></div>`;
    } else if (sh.pov === 'cctv') {
      pv = `<div class="full povCctv"><div class="fr"></div><div class="t1">${esc(sh.cam_label || 'CAM 03 · ห้องเก็บศพ')}</div><div class="t2">${clk((sh.clock0 ?? 0) + lt)}</div></div>`;
    }
    $('pov').innerHTML = pv;
  }
  $('cards').innerHTML = (sh.cards || []).map((c) => {
    const k = lt - (c.at ?? 0.3), a = clamp(k / 0.25);
    if (c.type === 'intro') return a <= 0 ? '' : `<div class="intro" style="opacity:${a}">${CARDS.intro({ ...c, point: onScreen(c.who) }, k)}</div>`;
    return a <= 0 ? '' : `<div class="card ${c.type}" style="opacity:${a};transform:translateX(${-60 * (1 - ease(a))}px)">${CARDS[c.type](c, k)}</div>`;
  }).join('');
  const sub = (EP.subs || []).find((s) => t >= s[0] && t < s[1]);
  $('sub').textContent = sub ? sub[2] : '';

  if (!EP.grain) return;
  let g = Math.floor(t * 30) * 9301 + 49297;
  for (let p = 0; p < noise.data.length; p += 4) {
    g = (g * 233 + 12345) % 2147483647;
    const v = g % 256;
    noise.data[p] = noise.data[p + 1] = noise.data[p + 2] = v; noise.data[p + 3] = 255;
  }
  grain.putImageData(noise, 0, 0);
};
window.ready = true;
