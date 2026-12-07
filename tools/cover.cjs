// cover.cjs - the 16:9 YouTube cover, flat 2D, drawn in code with the episode's own puppet.
//   node SKILL/tools/cover.cjs PROJECT [cover.json]   ->  PROJECT/final/thumbnail.jpg   (1920x1080)
// Background first:  node SKILL/tools/cover_frames.js PROJECT stills PROJECT/build/cover 36.5   (a real frame, no cards/subs/actors)
// See COVER.md for the recipe and cover.example.json for every option.
const path = require('path'), fs = require('fs');
const SKILL = path.resolve(__dirname, '..');
const { chromium } = require(path.join(SKILL, 'node_modules/playwright'));
const PROJ = path.resolve(process.argv[2] || '.');
const CFG_FILE = path.resolve(process.argv[3] || path.join(PROJ, 'cover.json'));
const cfg = JSON.parse(fs.readFileSync(CFG_FILE, 'utf8'));
const TYPES = { '.js': 'text/javascript', '.ttf': 'font/ttf', '.jpg': 'image/jpeg', '.png': 'image/png' };
const base = path.dirname(CFG_FILE);
const rel = (p) => path.resolve(PROJ, p);

// look: inline object in cover.json ("look"), or castFile (a cast.js exporting CAST, or the episode.js itself) + cast (the id)
if (!cfg.look && cfg.castFile) cfg.lookFrom = { file: cfg.castFile, key: cfg.cast };

async function paint(CFG) {
  const W = 1920, H = 1080, TAU = Math.PI * 2;
  await document.fonts.load('100px K'); await document.fonts.load('50px P');
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; document.body.append(cv);
  const c = cv.getContext('2d');
  const THREE = await import('three'), { makeActor } = await import('/engine/actor.js');
  let LOOK = CFG.look, CASTMAP = {};
  if (!LOOK) { const m = await import('/project/' + CFG.lookFrom.file); CASTMAP = (m.CAST || m.default?.cast || m.default); LOOK = CASTMAP[CFG.lookFrom.key]; }   // cast.js (export CAST) or episode.js (default.cast)
  const lin = (x0, y0, x1, y1, ...s) => { const g = c.createLinearGradient(x0, y0, x1, y1); s.forEach(([p, v]) => g.addColorStop(p, v)); return g; };
  const box = (x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
  const glow = (x, y, r, col) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); box(x - r, y - r, 2 * r, 2 * r, g); };
  const stroke = (col, w, fn) => { c.beginPath(); fn(); c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(); };

  // ---- background: a real frame of the episode, the story's place, bright enough to read and then darkened for the type
  const img = new Image(); img.src = '/project/' + CFG.bg; await img.decode();
  const z = CFG.zoom ?? 1.25, [fx0, fy0] = CFG.focus ?? [W / 2, H / 2], [fx1, fy1] = CFG.focusAt ?? [W / 2, H / 2];
  // the point (focus) of the source lands on focusAt; clamped so the picture always covers the canvas (no bare edge)
  const ox = Math.min(0, Math.max(W - W * z, fx1 - fx0 * z)), oy = Math.min(0, Math.max(H - H * z, fy1 - fy0 * z));
  c.filter = `brightness(${CFG.bright ?? 2.05}) saturate(1.05) blur(${CFG.blur ?? 1.5}px)`; c.drawImage(img, ox, oy, W * z, H * z); c.filter = 'none';
  // hide lettering in the background that would fight the title: paint the wall colour (sampled at from) over [x,y,w,h]
  for (const p of CFG.patches ?? []) {
    const [px, py, pw, ph] = p.rect, [sx, sy] = p.from, d = c.getImageData(sx, sy, 40, 40).data; let r = 0, g = 0, b = 0;
    for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
    const n = d.length / 4; c.filter = 'blur(7px)'; c.fillStyle = `rgb(${r / n | 0},${g / n | 0},${b / n | 0})`; c.fillRect(px, py, pw, ph); c.filter = 'none';
  }
  box(0, 0, W, H, CFG.tint ?? 'rgba(25,45,110,.16)');

  // ---- low-angle building (optional "lowAngle"): looking up at a mid-rise facade, verticals converge to a vanishing point above the picture
  if (CFG.lowAngle) {
    const B = CFG.lowAngle, VY = B.vy ?? -900, yb = B.base ?? 870, hw0 = B.half ?? 800, cols = B.cols ?? 7, rows = B.rows ?? 6, cx = 960;
    let sd = 7; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    const sky = lin(0, 0, 0, H, [0, '#0d0a22'], [0.5, '#2a1230'], [1, '#4a1620']); box(0, 0, W, H, sky); glow(cx, 120, 700, 'rgba(160,30,45,.35)');
    if (B.moon) { const [mx, my, mr] = B.moon; glow(mx, my, mr * 2.6, 'rgba(180,20,30,.28)'); c.fillStyle = lin(0, my - mr, 0, my + mr, [0, '#b8483a'], [1, '#6e1018']); c.beginPath(); c.arc(mx, my, mr, 0, TAU); c.fill(); c.fillStyle = 'rgba(80,0,10,.35)'; for (const [dx, dy, rr] of [[-.3, -.2, .22], [.25, .15, .17], [-.05, .4, .12]]) { c.beginPath(); c.arc(mx + dx * mr, my + dy * mr, rr * mr, 0, TAU); c.fill(); } }
    const Y = (t) => yb - (yb - (B.top ?? -40)) * ((1 - 1 / (1 + 1.4 * t)) / (1 - 1 / 2.4));       // height 0..1 -> screen y (compressed toward the top)
    const HW = (y) => hw0 * (y - VY) / (yb - VY);
    const P = (u, t) => { const y = Y(t); return [cx + u * HW(y), y]; };                                // u -1..1 across the facade
    const quad = (a, b, cc, d, f) => { c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.lineTo(...cc); c.lineTo(...d); c.closePath(); c.fillStyle = f; c.fill(); };
    // side wings (lower, darker) behind
    for (const sg of [-1, 1]) { const x0 = cx + sg * hw0 * 0.98, x1 = cx + sg * (hw0 + 640), y0 = yb, yT = B.wingTop ?? 330; quad([x0, y0], [x1, y0], [x1, yT + 90], [x0, yT], lin(0, yT, 0, y0, [0, '#2a1f36'], [1, '#3a2a3a'])); }
    // facade
    quad(P(-1, 0), P(1, 0), P(1, 1), P(-1, 1), lin(0, 0, 0, yb, ...(B.dark ? [[0, '#150f22'], [0.55, '#33222e'], [1, '#5a3a3c']] : [[0, '#352a44'], [0.5, '#5a4350'], [1, '#7a5a58']])));
    quad(P(-1, 0), P(-0.97, 0), P(-0.97, 1), P(-1, 1), 'rgba(0,0,0,.35)'); quad(P(0.97, 0), P(1, 0), P(1, 1), P(0.97, 1), 'rgba(0,0,0,.35)');
    // roof cornice
    quad([P(-1, 1)[0] - 40, P(-1, 1)[1]], [P(1, 1)[0] + 40, P(1, 1)[1]], [P(1, 1)[0] + 40, P(1, 1)[1] - 34], [P(-1, 1)[0] - 40, P(1, 1)[1] - 34], '#1c1424');
    // floor ledges and windows
    const lit = B.lit ?? [], red = B.red ?? [];
    for (let r = 0; r < rows; r++) {
      const t0 = 0.17 + r * (0.8 / rows), t1 = t0 + 0.8 / rows * 0.58;
      quad(P(-1, t0 - 0.025), P(1, t0 - 0.025), P(1, t0 - 0.012), P(-1, t0 - 0.012), 'rgba(15,10,22,.55)');
      for (let k = 0; k < cols; k++) {
        const u0 = -0.9 + k * (1.8 / cols) + 0.02, u1 = u0 + 1.8 / cols * 0.6, key = r + ',' + k;
        const isRed = red.some((q) => q[0] === r && q[1] === k), isLit = isRed || lit.some((q) => q[0] === r && q[1] === k);
        const f = isRed ? lin(0, P(0, t1)[1], 0, P(0, t0)[1], [0, '#ff6a4d'], [1, '#8c1218']) : isLit ? lin(0, P(0, t1)[1], 0, P(0, t0)[1], [0, '#ffe7a6'], [1, '#c98a3a']) : lin(0, P(0, t1)[1], 0, P(0, t0)[1], [0, '#0a0814'], [1, '#1c1630']);
        if (isLit) { const g = P((u0 + u1) / 2, (t0 + t1) / 2); glow(g[0], g[1], 90, isRed ? 'rgba(255,40,35,.5)' : 'rgba(255,190,100,.3)'); }
        quad(P(u0, t0), P(u1, t0), P(u1, t1), P(u0, t1), f);
        stroke('rgba(20,12,16,.8)', 3, () => { const a = P((u0 + u1) / 2, t0), b = P((u0 + u1) / 2, t1); c.moveTo(...a); c.lineTo(...b); });
        stroke('rgba(20,12,16,.6)', 3, () => { const a = P(u0, (t0 + t1) / 2), b = P(u1, (t0 + t1) / 2); c.moveTo(...a); c.lineTo(...b); });
      }
    }
    // facade detail: pilasters, sills, stains, cracks, curtains, air-con boxes, rain pipes
    for (let k = 0; k <= cols; k++) { const u = -0.9 + k * (1.8 / cols) - 0.02; quad(P(u - 0.018, 0.17), P(u + 0.018, 0.17), P(u + 0.018, 0.985), P(u - 0.018, 0.985), 'rgba(255,235,210,.07)'); }
    for (let r = 0; r < rows; r++) {
      const t0 = 0.17 + r * (0.8 / rows), t1 = t0 + 0.8 / rows * 0.58;
      for (let k = 0; k < cols; k++) {
        const u0 = -0.9 + k * (1.8 / cols) + 0.02, u1 = u0 + 1.8 / cols * 0.6, um = (u0 + u1) / 2;
        quad(P(u0 - 0.02, t0 - 0.014), P(u1 + 0.02, t0 - 0.014), P(u1 + 0.02, t0), P(u0 - 0.02, t0), 'rgba(235,215,200,.32)');   // sill
        const q = rnd();
        if (q < 0.38) { const a = P(um, t0 - 0.016), b = P(um + 0.02, t0 - 0.2); const g = c.createLinearGradient(0, a[1], 0, b[1]); g.addColorStop(0, 'rgba(8,5,12,.55)'); g.addColorStop(1, 'rgba(8,5,12,0)'); quad([a[0] - 9, a[1]], [a[0] + 9, a[1]], [b[0] + 14, b[1]], [b[0] - 14, b[1]], g); }   // rain stain
        else if (q < 0.55) { const a = P(u1 + 0.03, t0 + 0.01), b = P(u1 + 0.1, t0 + 0.05); quad(a, [b[0], a[1]], [b[0], P(0, t0 + 0.07)[1]], [a[0], P(0, t0 + 0.07)[1]], '#3b3340'); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 2; c.strokeRect(a[0], P(0, t0 + 0.07)[1], b[0] - a[0], a[1] - P(0, t0 + 0.07)[1]); }   // air-con box
        else if (q < 0.72) { const a = P(u0, t1), b = P(u0 + (u1 - u0) * 0.45, t0); quad(a, [b[0], a[1]], [b[0], b[1]], [a[0], b[1]], 'rgba(200,190,170,.5)'); }   // half-drawn curtain
      }
    }
    for (let i = 0; i < 5; i++) { const u = -0.88 + rnd() * 1.76, t = 0.2 + rnd() * 0.6, a = P(u, t); stroke('rgba(10,6,12,.55)', 3, () => { c.moveTo(a[0], a[1]); c.lineTo(a[0] + 18, a[1] - 30); c.lineTo(a[0] + 4, a[1] - 60); c.lineTo(a[0] + 22, a[1] - 96); }); }   // cracks
    for (const u of [-0.96, 0.96]) quad(P(u - 0.012, 0), P(u + 0.012, 0), P(u + 0.012, 0.98), P(u - 0.012, 0.98), '#241a2c');   // rain pipes
    if (B.dark) {
      c.save(); c.shadowColor = '#ff2a2a'; c.shadowBlur = 40; for (const sg of [-1, 1]) stroke('rgba(255,60,50,.8)', 5, () => { const a = P(sg, 0), b = P(sg, 1); c.moveTo(...a); c.lineTo(...b); }); c.restore();
      for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {   // shattered glass in some dark windows
        const isL = lit.some((q) => q[0] === r && q[1] === k) || red.some((q) => q[0] === r && q[1] === k); if (isL || rnd() > 0.3) continue;
        const t0 = 0.17 + r * (0.8 / rows), t1 = t0 + 0.8 / rows * 0.58, u0 = -0.9 + k * (1.8 / cols) + 0.02, u1 = u0 + 1.8 / cols * 0.6, o = P((u0 + u1) / 2 + (rnd() - 0.5) * 0.02, (t0 + t1) / 2);
        c.strokeStyle = 'rgba(210,225,240,.5)'; c.lineWidth = 2; c.beginPath(); for (let a = 0; a < 7; a++) { const an = a * 0.9 + rnd(), L = 20 + rnd() * 38; c.moveTo(o[0], o[1]); c.lineTo(o[0] + Math.cos(an) * L, o[1] + Math.sin(an) * L * 0.8); } c.stroke();
      }
      for (const [rr, kk] of red) {   // dripping dark red from the red windows
        const t0 = 0.17 + rr * (0.8 / rows), u0 = -0.9 + kk * (1.8 / cols) + 0.02, a = P(u0 + 0.9 / cols * 0.6, t0);
        for (const dx of [-24, -4, 16]) { const g = c.createLinearGradient(0, a[1], 0, a[1] + 160); g.addColorStop(0, 'rgba(150,10,20,.85)'); g.addColorStop(1, 'rgba(150,10,20,0)'); c.fillStyle = g; c.fillRect(a[0] + dx, a[1], 6, 90 + rnd() * 90); }
      }
    }
    // roof: parapet, water tank, antenna with a red warning light
    { const a = P(-1, 1), b = P(1, 1), ty = a[1]; quad([a[0] - 30, ty - 36], [b[0] + 30, ty - 36], [b[0] + 30, ty - 10], [a[0] - 30, ty - 10], '#241a2c');
      box(b[0] - 330, ty - 150, 130, 118, '#2b2230'); box(b[0] - 340, ty - 164, 150, 18, '#1a131f'); stroke('#1a131f', 5, () => { c.moveTo(a[0] + 190, ty - 36); c.lineTo(a[0] + 190, ty - 230); }); stroke('#1a131f', 4, () => { c.moveTo(a[0] + 160, ty - 190); c.lineTo(a[0] + 220, ty - 190); });
      glow(a[0] + 190, ty - 232, 70, 'rgba(255,40,40,.8)'); c.fillStyle = '#ff6a5a'; c.beginPath(); c.arc(a[0] + 190, ty - 232, 8, 0, TAU); c.fill(); }
    // entrance and sign
    quad(P(-0.16, 0), P(0.16, 0), P(0.16, 0.13), P(-0.16, 0.13), '#150d12'); quad(P(-0.13, 0), P(-0.01, 0), P(-0.01, 0.115), P(-0.13, 0.115), 'rgba(120,150,150,.22)'); quad(P(0.01, 0), P(0.13, 0), P(0.13, 0.115), P(0.01, 0.115), 'rgba(120,150,150,.22)'); glow(P(0, 0.05)[0], P(0, 0.05)[1], B.dark ? 260 : 140, B.dark ? 'rgba(255,40,30,.5)' : 'rgba(120,200,180,.18)');
    for (let i = 0; i < 4; i++) quad(P(-0.2 - i * 0.012, -0.001 * i), P(0.2 + i * 0.012, -0.001 * i), P(0.2 + i * 0.012, 0.012 - 0.001 * i), P(-0.2 - i * 0.012, 0.012 - 0.001 * i), 'rgba(200,185,190,' + (0.18 - i * 0.03) + ')');
    for (const u of [-0.28, 0.28]) quad(P(u - 0.02, 0), P(u + 0.02, 0), P(u + 0.02, 0.135), P(u - 0.02, 0.135), '#2a2030'); quad(P(-0.3, 0.135), P(0.3, 0.135), P(0.3, 0.165), P(-0.3, 0.165), '#102a28');
    c.save(); c.fillStyle = '#d8e8e0'; c.font = '26px P'; c.textAlign = 'center'; const sg = P(0, 0.15); c.fillText(B.sign ?? 'อาคารเรียนรวม ๙', sg[0], sg[1] + 3); c.restore();
    if (B.dead) for (const [bx, by, dir, len] of [[90, 900, 1, 520], [1850, 900, -1, 560], [330, 900, 1, 300], [1620, 900, -1, 320]]) {
      c.strokeStyle = '#07050b'; c.lineCap = 'round'; const br = (x, y, an, l, w, d) => { if (d > 5 || l < 14) return; const x2 = x + Math.cos(an) * l, y2 = y + Math.sin(an) * l; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke(); br(x2, y2, an - 0.5 - rnd() * 0.3, l * 0.72, w * 0.68, d + 1); br(x2, y2, an + 0.45 + rnd() * 0.3, l * 0.7, w * 0.64, d + 1); };
      br(bx, by, -Math.PI / 2 + dir * 0.12, len * 0.55, 30, 0);
    }
    for (const [tx, ty, tr_] of B.dead ? [] : (B.trees ?? [[120, 640, 260], [1830, 620, 280], [-40, 520, 200], [1960, 480, 220]])) { c.fillStyle = '#0d0a14'; c.beginPath(); c.arc(tx, ty, tr_, 0, TAU); c.arc(tx + tr_ * 0.5, ty + 60, tr_ * 0.8, 0, TAU); c.arc(tx - tr_ * 0.5, ty + 70, tr_ * 0.75, 0, TAU); c.fill(); box(tx - 14, ty, 28, 440, '#0d0a14'); }
    for (const [wy0, wy1] of [[300, 360], [380, 450]]) stroke('rgba(8,5,12,.75)', 3, () => { c.moveTo(0, wy0); c.quadraticCurveTo(960, wy0 + 120, W, wy1); });   // wires
    for (const [bx, by, bk] of [[1180, 160, 1], [1260, 110, 0.7], [700, 90, 0.8]]) { c.fillStyle = '#07050b'; c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(bx + 20 * bk, by - 22 * bk, bx + 50 * bk, by); c.quadraticCurveTo(bx + 24 * bk, by - 8 * bk, bx, by); c.moveTo(bx, by); c.quadraticCurveTo(bx - 20 * bk, by - 22 * bk, bx - 50 * bk, by); c.quadraticCurveTo(bx - 24 * bk, by - 8 * bk, bx, by); c.fill(); }   // crows
    // lamp posts and low fog
    for (const lx of B.lamps ?? [330, 1590]) { box(lx - 5, yb - 230, 10, 330, '#150f18'); glow(lx, yb - 240, 150, 'rgba(255,215,140,.55)'); c.fillStyle = '#fff4d0'; c.beginPath(); c.arc(lx, yb - 240, 20, 0, TAU); c.fill(); }
    box(0, yb, W, H - yb, lin(0, yb, 0, H, [0, '#1d1522'], [1, '#0b0810']));
    for (let i = 0; i < 6; i++) glow(200 + i * 320, yb + 10, 420, 'rgba(190,205,225,.16)'); if (B.dark) for (let i = 0; i < 9; i++) glow(i * 240, yb - 40 - (i % 3) * 50, 360, i % 2 ? 'rgba(230,200,205,.2)' : 'rgba(170,190,215,.2)');
  }

  // ---- the clue: one lit window with a figure standing in it (optional; size is in source pixels)
  if (CFG.litWindow) {
    const wx = ox + fx0 * z, wy = oy + fy0 * z, ww = CFG.litWindow.w * z, wh = CFG.litWindow.h * z;
    glow(wx + ww / 2, wy + wh / 2, 300, 'rgba(235,40,35,.6)');
    box(wx, wy, ww, wh, lin(0, wy, 0, wy + wh, [0, '#ff6a4d'], [1, '#8c1218']));
    c.fillStyle = '#0c0508'; c.beginPath(); c.ellipse(wx + ww * 0.53, wy + wh * 0.4, ww * 0.2, wh * 0.2, 0.18, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(wx + ww * 0.16, wy + wh); c.bezierCurveTo(wx + ww * 0.19, wy + wh * 0.53, wx + ww * 0.84, wy + wh * 0.52, wx + ww * 0.85, wy + wh); c.fill();
    for (const ex of [56, 78]) { c.fillStyle = '#fff'; c.beginPath(); c.arc(wx + ex / 124 * ww, wy + (58 + (ex > 60 ? 4 : 0)) / 154 * wh, 5, 0, TAU); c.fill(); }
    box(wx + ww / 2 - 3, wy, 6, wh, '#2b1512'); box(wx, wy + wh / 2 - 3, ww, 6, 'rgba(43,21,18,.7)');
  }

  // ---- scarier building (optional): pale figures standing in dark windows ("ghosts": [[x, y, w, h, 'red'|'pale']], screen px), low fog, blood-red wash
  for (const [gx, gy, gw, gh, gc] of CFG.ghosts ?? []) {
    if (gc === 'eye' || gc === 'mouth') {   // plain lit window (no figure): lit windows can draw a face on the building
      const col = gc === 'eye' ? ['#ff5a3c', '#a3101a', 'rgba(255,50,40,.6)'] : ['#ffe9a8', '#c98f3a', 'rgba(255,200,110,.45)'];
      glow(gx + gw / 2, gy + gh / 2, gw * 1.8, col[2]); box(gx, gy, gw, gh, lin(0, gy, 0, gy + gh, [0, col[0]], [1, col[1]]));
      box(gx + gw / 2 - 2, gy, 4, gh, '#2b1512'); box(gx, gy + gh / 2 - 2, gw, 4, 'rgba(43,21,18,.7)'); continue;
    }
    const red = gc !== 'pale'; glow(gx + gw / 2, gy + gh / 2, gw * 2.4, red ? 'rgba(235,40,35,.45)' : 'rgba(190,220,255,.3)');
    box(gx, gy, gw, gh, lin(0, gy, 0, gy + gh, [0, red ? '#d8452f' : '#cfe0ea'], [1, red ? '#6e0f16' : '#7d909c']));
    c.fillStyle = '#0a0709'; c.beginPath(); c.ellipse(gx + gw * 0.5, gy + gh * 0.42, gw * 0.19, gh * 0.19, 0, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(gx + gw * 0.12, gy + gh); c.bezierCurveTo(gx + gw * 0.15, gy + gh * 0.56, gx + gw * 0.85, gy + gh * 0.56, gx + gw * 0.88, gy + gh); c.fill();
    for (const ex of [0.43, 0.58]) { c.fillStyle = '#fff'; c.beginPath(); c.arc(gx + gw * ex, gy + gh * 0.42, gw * 0.045, 0, TAU); c.fill(); }
    box(gx + gw / 2 - 2, gy, 4, gh, '#1c0e0d'); box(gx, gy + gh / 2 - 2, gw, 4, 'rgba(28,14,13,.7)');
  }
  if (CFG.wash) box(0, 0, W, H, CFG.wash);
  if (CFG.fog) { const f = CFG.fog; for (let i = 0; i < 5; i++) glow(f.x ?? 960 + (i - 2) * 420, f.y ?? 820, 520, `rgba(200,215,230,${f.a ?? 0.16})`); }

  // ---- the puppet, drawn on its own 640x1024 canvas at 4x. extra(ctx) paints in puppet units (head centre about 306,227; faces +x)
  const layer = (w, h) => { const l = document.createElement('canvas'); l.width = w; l.height = h; return [l, l.getContext('2d')]; };
  const puppet = (look, pose, extra) => {
    const S = 4, a = makeActor(new THREE.Scene(), look), p = a.mesh.material.map.image, x = p.getContext('2d');
    p.width = 640 * S; p.height = 1024 * S; x.setTransform(S, 0, 0, S, 0, 0);
    a.set(true, 0, 0, { t: 1.3, gt: 2, mode: 'stand', phone: false, ...pose }, { position: { x: 0, z: 5 } });
    extra?.(x);
    return p;
  };
  // soft light and a coloured rim light, then place it: head centre lands on (sx, sy), k screen pixels per puppet unit
  const place = (p, sx, sy, k, o = {}) => {
    const S = 4, [l, x] = layer(p.width, p.height); x.drawImage(p, 0, 0); x.globalCompositeOperation = 'source-atop'; x.setTransform(S, 0, 0, S, 0, 0);
    const side = x.createRadialGradient(330, 215, 30, 300, 260, 250); side.addColorStop(0, 'rgba(255,225,190,.08)'); side.addColorStop(0.4, 'rgba(0,0,0,0)'); side.addColorStop(1, o.shade ?? 'rgba(10,8,24,.62)');
    x.fillStyle = side; x.fillRect(0, 0, 640, 1024);
    for (const [col, dx, dy] of o.rim ?? []) {
      const [r, y] = layer(p.width, p.height); y.drawImage(p, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = col; y.fillRect(0, 0, p.width, p.height);
      y.globalCompositeOperation = 'destination-out'; y.drawImage(p, dx * S, dy * S);
      x.setTransform(1, 0, 0, 1, 0, 0); x.filter = 'blur(5px)'; x.drawImage(r, 0, 0); x.filter = 'none';
    }
    c.save(); c.translate(sx, sy); c.scale((o.flip ? -k : k) / S, k / S); c.translate(-306 * S, -226 * S);
    c.shadowColor = o.halo ?? 'rgba(0,0,0,.75)'; c.shadowBlur = 55; c.drawImage(l, 0, 0); c.restore();
  };
  // fear: the clip's own eyes and brows pushed further (turn / wide / brow / look); only a trembling open mouth, a pale tint and under-eye lines are added.
  // Do NOT repaint the eyes or brows: a painted face stops matching the episode.
  const scared = (x, sk = LOOK.skin) => {
    const fx = 0.35 * 20, mx = fx * 1.1;
    x.save(); x.translate(306, 226.7); x.lineCap = x.lineJoin = 'round';
    x.save(); x.globalCompositeOperation = 'source-atop';
    const g = x.createLinearGradient(0, -40, 0, 34); g.addColorStop(0, 'rgba(60,70,150,0)'); g.addColorStop(0.25, 'rgba(60,70,150,.2)'); g.addColorStop(1, 'rgba(60,70,150,0)');
    x.fillStyle = g; x.beginPath(); x.ellipse(fx * 0.4, -8, 62, 60, 0, 0, TAU); x.fill(); x.restore();
    const mouth = () => { x.moveTo(mx - 19, 63); x.bezierCurveTo(mx - 15, 42, mx + 14, 42, mx + 19, 62); x.quadraticCurveTo(mx + 13, 77, mx + 5, 73); x.quadraticCurveTo(mx - 2, 69, mx - 9, 75); x.quadraticCurveTo(mx - 20, 78, mx - 19, 63); };
    x.fillStyle = sk; x.beginPath(); x.ellipse(mx, 56, 22, 9, 0, 0, TAU); x.fill();
    x.beginPath(); mouth(); x.fillStyle = '#6e2630'; x.fill();
    x.save(); x.beginPath(); mouth(); x.clip(); x.fillStyle = '#efe8da'; x.fillRect(mx - 22, 42, 44, 12); x.fillStyle = '#a8505a'; x.beginPath(); x.ellipse(mx + 1, 76, 13, 8, 0, 0, TAU); x.fill(); x.restore();
    x.beginPath(); mouth(); x.strokeStyle = '#8a4a44'; x.lineWidth = 3; x.stroke();
    x.strokeStyle = 'rgba(120,60,60,.5)'; x.lineWidth = 2; x.beginPath();
    for (const ex of [-24, 28]) { x.moveTo(ex + fx - 13, 23); x.quadraticCurveTo(ex + fx, 29, ex + fx + 12, 22); }
    x.stroke(); x.restore();
  };
  // extra people behind the lead (optional): "extras": [{cast, at:[x,y,k], flip, pose, mouth}] - frightened, smaller, darker
  for (const e of CFG.extras ?? []) {
    const lk = CASTMAP[e.cast]; if (!lk) continue;
    const pp = puppet(lk, { turn: 0.35, wide: 3, brow: 1.4, look: e.flip ? -1.3 : 1.3, lookY: 0.2, ...e.pose }, e.mouth === false ? null : (x) => scared(x, lk.skin));
    place(pp, e.at[0], e.at[1], e.at[2], { flip: !!e.flip, shade: e.shade ?? 'rgba(10,8,30,.78)', halo: 'rgba(0,0,0,.9)', rim: [['rgba(255,70,55,.7)', e.flip ? -3 : 3, 0]] });
  }
  const A = CFG.actor, mood = A.mood ?? 'scared';
  const pose = mood === 'scared' ? { turn: 0.35, wide: 3, brow: 1.4, look: 1.3, lookY: 0.2, ...A.pose } : { ...A.pose };
  const [AX, AY, AK] = A.at, FLIP = !!A.flip;
  const pup = puppet(LOOK, pose, mood === 'scared' && A.mouth !== false ? scared : null);
  glow(AX, AY, 640, 'rgba(80,120,230,.22)');
  place(pup, AX, AY, AK, { flip: FLIP, shade: 'rgba(14,16,52,.72)', halo: 'rgba(0,0,0,.85)', rim: [[A.rim ?? 'rgba(255,70,55,.85)', FLIP ? -3 : 3, 0]] });
  // a little sweat on the skin (three small beads with wet trails; big cartoon drops were rejected)
  const drop = (x, y, k) => { c.save(); c.translate(x, y); c.scale(k, k); c.beginPath(); c.moveTo(0, -34); c.bezierCurveTo(12, -12, 24, 2, 22, 14); c.bezierCurveTo(18, 42, -18, 42, -22, 14); c.bezierCurveTo(-24, 2, -12, -12, 0, -34); c.fillStyle = lin(-20, -30, 20, 40, [0, '#e8f8ff'], [1, '#6fb6e8']); c.fill(); c.strokeStyle = 'rgba(20,50,80,.5)'; c.lineWidth = 2.5; c.stroke(); c.beginPath(); c.ellipse(-8, 12, 5, 10, 0.4, 0, TAU); c.fillStyle = '#fff'; c.fill(); c.restore(); };
  if (A.sweat !== false && mood === 'scared') for (const [dx, dy, kk] of [[110, -153, 0.62], [-218, -25, 0.55], [168, 157, 0.46]]) {
    const f = AK / 3.9, x = AX + (FLIP ? 1 : -1) * dx * f, y = AY + dy * f, k = kk * Math.max(0.8, f);
    stroke('rgba(215,240,255,.4)', 11 * k, () => { c.moveTo(x - 3 * k, y - 100 * k); c.quadraticCurveTo(x + 5 * k, y - 64 * k, x, y - 32 * k); });
    c.save(); c.globalAlpha = 0.93; drop(x, y, k); c.restore();
  }

  // ---- darkness where the type goes: light (about 70%) and short, so the place still shows
  const T = CFG.text, BOT = T.side === 'bottom', X = BOT ? 960 : (T.x ?? (T.side === 'left' ? 90 : 900));
  if (T.side === 'left') box(0, 0, X + 820, H, lin(X + 820, 0, X + 370, 0, [0, 'rgba(0,0,0,0)'], [1, `rgba(0,0,0,${T.dark ?? 0.72})`]));
  else if (BOT) box(0, T.dy ?? 560, W, H - (T.dy ?? 560), lin(0, T.dy ?? 560, 0, H - 120, [0, 'rgba(0,0,0,0)'], [1, `rgba(0,0,0,${T.dark ?? 0.78})`]));
  else box(X - 100, 0, W - X + 100, H, lin(X - 100, 0, X + 350, 0, [0, 'rgba(0,0,0,0)'], [1, `rgba(0,0,0,${T.dark ?? 0.72})`]));
  const vg = c.createRadialGradient(960, 520, 560, 960, 540, 1250); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,0,0,${CFG.vig ?? 0.7})`); box(0, 0, W, H, vg);

  // ---- type: at most 2 lines. line 1 white (Kanit-Bold), line 2 bigger, white with a red glow. Never solid red letters.
  const maxW = BOT ? 1760 : W - X - 50, AL = BOT ? 'center' : 'left';
  const fit = (text, size, fam) => { c.font = `${size}px ${fam}`; const w = c.measureText(text).width; return w > maxW ? Math.floor(size * maxW / w) : size; };
  const type = (text, x, y, size, fill) => {
    c.font = `${size}px K`; c.textAlign = AL; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
    c.save(); c.shadowColor = '#000'; c.shadowBlur = 30; c.shadowOffsetY = 12; c.strokeStyle = '#0b0608'; c.lineWidth = size * 0.13; c.strokeText(text, x, y); c.restore();
    c.fillStyle = fill; c.fillText(text, x, y);
  };
  const lit = (text, x, y, size) => {
    c.font = `${size}px K`; c.textAlign = AL; c.textBaseline = 'alphabetic'; c.fillStyle = '#fdf1f1';
    for (const [col, blur, dy] of [['#000', 18, 8], ['#a80f1a', 70, 0], ['#e0202c', 34, 0], ['#e0202c', 14, 0], ['#e0202c', 8, 0]]) { c.save(); c.shadowColor = col; c.shadowBlur = blur; c.shadowOffsetY = dy; c.fillText(text, x, y); c.restore(); }
    c.fillText(text, x, y);
  };
  const strip = (text, x, y, size, bgc, fg) => {
    c.font = `${size}px P`; c.textAlign = 'left'; const w = c.measureText(text).width + size; if (BOT) x = X - w / 2;
    c.save(); c.shadowColor = 'rgba(0,0,0,.7)'; c.shadowBlur = 22; c.shadowOffsetY = 8; c.beginPath(); c.roundRect(x, y, w, size * 1.62, 12); c.fillStyle = bgc; c.fill(); c.restore();
    c.fillStyle = fg; c.textBaseline = 'middle'; c.fillText(text, x + size / 2, y + size * 0.84);
  };
  const quote = (text, x, y, size) => { c.save(); c.font = `${size}px P`; c.textAlign = AL; c.textBaseline = 'alphabetic'; c.fillStyle = '#e9e1dc'; c.shadowColor = '#000'; c.shadowBlur = 10; c.shadowOffsetY = 3; c.fillText(text, x, y); c.restore(); };
  if (T.tag) strip(T.tag, X - 6, 36, 44, '#ffd23f', '#1a1208');
  const s1 = fit(T.line1, T.size1 ?? 150, 'K'), s2 = fit(T.line2, T.size2 ?? 185, 'K');
  type(T.line1, X, T.y1 ?? 430, s1, '#fff'); lit(T.line2, X, T.y2 ?? 660, s2);
  if (T.quote) quote(T.quote, X + 4, T.yq ?? 790, fit(T.quote, 50, 'P'));

  // light film grain so the flat colours do not band
  const im = c.getImageData(0, 0, W, H), d = im.data; let s = 9;
  for (let i = 0; i < d.length; i += 4) { s = (s * 16807) % 2147483647; const n = (s / 2147483647 - 0.5) * 9; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  c.putImageData(im, 0, 0);
}

(async () => {
  const browser = await chromium.launch({ channel: 'chromium', args: [`--use-angle=${process.platform === 'darwin' ? 'metal' : 'default'}`, '--ignore-gpu-blocklist', '--enable-gpu'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on('pageerror', (e) => console.error('page:', e.message));
  await page.route('http://scene.local/**', (route) => {
    const r = decodeURIComponent(new URL(route.request().url()).pathname).slice(1);
    if (r === 'p.html') return route.fulfill({ contentType: 'text/html', body: `<meta charset=utf-8><style>@font-face{font-family:K;src:url(/engine/fonts/Kanit-Bold.ttf)}@font-face{font-family:P;src:url(/engine/fonts/Prompt-SemiBold.ttf)}body{margin:0}</style><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script><body>` });
    const file = r.startsWith('project/') ? rel(r.slice(8)) : path.join(SKILL, r);
    if (!fs.existsSync(file)) return route.fulfill({ status: 404 });
    route.fulfill({ body: fs.readFileSync(file), contentType: TYPES[path.extname(file)] });
  });
  await page.goto('http://scene.local/p.html');
  await page.evaluate(paint, cfg);
  const out = rel(cfg.out ?? 'final/thumbnail.jpg'); fs.mkdirSync(path.dirname(out), { recursive: true });
  await page.screenshot({ path: out, type: 'jpeg', quality: 92 });
  await browser.close();
  console.log(out);
})();
