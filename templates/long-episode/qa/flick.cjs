// flicker scan: node build/flick.cjs [set...]  -> several runs of 3 neighbouring frames per shot, no grain/text
const path = require('path'), fs = require('fs');
const SKILL = path.resolve(process.env.HOME, '.claude/skills/story3d-cartoon');
const { chromium } = require(path.join(SKILL, 'node_modules/playwright'));
const PROJ = path.resolve('.');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.ttf': 'font/ttf', '.png': 'image/png', '.jpg': 'image/jpeg' };
(async () => {
  const ep = (await import(path.join(PROJ, 'build/ep_m.mjs'))).default, want = process.argv.slice(2);
  const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on('pageerror', (e) => console.error('page:', e.message));
  await page.route('http://scene.local/**', (route) => {
    let rel = decodeURIComponent(new URL(route.request().url()).pathname).slice(1);
    const base = rel.startsWith('ep/') ? PROJ : SKILL; rel = rel.replace(/^ep\//, '');
    const file = path.resolve(base, rel);
    if (!fs.existsSync(file)) return route.fulfill({ status: 404 });
    let body = fs.readFileSync(file);
    const v = process.env.FK || '';
    if (file.endsWith('engine/main.js') && v) { let src = String(body);
      if (v === 'nobokeh') src = src.replace('composer.addPass(bokeh);', '');
      if (v === 'nobloom') src = src.replace(/composer\.addPass\(new UnrealBloomPass.*\n/, '');
      if (v.startsWith('ss')) { const k = Number(v.slice(2)); src = src.replace('renderer.setSize(W, H);', `renderer.setSize(W * ${k}, H * ${k}, false); renderer.domElement.style.width = '1920px'; renderer.domElement.style.height = '1080px';`).replace('new THREE.WebGLRenderTarget(W, H,', `new THREE.WebGLRenderTarget(W * ${k}, H * ${k},`); }
      body = src; }
    route.fulfill({ body, contentType: TYPES[path.extname(file)] || 'application/octet-stream' });
  });
  await page.goto('http://scene.local/engine/index.html');
  await page.waitForFunction(() => window.ready, null, { timeout: 60000 });
  await page.addStyleTag({ content: '#grain,#sub,#cards,#mark{display:none!important}' });
  fs.rmSync('build/fk', { recursive: true, force: true }); fs.mkdirSync('build/fk');
  const index = [];
  for (const [i, s] of ep.shots.entries()) {
    if (want.length && !want.includes(s.set)) continue;
    const f0 = Math.ceil(s.s * 30), f1 = Math.floor(s.e * 30) - 1;
    for (const [j, u] of [0.2, 0.5, 0.8].entries()) {
      const f = Math.min(f1 - 2, Math.max(f0, Math.round(f0 + (f1 - f0) * u)));
      for (let k = 0; k < 3; k++) { await page.evaluate((t) => window.renderAt(t), (f + k) / 30); fs.writeFileSync(`build/fk/${i}_${j}_${k}.jpg`, await page.screenshot({ type: 'jpeg', quality: 95 })); }
    }
    index.push({ i, set: s.set, s: s.s, e: s.e });
  }
  fs.writeFileSync('build/fk/index.json', JSON.stringify(index));
  console.log(index.length, 'shots');
  await browser.close();
})();
