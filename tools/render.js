// node render.js PROJECT stills OUTDIR 1.5,5,8   (seconds).  CLEAN=1 node render.js ... hides cards, subtitles and grain (for covers)
// node render.js PROJECT video OUT.mp4 [startFrame endFrame]
// node render.js PROJECT frames            -> prints the frame count
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const SKILL = path.resolve(__dirname, '..');
const [proj, mode, out, a, b] = process.argv.slice(2);
const PROJ = path.resolve(proj);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.ttf': 'font/ttf', '.png': 'image/png', '.jpg': 'image/jpeg' };

(async () => {
  const gpu = process.platform === 'darwin' ? 'metal' : 'default';
  const browser = await chromium.launch({ channel: 'chromium', args: [`--use-angle=${gpu}`, '--ignore-gpu-blocklist', '--enable-gpu'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  let failed = null;
  page.on('pageerror', (e) => { failed = e.message; console.error('page:', e.message); });
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('404')) console.error('console:', m.text()); });
  // files are served straight to the page (no network port): /ep/ is the project, everything else the skill
  await page.route('http://scene.local/**', (route) => {
    let rel = decodeURIComponent(new URL(route.request().url()).pathname).slice(1);
    const base = rel.startsWith('ep/') ? PROJ : SKILL;
    rel = rel.replace(/^ep\//, '');
    const file = path.resolve(base, rel);
    if (!file.startsWith(base + path.sep) || !fs.existsSync(file)) return route.fulfill({ status: 404 });
    route.fulfill({ body: fs.readFileSync(file), contentType: TYPES[path.extname(file)] || 'application/octet-stream' });
  });
  await page.goto('http://scene.local/engine/index.html');
  await page.waitForFunction(() => window.ready, null, { timeout: 60000 }).catch(() => { throw new Error(failed || 'page did not become ready'); });
  if (process.env.CLEAN) await page.addStyleTag({ content: '#cards,#sub,#mark,#grain{display:none!important}' });   // CLEAN=1: no cards, subtitles or grain (cover backgrounds)
  const fps = 30, total = Math.round((await page.evaluate(() => window.DUR)) * fps);
  const shot = async (t) => { await page.evaluate((x) => window.renderAt(x), t); if (failed) throw new Error(failed); return page.screenshot({ type: 'jpeg', quality: 94 }); };

  if (mode === 'frames') console.log(total);
  else if (mode === 'stills') {
    fs.mkdirSync(out, { recursive: true });
    for (const t of a.split(',').map(Number)) fs.writeFileSync(path.join(out, `still_${String(t).padStart(5, '0')}.jpg`), await shot(t));
  } else {
    const first = Number(a || 0), last = Number(b || total);
    const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let f = first; f < last; f++) {
      const buf = await shot(f / fps);
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    }
    ff.stdin.end();
    const code = await new Promise((r) => ff.on('close', r));
    if (code) throw new Error(`ffmpeg exited ${code}`);
  }
  await browser.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
