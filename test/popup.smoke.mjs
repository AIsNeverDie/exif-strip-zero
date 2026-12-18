// Static "provably offline" gates + a real-Chrome smoke test for chrome/popup.html.
// Run: npm run test:chrome   (needs a local Chrome/Chromium; skipped if absent)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const chromeDir = path.join(root, 'chrome');
const manifest = JSON.parse(fs.readFileSync(path.join(chromeDir, 'manifest.json'), 'utf8'));
const popupSource = fs.readFileSync(path.join(chromeDir, 'popup.ts'), 'utf8');

test('manifest is MV3 with zero permissions and zero host permissions', () => {
  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.permissions, undefined);
  assert.equal(manifest.host_permissions, undefined);
  assert.equal(manifest.optional_permissions, undefined);
  assert.equal(manifest.background, undefined);
  assert.equal(manifest.action.default_popup, 'popup.html');
  for (const size of ['16', '48', '128']) {
    assert.ok(fs.existsSync(path.join(chromeDir, `icon-${size}.png`)), `icon-${size}.png missing`);
  }
  for (const file of [manifest.action.default_popup, 'popup.js']) {
    assert.ok(fs.existsSync(path.join(chromeDir, file)), `${file} missing (run npm run build:chrome)`);
  }
});

test('popup source makes no network calls and uses no chrome.* API', () => {
  const stripped = popupSource.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const forbidden of [
    /\bchrome\s*\./,
    /\bfetch\s*\(/,
    /\bXMLHttpRequest\b/,
    /\bWebSocket\b/,
    /\bEventSource\b/,
    /\bsendBeacon\b/,
    /\bimportScripts\b/,
  ]) {
    assert.doesNotMatch(stripped, forbidden, `popup.ts must stay offline: ${forbidden}`);
  }
});

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].filter(Boolean);
  return candidates.find((p) => fs.existsSync(p));
}

function dirtyJpeg() {
  const u16 = (n) => Buffer.from([n >> 8, n & 255]);
  const payload = Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), Buffer.from('GPSLatitude 37.7N', 'ascii')]);
  const app1 = Buffer.concat([Buffer.from([0xff, 0xe1]), u16(payload.length + 2), payload]);
  const com = Buffer.concat([Buffer.from([0xff, 0xfe]), u16(6), Buffer.from('hi!!', 'ascii')]);
  return Buffer.concat([
    Buffer.from([0xff, 0xd8]),
    app1,
    com,
    Buffer.from([0xff, 0xda, 0x00, 0x02, 0xff, 0xd9]),
  ]);
}

const CLEAN_JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xda, 0x00, 0x08, 1, 2, 3, 4, 5, 6, 0xff, 0xd9]);

function waitForFile(dir, name, ms = 5000) {
  const file = path.join(dir, name);
  return new Promise((resolve, reject) => {
    const started = Date.now();
    const timer = setInterval(() => {
      if (fs.existsSync(file) && fs.statSync(file).size > 0) {
        clearInterval(timer);
        resolve(file);
      } else if (Date.now() - started > ms) {
        clearInterval(timer);
        reject(new Error(`download timeout: ${name}`));
      }
    }, 50);
  });
}

// file:// blocks ES module imports, so serve the popup over localhost.
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const rel = (req.url || '/').split('?')[0] === '/' ? 'popup.html' : (req.url || '').slice(1);
  const file = path.join(chromeDir, rel);
  if (!file.startsWith(chromeDir) || !fs.existsSync(file)) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;

test('popup strips EXIF and saves a clean file in real Chrome', async (t) => {
  const exe = findChrome();
  if (!exe) {
    server.close();
    t.skip('no local Chrome/Chromium found');
    return;
  }

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'exif-popup-'));
  const dlDir = path.join(tmp, 'dl');
  fs.mkdirSync(dlDir);
  const dirtyPath = path.join(tmp, 'dirty.jpg');
  const cleanPath = path.join(tmp, 'clean.jpg');
  fs.writeFileSync(dirtyPath, dirtyJpeg());
  fs.writeFileSync(cleanPath, CLEAN_JPEG);

  t.after(() => server.close());
  let browser;
  try {
    browser = await puppeteer.launch({
      executablePath: exe,
      headless: true,
      args: ['--no-sandbox', '--disable-gpu'],
    });
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${base}/popup.html`);

    const input = await page.$('#picker');
    await input.uploadFile(dirtyPath, cleanPath);
    await page.waitForFunction(
      () => document.querySelectorAll('#files li .meta.ok, #files li .meta.bad').length === 2,
      { timeout: 5000 },
    );

    const rows = await page.$$eval('#files li', (lis) =>
      lis.map((li) => ({
        name: li.querySelector('.name').textContent,
        meta: li.querySelector('.meta').textContent,
        ok: li.querySelector('.meta').classList.contains('ok'),
        save: li.querySelector('.dl a')?.getAttribute('download') ?? null,
      })),
    );

    const dirtyRow = rows.find((r) => r.name === 'dirty.jpg');
    const cleanRow = rows.find((r) => r.name === 'clean.jpg');
    assert.ok(dirtyRow && cleanRow, 'both rows rendered');
    assert.equal(dirtyRow.ok, true);
    assert.match(dirtyRow.meta, /Removed \d+ tags/);
    assert.match(dirtyRow.meta, /verified clean/);
    assert.equal(dirtyRow.save, 'dirty-clean.jpg');
    assert.equal(cleanRow.ok, true);
    assert.match(cleanRow.meta, /Already clean/);
    assert.equal(cleanRow.save, null, 'no Save button for an already-clean photo');

    const client = await page.createCDPSession();
    await client.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: dlDir });
    await page.click('#files li .dl a');

    const saved = await waitForFile(dlDir, 'dirty-clean.jpg');
    const bytes = fs.readFileSync(saved);
    assert.equal(bytes.includes(Buffer.from('Exif\0\0', 'latin1')), false, 'EXIF header survives');
    assert.equal(bytes.includes(Buffer.from('GPSLatitude', 'ascii')), false, 'GPS payload survives');
    assert.equal(bytes.includes(Buffer.from('hi!!', 'ascii')), false, 'COM chunk survives');
    assert.deepEqual([...bytes.subarray(0, 2)], [0xff, 0xd8]);
    assert.ok(bytes.length < fs.statSync(dirtyPath).size, 'file shrank by stripped metadata');

    assert.deepEqual(errors, [], 'no page errors');
  } finally {
    await browser?.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
