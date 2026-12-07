// 2D vector puppet with human proportions, drawn on a canvas and stood inside the 3D set.
// Canvas 640x1024, feet on y = 1000, standing height about 900 px. The character faces +x (screen right).
import * as THREE from 'three';

const CW = 640, CH = 1024, FEET = 1000, PX = 2.5 / 900;

export const DEFAULT_LOOK = {
  hairStyle: 'bob', glasses: false, old: false, cap: null, height: 1,
  skin: '#eab48c', skinSh: '#d29370', hair: '#2b2029', hairHi: '#55414f',
  top: '#dfa233', topSh: '#bd8120', pants: '#344a70', pantsSh: '#263857',
  shoe: '#ece8de', sole: '#a9a49a', lip: '#b4535a', clip: '#d8546a',
  outfit: 'hoodie',   // 'hoodie' | 'tee' | 'shirt' (short sleeve, collar) | 'jacket' (long sleeve, tie)
  male: false, skirt: false, tie: '#8e2f3a', badge: null, width: 1,
};

let LOOK = DEFAULT_LOOK;   // set per actor before drawing
const TAU = Math.PI * 2;
const ell = (c, x, y, rx, ry, fill, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fillStyle = fill; c.fill(); };
const shape = (c, fill, fn) => { c.beginPath(); fn(); c.closePath(); c.fillStyle = fill; c.fill(); };
const stroke = (c, col, w, fn) => { c.beginPath(); fn(); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); };
// tapered limb segment with round ends
function seg(c, a, b, ra, rb, fill) {
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  c.beginPath();
  c.arc(a[0], a[1], ra, ang + Math.PI / 2, ang - Math.PI / 2);
  c.arc(b[0], b[1], rb, ang - Math.PI / 2, ang + Math.PI / 2);
  c.closePath(); c.fillStyle = fill; c.fill();
}
// angle 0 points down, positive swings toward +x
const from = (p, ang, len) => [p[0] + Math.sin(ang) * len, p[1] + Math.cos(ang) * len];

function leg(c, hip, a1, a2, far) {
  const knee = from(hip, a1, 208), ankle = from(knee, a2, 204), col = far ? LOOK.pantsSh : LOOK.pants;
  seg(c, hip, knee, 36, 25, col); seg(c, knee, ankle, 25, 17, col);
  const [x, y] = ankle;
  shape(c, far ? '#c9c5bb' : LOOK.shoe, () => { c.moveTo(x - 20, y - 4); c.quadraticCurveTo(x + 6, y - 14, x + 22, y); c.quadraticCurveTo(x + 56, y + 6, x + 52, y + 20); c.lineTo(x - 22, y + 20); });
  stroke(c, LOOK.sole, 7, () => { c.moveTo(x - 19, y + 19); c.lineTo(x + 49, y + 19); });
}

function hand(c, p, ang, far) {
  const col = far ? LOOK.skinSh : LOOK.skin;
  c.save(); c.translate(p[0], p[1]); c.rotate(-ang);
  ell(c, 0, 12, 15, 19, col);
  for (let i = 0; i < 4; i++) seg(c, [-10 + i * 7, 20], [-10 + i * 7.4, 40 - Math.abs(i - 1.4) * 3], 4.4, 3.6, col);
  seg(c, [10, 6], [20, 22], 5.5, 4, col);
  stroke(c, LOOK.skinSh, 1.5, () => { for (let i = 0; i < 3; i++) { c.moveTo(-6.5 + i * 7, 25); c.lineTo(-6.5 + i * 7.3, 37); } });
  c.restore();
}

function arm(c, sh, a1, a2, far, handAng, l1 = 128, l2 = 112, noHand = false) {
  const elbow = from(sh, a1, l1), wrist = from(elbow, a2, l2), col = far ? LOOK.topSh : LOOK.top;
  if (LOOK.outfit === 'tee' || LOOK.outfit === 'shirt') {
    const skin = far ? LOOK.skinSh : LOOK.skin;
    seg(c, elbow, wrist, 18, 12, skin); seg(c, from(sh, a1, 40), elbow, 22, 18, skin);
    seg(c, sh, from(sh, a1, 80), 29, 24, col);
  } else {
    seg(c, sh, elbow, 29, 22, col); seg(c, elbow, wrist, 22, 16, col);
    seg(c, from(wrist, a2, -14), wrist, 18, 17, LOOK.topSh);
  }
  if (!noHand) hand(c, from(wrist, a2, 6), handAng ?? a2, far);
  return wrist;
}

// ---------- gestures ----------
// Hands are placed by target point: two-bone reach from the shoulder to the wrist.
function reachTo(sh, to, bend) {
  const dx = to[0] - sh[0], dy = to[1] - sh[1], d = Math.max(30, Math.min(238, Math.hypot(dx, dy)));
  const a1 = Math.atan2(dx, dy) + bend * Math.acos(Math.max(-1, Math.min(1, (128 * 128 + d * d - 112 * 112) / (256 * d))));
  const el = from(sh, a1, 128), n = Math.atan2(dx, dy), w = from(sh, n, d);
  return [a1, Math.atan2(w[0] - el[0], w[1] - el[1])];
}

/** One gesture -> { near, far, tilt }. near/far: { to:[x,y], bend, hand, prop }. S = near shoulder, H = head centre. */
function gesturePose(name, t, S, H) {
  const at = (x, y, o = {}) => ({ to: [S[0] + x, S[1] + y], bend: -1, ...o });
  const face = (x, y, o = {}) => ({ to: [H[0] + x, H[1] + y], bend: -1, ...o });
  const w = (f, a) => Math.sin(t * f) * a;
  switch (name) {
    case 'phoneUp': return { near: at(196, -48 + w(3, 3), { hand: 1.9, prop: 'phone' }) };
    case 'phoneLook': return { near: at(112, 6 + w(1.6, 3), { hand: 1.9, prop: 'phone' }), tilt: 0.1 };
    case 'pocket': { const k = Math.max(0, Math.min(1, t / 1.1)); return { near: at(150 - 90 * k, -20 + 58 * k, { hand: 1.9, prop: k < 0.8 ? 'phone' : 'phoneIn' }), tilt: 0.05 * k }; }
    case 'pocketHand': return { near: at(62 + w(7, 2), 44 + w(5, 3), { hand: 2.2 }), tilt: 0.05 };
    case 'write': return { near: at(136 + w(9, 7), 70 + w(6, 3), { hand: 1.9, prop: 'pen' }), tilt: 0.12 };
    case 'writeShake': return { near: at(136 + w(31, 6), 70 + w(27, 5), { hand: 1.9, prop: 'pen' }), tilt: 0.12 };
    case 'press': { const k = Math.abs(Math.sin(t * 5)); return { near: at(176 + 26 * k, 34 + 6 * k, { hand: 1.6 }) }; }
    case 'pull': return { near: at(206 - Math.abs(w(2.6, 30)), 62, { hand: 1.2 }), tilt: -0.04 };
    case 'elbow': return { near: at(-34, 98, { bend: 1, hand: 0.5 }), tilt: -0.05 };
    case 'edge': return { near: at(154, 108, { hand: 0.6 }), tilt: 0.05 };
    case 'toss': { const k = Math.min(1, Math.max(0, t / 0.5)); return { near: at(40 + 150 * k, -90 + 130 * k, { hand: 1.9, prop: k < 0.85 ? 'phone' : null }) }; }
    case 'raise': return { near: at(150, -178, { bend: -1, hand: 3.14 }) };
    case 'wave': return { near: at(158 + w(9, 26), -124, { bend: -1, hand: 3.14 + w(9, 0.4) }) };
    case 'beckon': return { near: at(150, -92, { hand: 2.5 + Math.abs(w(5.5, 1.9)) - 0.2 }) };
    case 'talk': return { near: at(104 + w(4.3, 22), 78 + w(6.1, 20), { hand: 1.7 + w(5, 0.35) }) };
    case 'explain': return { near: at(122 + w(3.7, 28), 36 + w(5.3, 26), { hand: 2.0 + w(4.4, 0.4) }), far: at(108 + w(3.1, 20), 80, { hand: 1.7 }) };
    case 'whisper': return { near: face(70, 92, { hand: 3.0 }), tilt: 0.14 };
    case 'cover': return { near: face(30, 90, { hand: 2.75 }) };
    case 'ear': return { call: true };
    case 'earbud': return { near: face(-48, 70, { el: [S[0] + 22, S[1] + 72], hand: 3.4 }), tilt: -0.08 };
    case 'wai': return { near: face(66, 150, { hand: 2.85 }), far: face(76, 146, { hand: 2.85 }), tilt: 0.2 };
    case 'reach': return { near: at(214, 36, { hand: 1.6 }), tilt: 0.08 };
    case 'feed': return { near: at(222, -70, { hand: 1.9, prop: 'garlic' }) };
    case 'low': return { near: at(128, 168, { hand: 0.8, prop: 'tissue' }), tilt: 0.24 };
    case 'knock': return { near: at(168 + Math.abs(w(11, 34)), -16, { hand: 2.4 }) };
    case 'glass': return { near: at(190, -66, { hand: 3.1 }), tilt: 0.12 };
    case 'fear': return { near: face(54 + w(23, 3), 150, { hand: 2.7 }), far: face(96 + w(19, 3), 132, { hand: 2.7 }) };
    case 'stop': return { near: at(140 + w(14, 18), -58 + w(11, 14), { hand: 3.0 }), far: at(172 + w(12, 16), -30, { hand: 2.9 }) };
    case 'shout': return { near: face(78 + w(9, 3), 66, { hand: 2.9, el: [S[0] + 84, S[1] + 50] }), tilt: -0.06 };
    case 'keysUp': return { near: at(150, -140, { hand: 2.8, prop: 'keys' }) };
    case 'throw': { const k = Math.min(1, Math.max(0, (t - 1.1) / 0.28)); return { near: at(20 + 190 * k, -200 + 60 * k, { bend: k > 0.5 ? -1 : 1, hand: 3.0 - k, prop: k < 0.9 ? 'keys' : null }), tilt: 0.1 * k }; }
    case 'twirl': return { near: at(150, 20, { hand: 2.2, prop: 'keysSpin' }) };
    case 'paper': return { near: at(128, 22, { hand: 1.9, prop: 'paper' }), far: at(156, 14, { hand: 1.9 }), tilt: 0.12 };
    case 'sheet': return { near: at(104, 54, { hand: 1.8, prop: 'sheet' }) };
    case 'money': return { near: at(138, 52, { hand: 1.8, prop: 'money' }), far: at(160 + w(7, 8), 44, { hand: 1.9 }) };
    case 'give': return { near: at(206, 20, { hand: 1.6, prop: 'keys' }) };
    case 'take': return { near: at(200, 40, { hand: 1.6 }) };
    case 'tissue': return { near: at(130, 40, { hand: 1.9, prop: 'tissue' }) };
    case 'torch': return { near: at(150, 64, { hand: 1.7, prop: 'torch' }) };
    case 'block': return { near: at(226, -38, { hand: 1.57 }) };
    case 'shoulder': return { near: at(224, -34, { hand: 1.1 }) };
    case 'point': return { near: at(168, 130, { hand: 0.9 }) };
    case 'think': return { near: face(36, 112, { hand: 2.9 }), tilt: -0.1 };
    case 'wipe': return { near: face(30 + w(8, 26), -2, { hand: 3.3 }), tilt: 0.1 };
    case 'hug': return { near: at(150, 150, { hand: 1.9 }), far: at(168, 140, { hand: 1.9 }), tilt: 0.46 };
    case 'knees': return { near: at(92, 208, { hand: 0.3 }), far: at(118, 200, { hand: 0.3 }), tilt: 0.16 };
    case 'pointDown': return { near: at(158, 64 + w(8, 12), { hand: 0.35 }) };
    case 'nod': return { tilt: 0.1 + w(7.5, 0.13) };
    case 'sniff': return { near: face(34, 92, { hand: 2.75, prop: 'inhaler' }), tilt: 0.06 };
    case 'garlic': return { near: at(132, 36, { hand: 1.9, prop: 'garlic' }) };
    default: return null;
  }
}

function prop(c, kind, w, t) {
  const [x, y] = w;
  c.save(); c.translate(x, y);
  const rect = (a, b, ww, hh, fill, r = 5) => { c.fillStyle = fill; c.beginPath(); c.roundRect(a, b, ww, hh, r); c.fill(); };
  if (kind === 'paper' || kind === 'sheet' || kind === 'money') {
    c.translate(24, -22); c.rotate(-0.12);
    const money = kind === 'money', ww = money ? 74 : 78, hh = money ? 42 : 100;
    if (kind === 'sheet') rect(-ww / 2 - 6, -hh / 2 - 8, ww + 12, hh + 14, '#6b4a2c');
    if (money) for (let i = 2; i >= 0; i--) rect(-ww / 2 + i * 5, -hh / 2 - i * 6, ww, hh, i % 2 ? '#b9a3d8' : '#cbb8e6', 3);
    else rect(-ww / 2, -hh / 2, ww, hh, '#f2efe4', 3);
    c.strokeStyle = money ? '#6d5598' : '#6a6e78'; c.lineWidth = 3;
    for (let i = 0; i < (money ? 2 : 6); i++) { c.beginPath(); c.moveTo(-ww / 2 + 9, -hh / 2 + 14 + i * 13); c.lineTo(ww / 2 - 11 - (i % 3) * 8, -hh / 2 + 14 + i * 13); c.stroke(); }
  }
  else if (kind === 'tissue') { c.translate(20, -14); rect(-30, -18, 60, 36, '#8fc4e8', 8); rect(-14, -28, 28, 14, '#f6f6f2', 6); }
  else if (kind === 'inhaler') { c.translate(-4, -34); c.rotate(-0.5); rect(-9, -22, 18, 46, '#3f9d6a', 6); rect(-6, -34, 12, 14, '#f2efe4', 3); }
  else if (kind === 'garlic') { c.translate(18, -22); ell(c, 0, 4, 20, 18, '#f1ead8'); ell(c, 0, -14, 6, 10, '#d9cdb0'); stroke(c, '#b9a98c', 2.5, () => { c.moveTo(-7, -9); c.quadraticCurveTo(-12, 6, -5, 20); c.moveTo(7, -9); c.quadraticCurveTo(12, 6, 5, 20); }); }
  else if (kind === 'keys' || kind === 'keysSpin') {
    c.translate(14, -8); c.rotate(kind === 'keysSpin' ? t * 11 : Math.sin(t * 7) * 0.3);
    stroke(c, '#e0bc52', 6, () => { c.arc(0, 12, 14, 0, TAU); });
    for (const a of [-0.5, 0, 0.5]) { c.save(); c.translate(0, 24); c.rotate(a); rect(-4, 0, 8, 40, '#d6dce2', 3); rect(2, 28, 8, 7, '#d6dce2', 1); c.restore(); }
  }
  else if (kind === 'phone') { c.translate(16, -12); phone(c, [0, 0], 0.3, false, 14); }
  else if (kind === 'phoneIn') { c.translate(12, -2); rect(-13, 0, 26, 26, '#2c3444', 6); ell(c, -4, 8, 3.6, 3.6, '#ff2b2b'); ell(c, -4, 8, 8, 8, 'rgba(255,50,50,.25)'); }
  else if (kind === 'pen') { c.translate(10, -8); c.rotate(-0.9); rect(-3, -28, 6, 42, '#244a8a', 2); rect(-2, 14, 4, 8, '#222', 1); }
  else if (kind === 'torch') {
    c.translate(20, -4);
    const g = c.createLinearGradient(40, 0, 180, 0); g.addColorStop(0, 'rgba(255,244,190,.85)'); g.addColorStop(1, 'rgba(255,244,190,0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(44, -12); c.lineTo(180, -52); c.lineTo(180, 52); c.lineTo(44, 12); c.fill();
    rect(-26, -11, 56, 22, '#2c3a46', 6); rect(28, -16, 18, 32, '#c9ced4', 4);
  }
  c.restore();
}


// a phone standing in the chest pocket with its red recording light on
function pocketPhone(c, neck, t) {
  const x = neck[0] - 30, y = neck[1] + 70;
  c.save();
  c.fillStyle = LOOK.topSh; c.beginPath(); c.roundRect(x - 21, y - 8, 42, 40, 5); c.fill();
  c.fillStyle = '#2c3444'; c.beginPath(); c.roundRect(x - 14, y - 22, 28, 30, [7, 7, 0, 0]); c.fill();
  c.fillStyle = '#5d6b82'; c.beginPath(); c.arc(x - 6, y - 12, 3.4, 0, TAU); c.fill();
  const a = 0.55 + 0.35 * Math.sin(t * 4);
  c.fillStyle = `rgba(255,60,60,${0.22 * a})`; c.beginPath(); c.arc(x + 7, y - 12, 12, 0, TAU); c.fill();
  c.fillStyle = '#ff2b2b'; c.beginPath(); c.arc(x + 7, y - 12, 4.2, 0, TAU); c.fill();
  c.fillStyle = LOOK.top; c.beginPath(); c.roundRect(x - 21, y - 2, 42, 34, 5); c.fill();
  c.strokeStyle = LOOK.topSh; c.lineWidth = 3; c.beginPath(); c.roundRect(x - 21, y - 2, 42, 34, 5); c.stroke();
  c.restore();
}

function callArm(c, sh, rest, p, k) {
  const mix = (a, b) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const polar = (a, b) => [Math.atan2(b[0] - a[0], b[1] - a[1]), Math.hypot(b[0] - a[0], b[1] - a[1])];
  const restElbow = from(sh, rest[0], 128), e = mix(restElbow, p.elbow), w = mix(from(restElbow, rest[1], 112), p.wrist);
  const [b1, l1] = polar(sh, e), [b2, l2] = polar(e, w);
  arm(c, sh, b1, b2, p.far, undefined, l1, l2, k > 0.5);
  return () => { if (k > 0.5) phone(c, mix(w, p.at), p.rot, p.far); };
}

// an arm that either rests (angles a1, a2) or moves k of the way to a gesture target
function limb(c, sh, a1, a2, far, g, k, t) {
  if (!g) return arm(c, sh, a1, a2, far);
  const rest = from(from(sh, a1, 128), a2, 112);
  const mix = (a, b) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], hand = g.hand === undefined || k < 0.5 ? undefined : g.hand;
  let w;
  if (g.el) {   // elbow given too: lets a bent arm foreshorten (hand to the ear with the elbow down)
    const e = mix(from(sh, a1, 128), g.el), to = mix(rest, g.to), polar = (a, b) => [Math.atan2(b[0] - a[0], b[1] - a[1]), Math.hypot(b[0] - a[0], b[1] - a[1])];
    const [b1, l1] = polar(sh, e), [b2, l2] = polar(e, to);
    w = arm(c, sh, b1, b2, far, hand, l1, l2);
  } else w = arm(c, sh, ...reachTo(sh, mix(rest, g.to), g.bend), far, hand);
  if (g.prop && k > 0.5) prop(c, g.prop, w, t);
  return w;
}

function torso(c, hip, neck, back) {
  const [hx, hy] = hip, [nx, ny] = neck;
  shape(c, LOOK.top, () => {
    c.moveTo(nx - 22, ny - 4);
    c.bezierCurveTo(nx - 70, ny + 6, nx - 72, ny + 44, nx - 62, ny + 100);
    c.bezierCurveTo(hx - 46, hy - 80, hx - 56, hy - 36, hx - 55, hy + 6);
    c.quadraticCurveTo(hx, hy + 24, hx + 55, hy + 6);
    c.bezierCurveTo(hx + 52, hy - 50, nx + 60, ny + 150, nx + 64, ny + 90);
    c.bezierCurveTo(nx + 74, ny + 34, nx + 58, ny + 6, nx + 24, ny - 4);
  });
  c.save(); c.clip();
  c.globalAlpha = 0.55; ell(c, nx - 78, (ny + hy) / 2, 46, 190, LOOK.topSh); c.globalAlpha = 1;
  c.restore();
  const kind = LOOK.outfit;
  if (kind !== 'hoodie') {
    stroke(c, LOOK.pantsSh, 14, () => { c.moveTo(hx - 51, hy + 2); c.quadraticCurveTo(hx, hy + 16, hx + 51, hy + 2); });   // belt
    if (back) { stroke(c, LOOK.topSh, 4, () => { c.moveTo(nx - 40, ny + 40); c.quadraticCurveTo(nx, ny + 52, nx + 40, ny + 40); c.moveTo(nx - 24, ny + 2); c.quadraticCurveTo(nx, ny + 14, nx + 24, ny + 2); }); return; }
    if (kind === 'tee') { stroke(c, LOOK.topSh, 8, () => { c.moveTo(nx - 24, ny - 2); c.quadraticCurveTo(nx + 6, ny + 30, nx + 34, ny - 2); }); return; }
    if (kind === 'jacket') {
      shape(c, '#e9e6de', () => { c.moveTo(nx - 22, ny - 4); c.lineTo(nx + 8, ny + 120); c.lineTo(nx + 32, ny - 4); });
      shape(c, LOOK.tie, () => { c.moveTo(nx + 1, ny + 8); c.lineTo(nx + 15, ny + 8); c.lineTo(nx + 17, ny + 98); c.lineTo(nx + 8, ny + 118); c.lineTo(nx - 1, ny + 98); });
      stroke(c, LOOK.topSh, 7, () => { c.moveTo(nx - 26, ny - 2); c.lineTo(nx + 8, ny + 124); c.lineTo(nx + 36, ny - 2); c.moveTo(nx + 8, ny + 124); c.lineTo(hx + 4, hy); });
    } else {
      stroke(c, LOOK.topSh, 3.5, () => { c.moveTo(nx + 7, ny + 22); c.lineTo(hx + 3, hy); });
      for (let y = ny + 44; y < hy - 10; y += 46) ell(c, nx + 14, y, 4, 4, LOOK.topSh);
      stroke(c, LOOK.topSh, 3, () => { c.rect(nx + 24, ny + 66, 30, 32); c.rect(nx - 44, ny + 66, 30, 32); });
      if (LOOK.badge) ell(c, nx + 39, ny + 60, 9, 11, LOOK.badge);
    }
    for (const [dx, dir] of [[-22, -1], [32, 1]]) shape(c, kind === 'jacket' ? '#e9e6de' : LOOK.top, () => { c.moveTo(nx + dx, ny - 8); c.lineTo(nx + dx + dir * 12, ny + 24); c.lineTo(nx + 6, ny + 8); });
    if (kind === 'shirt') stroke(c, LOOK.topSh, 3, () => { c.moveTo(nx - 22, ny - 6); c.lineTo(nx - 34, ny + 18); c.lineTo(nx + 6, ny + 9); c.lineTo(nx + 44, ny + 18); c.lineTo(nx + 32, ny - 6); });
    return;
  }
  stroke(c, LOOK.topSh, 12, () => { c.moveTo(hx - 51, hy + 2); c.quadraticCurveTo(hx, hy + 18, hx + 51, hy + 2); });
  if (back) {
    shape(c, LOOK.topSh, () => { c.moveTo(nx - 50, ny + 4); c.quadraticCurveTo(nx - 56, ny + 86, nx, ny + 96); c.quadraticCurveTo(nx + 56, ny + 86, nx + 50, ny + 4); });
    stroke(c, LOOK.topSh, 3, () => { c.moveTo(nx, ny + 100); c.lineTo(hx, hy - 20); });
  } else {
    stroke(c, LOOK.topSh, 11, () => { c.moveTo(nx - 30, ny); c.quadraticCurveTo(nx + 6, ny + 36, nx + 40, ny); });
    for (const s of [-8, 24]) { stroke(c, LOOK.shoe, 4, () => { c.moveTo(nx + s, ny + 22); c.quadraticCurveTo(nx + s + 3, ny + 55, nx + s, ny + 80); }); ell(c, nx + s, ny + 85, 4, 7, LOOK.shoe); }
    stroke(c, LOOK.topSh, 4, () => { c.moveTo(hx - 30, hy - 22); c.lineTo(hx - 18, hy - 76); c.lineTo(hx + 34, hy - 76); c.lineTo(hx + 46, hy - 22); });
  }
}

// head centre (0,0), about 150 wide x 178 tall; turn 0 = front, 1 = three-quarter to +x
function head(c, o) {
  const t = o.turn ?? 0.7, fx = t * 20;
  if (o.back) {
    seg(c, [0, 60], [0, 112], 24, 25, LOOK.skinSh);
    ell(c, -70, 12, 14, 21, LOOK.skin); ell(c, 70, 12, 14, 21, LOOK.skinSh);
    if (LOOK.hairStyle === 'short') {
      ell(c, 0, -10, 72, 82, LOOK.hair); stroke(c, LOOK.hairHi, 6, () => { c.moveTo(-40, -60); c.quadraticCurveTo(0, -84, 42, -60); }); capOn(c); return;
    }
    if (LOOK.hairStyle === 'long') shape(c, LOOK.hair, () => { c.moveTo(-80, 40); c.quadraticCurveTo(-92, 170, -66, 200); c.lineTo(66, 200); c.quadraticCurveTo(92, 170, 80, 40); });
    if (LOOK.hairStyle === 'bun') ell(c, 0, -104, 38, 30, LOOK.hair);
    shape(c, LOOK.hair, () => { c.moveTo(-84, 70); c.bezierCurveTo(-98, -40, -70, -100, 0, -100); c.bezierCurveTo(72, -100, 98, -38, 84, 70); c.quadraticCurveTo(40, 96, 0, 82); c.quadraticCurveTo(-40, 96, -84, 70); });
    stroke(c, LOOK.hairHi, 7, () => { c.moveTo(-48, -62); c.quadraticCurveTo(0, -88, 46, -64); });
    stroke(c, LOOK.hairHi, 2.5, () => { for (const x of [-44, -14, 20, 50]) { c.moveTo(x * 0.5, -70); c.quadraticCurveTo(x, 0, x * 1.1, 66); } });
    capOn(c); return;
  }
  // hair behind
  if (LOOK.hairStyle === 'long') shape(c, LOOK.hair, () => { c.moveTo(-78, -10); c.quadraticCurveTo(-100, 160, -70, 196); c.lineTo(20, 190); c.quadraticCurveTo(70, 100, 66, -20); });
  if (LOOK.hairStyle === 'bun') ell(c, -46, -86, 40, 34, LOOK.hair);
  if (LOOK.hairStyle === 'short') ell(c, -10, -22, 70, 72, LOOK.hair);
  else shape(c, LOOK.hair, () => { c.moveTo(-80, 78); c.bezierCurveTo(-100, -30, -72, -100, 0, -100); c.bezierCurveTo(66, -100, 92, -46, 76, 10); c.lineTo(66 - t * 18, 70); c.quadraticCurveTo(0, 92, -80, 78); });
  seg(c, [0, 58], [-4, 108], 22, 23, LOOK.skinSh);
  // face: soft cheek, small pointed chin
  const face = () => {
    c.moveTo(-64 + t * 6, -30);
    c.bezierCurveTo(-68 + t * 6, 30, -40, 76, fx * 0.9, 84);
    c.bezierCurveTo(40 + fx * 0.6, 78, 64 + t * 2, 50, 64 + t * 5, 8);
    c.bezierCurveTo(70 + t * 2, -8, 66, -30, 60, -46);
    c.bezierCurveTo(30, -84, -40, -82, -64 + t * 6, -30);
  };
  const jaw = () => {
    c.moveTo(-64 + t * 6, -30);
    c.bezierCurveTo(-68 + t * 6, 24, -56, 62, -22 + fx * 0.6, 82);
    c.quadraticCurveTo(fx * 0.9, 90, 24 + fx * 0.8, 80);
    c.bezierCurveTo(52 + fx * 0.4, 66, 66 + t * 2, 46, 64 + t * 5, 8);
    c.bezierCurveTo(70 + t * 2, -8, 66, -30, 60, -46);
    c.bezierCurveTo(30, -84, -40, -82, -64 + t * 6, -30);
  };
  shape(c, LOOK.skin, LOOK.male ? jaw : face);
  c.save(); c.clip(); c.globalAlpha = 0.5; ell(c, -86 + t * 8, 20, 36, 100, LOOK.skinSh); c.globalAlpha = 1; c.restore();
  // ear
  if (t > 0.3) { ell(c, -48, 14, 13, 20, LOOK.skin); stroke(c, LOOK.skinSh, 4, () => { c.arc(-46, 14, 8, 1.6, 4.9); }); }
  const wide = o.wide ?? 0, lx = (o.look ?? 0) * 5, ly = (o.lookY ?? 0) * 5;
  for (const [ex, w] of [[-24 + fx, 1], [28 + fx, 1 - t * 0.24]]) {
    const ey = 4, hh = (LOOK.male ? 8.8 : 10.5) + wide * 4.5;
    if (o.blink) { stroke(c, LOOK.hair, 4.5, () => { c.moveTo(ex - 15 * w, ey + 1); c.quadraticCurveTo(ex, ey + 8, ex + 15 * w, ey + 1); }); continue; }
    c.save();
    c.beginPath(); c.moveTo(ex - 16 * w, ey); c.quadraticCurveTo(ex, ey - hh * 1.55, ex + 16 * w, ey - 1); c.quadraticCurveTo(ex, ey + hh * 1.25, ex - 16 * w, ey); c.closePath();
    c.fillStyle = '#fbf6f0'; c.fill(); c.clip();
    ell(c, ex + lx, ey - 1 + ly, 9.5 * w - wide, 10.5 - wide, '#4a2c22'); ell(c, ex + lx, ey - 1 + ly, 4.5 * w, 5, '#140c0a');
    if (!o.dead) ell(c, ex + lx + 3, ey - 5 + ly, 2.8, 2.8, '#fff');
    c.restore();
    stroke(c, LOOK.hair, LOOK.male ? 3 : 4.5, () => { c.moveTo(ex - 17 * w, ey); c.quadraticCurveTo(ex, ey - hh * 1.62, ex + 17 * w, ey - 2); });
  }
  const up = o.brow ?? 0;
  stroke(c, LOOK.hair, LOOK.male ? 7.5 : 5, () => {
    c.moveTo(-42 + fx, -23 - up * 5); c.quadraticCurveTo(-24 + fx, -31 - up * 12, -8 + fx, -25 - up * 14);
    c.moveTo(15 + fx, -25 - up * 14); c.quadraticCurveTo(29 + fx, -31 - up * 12, 42 + fx - t * 5, -23 - up * 5);
  });
  stroke(c, LOOK.skinSh, 3.5, () => { c.moveTo(3 + fx * 1.15, 6); c.quadraticCurveTo(5 + fx * 1.5, 24, 7 + fx * 1.5, 30); c.quadraticCurveTo(3 + fx * 1.3, 35, -3 + fx * 1.2, 32); });
  c.globalAlpha = LOOK.male ? 0.1 : 0.28; ell(c, -36 + fx, 31, 15, 9, '#e2655f'); ell(c, 40 + fx * 0.8, 31, 11, 9, '#e2655f'); c.globalAlpha = 1;
  const m = o.mouth ?? 0, mx = fx * 1.1, my = 54;
  if (o.grin) {   // wider than a face should allow
    const g = o.grin, rx = 14 + g * 30;
    shape(c, '#4a131c', () => { c.moveTo(mx - rx, my - 12 * g); c.quadraticCurveTo(mx, my + 6, mx + rx - 4, my - 12 * g); c.quadraticCurveTo(mx, my + 8 + 30 * g, mx - rx, my - 12 * g); });
    stroke(c, '#efe8da', 5, () => { c.moveTo(mx - rx + 9, my - 6 * g + 1); c.quadraticCurveTo(mx, my + 9, mx + rx - 13, my - 6 * g + 1); });
  }
  else if (m > 0.08) {
    const rx = 11, ry = 2 + m * 12;
    ell(c, mx, my + 2, rx, ry, '#6e2630'); stroke(c, LOOK.lip, 3, () => { c.ellipse(mx, my + 2, rx, ry, 0, 0, TAU); });
  }
  else if (LOOK.male) stroke(c, '#8a4a44', 4, () => { c.moveTo(mx - 15, my + 1); c.quadraticCurveTo(mx, my + 4, mx + 13, my); });
  else {
    shape(c, LOOK.lip, () => { c.moveTo(mx - 14, my); c.quadraticCurveTo(mx - 5, my - 6, mx, my - 2); c.quadraticCurveTo(mx + 5, my - 6, mx + 13, my - 1); c.quadraticCurveTo(mx, my + 11, mx - 14, my); });
    stroke(c, '#7d333b', 2, () => { c.moveTo(mx - 13, my); c.quadraticCurveTo(mx, my + 2, mx + 12, my - 1); });
  }
  if (o.old) stroke(c, LOOK.skinSh, 2.5, () => { c.moveTo(-18 + fx, -44); c.quadraticCurveTo(fx, -49, 20 + fx, -44); c.moveTo(-26 + fx, 36); c.quadraticCurveTo(-30 + fx, 52, -22 + fx, 62); c.moveTo(34 + fx, 36); c.quadraticCurveTo(38 + fx, 52, 30 + fx, 62); });
  if (LOOK.glasses) stroke(c, '#2b2b33', 3.5, () => { for (const x of [-24 + fx, 28 + fx]) { c.moveTo(x + 20, 3); c.ellipse(x, 3, 20, 17, 0, 0, TAU); } c.moveTo(-4 + fx, 2); c.lineTo(8 + fx, 2); c.moveTo(-44 + fx, 0); c.lineTo(-52, 6); });
  frontHair(c);
  capOn(c);
}

function frontHair(c) {
  if (LOOK.hairStyle === 'short') {
    shape(c, LOOK.hair, () => { c.moveTo(-72, 4); c.bezierCurveTo(-86, -70, -40, -104, 12, -96); c.bezierCurveTo(54, -94, 76, -70, 68, -34); c.bezierCurveTo(46, -56, 10, -62, -30, -52); c.quadraticCurveTo(-52, -34, -58, 8); });
    stroke(c, LOOK.hairHi, 5, () => { c.moveTo(-46, -66); c.quadraticCurveTo(-8, -92, 34, -80); });
    return;
  }
  // swept fringe and side lock
  shape(c, LOOK.hair, () => {
    c.moveTo(-82, 20); c.bezierCurveTo(-94, -64, -52, -102, 6, -100); c.bezierCurveTo(56, -98, 82, -70, 76, -22);
    c.bezierCurveTo(60, -50, 44, -58, 28, -60); c.bezierCurveTo(14, -36, -20, -28, -46, -28);
    c.bezierCurveTo(-40, -12, -46, 8, -54, 22); c.bezierCurveTo(-52, 46, -56, 66, -48, 80); c.quadraticCurveTo(-76, 76, -82, 20);
  });
  stroke(c, LOOK.hairHi, 7, () => { c.moveTo(-56, -62); c.quadraticCurveTo(-24, -90, 20, -84); });
  stroke(c, LOOK.hairHi, 2.5, () => { c.moveTo(24, -76); c.quadraticCurveTo(0, -46, -36, -38); c.moveTo(-62, -30); c.quadraticCurveTo(-70, 20, -62, 62); });
  if (LOOK.clip) stroke(c, LOOK.clip, 8, () => { c.moveTo(-62, -38); c.lineTo(-40, -52); });
}

function capOn(c) {
  if (!LOOK.cap) return;
  shape(c, LOOK.cap, () => { c.moveTo(-76, -42); c.bezierCurveTo(-78, -118, 76, -118, 74, -46); c.quadraticCurveTo(0, -66, -76, -42); });
  shape(c, LOOK.cap, () => { c.moveTo(20, -60); c.quadraticCurveTo(82, -64, 112, -40); c.quadraticCurveTo(70, -42, 20, -46); });
}

// A phone held in a hand: palm behind, the phone, then the fingers wrapped over it. at = middle of the phone.
function phone(c, at, rot = 0.2, far = false, grip = 14) {
  const skin = far ? LOOK.skinSh : LOOK.skin;
  c.save(); c.translate(at[0], at[1]); c.rotate(rot);
  const box = (x, y, w, h, r, fill) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  ell(c, -13, grip + 4, 13, 20, skin, -0.25);
  box(-15, -33, 30, 66, 8, '#aeb8c6'); box(-13.5, -31.5, 27, 63, 7, '#2c3444');   // back of the phone with a light rim
  box(-9, -26, 13, 17, 4, '#171c27'); ell(c, -2.5, -21, 3.4, 3.4, '#5d6b82'); ell(c, -2.5, -13.5, 3.4, 3.4, '#5d6b82');
  for (let i = 0; i < 3; i++) { const y = grip - 6 + i * 10.5; seg(c, [-17, y + 3], [5 - i * 1.5, y], 5.2, 4.4, skin); }
  stroke(c, LOOK.skinSh, 1.4, () => { for (let i = 0; i < 2; i++) { c.moveTo(-14, grip + 3 + i * 10.5); c.lineTo(3, grip + 0.5 + i * 10.5); } });
  c.restore();
}

/** Three ways to be on a call. elbow and wrist are offsets from the near shoulder S / the head H. */
function callPose(style, S, H) {
  if (style === 'B') return { elbow: [S[0] + 112, S[1] + 36], wrist: [H[0] + 80, H[1] + 70], at: [H[0] + 66, H[1] + 36], rot: 0.34, far: true };   // other ear: the face stays clear
  if (style === 'C') return { elbow: [S[0] + 6, S[1] + 96], wrist: [H[0] + 34, H[1] + 122], at: [H[0] + 62, H[1] + 100], rot: 1.2, far: false };   // held like a walkie-talkie
  return { elbow: [S[0] - 44, S[1] + 60], wrist: [H[0] - 58, H[1] + 70], at: [H[0] - 47, H[1] + 40], rot: -0.4, far: false };                       // to the near ear
}

/** pose: { flip (face -x), mode: 'sit' | 'walk' | 'stand' | 'back', phase, t, turn, tilt, blink, mouth, wide, brow, look, lookY,
 *          gesture (see gesturePose), gt (seconds since the gesture began), call: 'A' | 'B' | 'C' (how a call is held) } */
function draw(c, o) {
  c.clearRect(0, 0, CW, CH);
  const cx = 300, breathe = Math.sin((o.t ?? 0) * 2.2) * 2.5;
  const sit = o.mode === 'sit', walk = o.mode === 'walk';
  const ph = (o.phase ?? 0) * TAU;
  const hip = [sit ? 250 : cx, sit ? 770 : FEET - 432 + (walk ? -Math.abs(Math.cos(ph)) * 12 + 8 : 0)];
  const lean = sit ? 6 : walk ? 12 : 0;
  const gt = o.gt ?? 9, gk = ((x) => x * x * (3 - 2 * x))(Math.max(0, Math.min(1, gt / 0.4)));
  const bent = o.gesture === 'knees' ? gk : 0;   // doubled over, catching breath
  const neck = [hip[0] + lean + bent * 54, hip[1] - 250 + breathe + bent * 34];
  const sh = [neck[0] - 4, neck[1] + 42];
  const headAt = [neck[0] + 6, neck[1] - 92];
  const skirt = () => {
    if (!LOOK.skirt) return;
    const [hx, hy] = hip;
    shape(c, LOOK.pants, () => { c.moveTo(hx - 54, hy - 6); c.lineTo(hx + 54, hy - 6); if (sit) { c.lineTo(hx + 190, hy - 20); c.lineTo(hx + 180, hy + 40); c.lineTo(hx - 56, hy + 36); } else { c.lineTo(hx + 76, hy + 196); c.lineTo(hx - 76, hy + 196); } });
  };
  const G = (o.gesture && gesturePose(o.gesture, o.t ?? 0, [sh[0] - 18, sh[1] + 4], headAt)) || {};
  if (o.gesture === 'throw' || o.gesture === 'toss' || o.gesture === 'pocket') Object.assign(G, gesturePose(o.gesture, gt, [sh[0] - 18, sh[1] + 4], headAt));
  const tilt = (o.tilt ?? 0) + (G.tilt ?? 0) * gk;
  const t = o.t ?? 0;
  const drawHead = () => {
    c.save(); c.translate(neck[0], neck[1] - 6); c.rotate(tilt); c.translate(headAt[0] - neck[0], headAt[1] - neck[1] + 6);
    head(c, { ...o, old: LOOK.old, back: o.mode === 'back' }); c.restore();
  };

  if (o.mode === 'back') {
    leg(c, [hip[0] - 24, hip[1]], -0.03, 0, false); leg(c, [hip[0] + 24, hip[1]], 0.03, 0, false);
    skirt(); torso(c, hip, neck, true);
    arm(c, [neck[0] - 56, sh[1]], -0.12, -0.03, false);
    if (o.gesture === 'wave') limb(c, [neck[0] + 56, sh[1]], 0.12, 0.03, false, { to: [neck[0] + 150 + Math.sin(t * 9) * 26, sh[1] - 150], bend: 1, hand: 3.14 }, gk, t);
    else arm(c, [neck[0] + 56, sh[1]], 0.12, 0.03, false);
    if (o.headFront) {   // only the head turned round: a front face on a body that still faces away
      c.save(); c.translate(headAt[0], headAt[1]); c.rotate(o.tilt ?? 0); head(c, { ...o, back: false, old: LOOK.old, turn: o.turn ?? 0.15 }); c.restore();
    } else drawHead();
    return;
  }
  if (sit) {
    const swing = Math.sin((o.t ?? 0) * 3) * 0.05;
    const hug = o.gesture === 'hug', idle = o.phone === false || !!o.gesture;
    leg(c, [hip[0] + 6, hip[1] - 8], hug ? 2.25 : 1.5, hug ? 0.1 : 0.12 + swing, true);
    const call = G.call ? callPose(o.call, [sh[0] - 18, sh[1] + 4], headAt) : null;
    let held = null;
    if (call?.far) held = callArm(c, [sh[0] + 18, sh[1]], [0.2, 1.12], call, gk);
    else limb(c, [sh[0] + 18, sh[1]], 0.2, 1.12, true, G.far, gk, t);
    torso(c, hip, neck, false);
    if (o.pocketPhone) pocketPhone(c, neck, t);
    leg(c, hip, hug ? 2.3 : 1.55, hug ? 0.05 : 0.02, false);
    skirt();
    drawHead();
    if (call && !call.far) held = callArm(c, [sh[0] - 14, sh[1] + 4], [0.08, 1.05], call, gk);
    else {
      const w = limb(c, [sh[0] - 14, sh[1] + 4], idle ? 0.08 : 0.24, idle ? 1.05 : 1.82, false, G.near, gk, t);
      if (!idle) phone(c, [w[0] + 22, w[1] - 14], 0.34);
    }
    held?.();
    return;
  }
  const s = walk ? Math.sin(ph) : 0, k = walk ? Math.cos(ph) : 0;
  leg(c, [hip[0] + 8, hip[1]], -s * 0.42, -s * 0.42 - Math.max(0, -k) * 0.75, true);
  const call = G.call ? callPose(o.call, [sh[0] - 18, sh[1] + 4], headAt) : null;
  let held = null;
  if (call?.far) held = callArm(c, [sh[0] + 16, sh[1]], [s * 0.4, s * 0.4 + 0.2], call, gk);
  else limb(c, [sh[0] + 16, sh[1]], s * 0.4, s * 0.4 + 0.2, true, G.far, gk, t);
  leg(c, [hip[0] - 8, hip[1]], s * 0.42, s * 0.42 - Math.max(0, k) * 0.75, false);
  skirt();
  torso(c, hip, neck, false);
  if (o.pocketPhone) pocketPhone(c, neck, t);
  drawHead();
  if (call && !call.far) held = callArm(c, [sh[0] - 22, sh[1] + 4], [-s * 0.4 - 0.03, -s * 0.4 + 0.16], call, gk);
  else if (o.phone === true && !G.near) { const w = arm(c, [sh[0] - 22, sh[1] + 4], 0.42, 2.2, false, undefined, 128, 112, true); phone(c, [w[0] + 16, w[1] - 16], 0.26); }
  else limb(c, [sh[0] - 22, sh[1] + 4], -s * 0.4 - 0.03, -s * 0.4 + 0.16, false, G.near, gk, t);
  held?.();
}

export function makeActor(scene, look = {}) {
  const mine = { ...DEFAULT_LOOK, ...look };
  const canvas = document.createElement('canvas'); canvas.width = CW; canvas.height = CH;
  const ctx = canvas.getContext('2d');
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  // mostly self-lit so the drawn colours stay true, with a little scene light so it belongs to the room
  const mat = new THREE.MeshLambertMaterial({ map, color: '#6a6a72', emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.42, alphaTest: 0.5, side: THREE.DoubleSide });
  const geo = new THREE.PlaneGeometry(CW * PX, CH * PX);
  geo.translate(0, (FEET - CH / 2) * PX, 0);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.userData.depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.5, side: THREE.DoubleSide });
  scene.add(mesh);
  // soft contact shadow under the feet
  const sc = document.createElement('canvas'); sc.width = sc.height = 128;
  const g = sc.getContext('2d'), gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; scene.add(blob);
  return {
    mesh, blob,
    set(visible, x, z, pose, camera) {
      mesh.visible = blob.visible = visible;
      if (!visible) return;
      LOOK = mine; draw(ctx, pose); map.needsUpdate = true;
      mesh.scale.set(mine.height * mine.width * (pose.flip ? -1 : 1), mine.height, 1);
      mesh.position.set(x, pose.y ?? 0, z);
      mat.emissiveIntensity = pose.lit ?? 0.42;
      blob.visible = !pose.y;
      mesh.rotation.y = pose.mode === 'sit' ? 0 : Math.atan2(camera.position.x - x, camera.position.z - z);   // seated: stay parallel to the bench so it never cuts through the legs
      blob.position.set(x + (pose.mode === 'sit' ? 0.25 : 0), 0.012, z);
    },
  };
}
