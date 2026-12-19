// Render stage/index.html frame by frame with headless Chromium.
//
//   node tools/render.js [outdir] [--gpu] [--jobs N] [--fps 24] [--start s] [--end s] [--times a,b,c]
//
//   --gpu      use the real graphics card (Windows/Linux desktop with NVIDIA/AMD/Intel GPU).
//              Without it Chromium renders on the CPU with SwiftShader (works on any VPS, ~20x slower).
//   --jobs N   run N browser processes in parallel (each renders every N-th frame). CPU: 3 on a 2-core box,
//              GPU: 2-4 is usually best (the bottleneck becomes JPEG encoding, not the GPU).
//   --times    render only these timestamps as PNG stills (for checking shots), e.g. --times 1.5,12,40
//
// Already rendered frames are skipped, so an interrupted render can simply be started again.
// A small static file server is started automatically (no python/http-server needed).
const { chromium } = require('playwright');
const { fork } = require('child_process');
const http = require('http'), path = require('path'), fs = require('fs');

const ROOT = path.resolve(__dirname, '..');
const A = process.argv.slice(2);
const opt = k => { const i = A.indexOf('--' + k); return i >= 0 ? A[i + 1] : null; };
const flag = k => A.includes('--' + k);
const out = path.resolve(A[0] && !A[0].startsWith('--') ? A[0] : path.join(ROOT, 'out', 'frames'));
const fps = +(opt('fps') || 24), times = opt('times'), jobs = +(opt('jobs') || 1), gpu = flag('gpu');
const shard = opt('shard');

// ---- parent: split into N child processes -------------------------------------------------------
if (jobs > 1 && !shard) {
  const args = A.filter((a, i) => a !== '--jobs' && A[i - 1] !== '--jobs');
  let left = jobs, failed = 0;
  for (let k = 0; k < jobs; k++) {
    const c = fork(__filename, [...args, '--shard', `${k}/${jobs}`]);
    c.on('exit', code => { if (code) failed++; if (--left === 0) { console.log(failed ? `${failed} job(s) failed` : 'all jobs done'); process.exit(failed ? 1 : 0); } });
  }
  return;
}

// ---- static server --------------------------------------------------------------------------------
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png',
  '.hdr': 'application/octet-stream', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.wav': 'audio/wav' };
function serve() {
  return new Promise(res => {
    const s = http.createServer((q, r) => {
      const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
      if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
      r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
      fs.createReadStream(p).pipe(r);
    });
    s.listen(0, '127.0.0.1', () => res(s));
  });
}

(async () => {
  const [sk, sn] = (shard || '0/1').split('/').map(Number);
  fs.mkdirSync(out, { recursive: true });
  const srv = await serve(); const port = srv.address().port;
  const launch = gpu
    ? { channel: 'chromium', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--enable-unsafe-webgpu',
        ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : ['--use-angle=gl'])] }
    : { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] };
  if (process.env.CHROME_PATH) launch.executablePath = process.env.CHROME_PATH;
  const b = await chromium.launch(launch);
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  const errs = [];
  p.on('pageerror', e => errs.push(String(e)));
  p.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text()); });
  await p.goto(`http://127.0.0.1:${port}/stage/index.html`);
  await p.waitForFunction(() => window.__ready === true, null, { timeout: 300000 });
  await p.evaluate(() => document.fonts.ready);
  if (sk === 0) console.log('WebGL renderer:', await p.evaluate(() => {
    const g = document.createElement('canvas').getContext('webgl2'); const e = g && g.getExtension('WEBGL_debug_renderer_info');
    return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unknown';
  }));
  const total = await p.evaluate(() => window.__TOTAL);
  let list;
  if (times) list = times.split(',').map(Number).map(t => [t, `t${t.toFixed(2)}.png`]);
  else {
    const s = +(opt('start') || 0), e = +(opt('end') || total);
    list = [];
    for (let i = Math.round(s * fps); i < Math.round(e * fps); i++) if (i % sn === sk) list.push([i / fps, `f${String(i).padStart(5, '0')}.jpg`]);
  }
  const t0 = Date.now(); let n = 0, done = 0;
  for (const [t, name] of list) {
    const file = path.join(out, name);
    if (!times && fs.existsSync(file)) { n++; continue; }
    await p.evaluate(t => window.__render(t), t);
    const o = { path: file, timeout: 600000 };
    if (name.endsWith('.jpg')) { o.type = 'jpeg'; o.quality = 93; }
    await p.screenshot(o);
    n++; done++;
    if (done % 48 === 0) console.log(`job ${sk}: ${n}/${list.length}  ${((Date.now() - t0) / done / 1000).toFixed(2)} s/frame`);
  }
  console.log(`job ${sk}: done ${done} new frames`, done ? ((Date.now() - t0) / done / 1000).toFixed(2) + ' s/frame' : '');
  if (errs.length) console.log('page errors:', errs.slice(0, 5));
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
