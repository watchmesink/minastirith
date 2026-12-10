// Fixed cameras for the circles one to five comparison (revision 3019.14).
// Usage: node scripts/capture-circles.mjs <output-folder> [camera,camera,...]
// The viewer must already be served at MINAS_URL (default http://127.0.0.1:5173/).
// `film` and `weta` approximate the reference photographs' bearings and elevations:
// the film arrival is a distant, near-ground view from north of the east axis; the
// Weta front photograph looks from about 23 degrees south of east, 5 degrees up.
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const CAMERAS = {
  film: { position: [1964, 26, -563], target: [0, 100, 0], fov: 19 },
  weta: { position: [895, 92, 389], target: [0, 95, 0], fov: 26 },
  front: { position: [1100, 150, 0], target: [0, 110, 0], fov: 43 },
  overhead: { position: [0, 900, .1], target: [0, 0, 0], fov: 44 },
  oblique: { position: [520, 330, 470], target: [20, 100, 0], fov: 44 },
  terraces: { position: [300, 140, 260], target: [60, 100, 10], fov: 50 },
  'great-gate': { position: [352, 12, 26], target: [276, 14, 0], fov: 54 },
  'gate-square': { position: [268, 6, -24], target: [244, 14, 10], fov: 64 },
  ramp: { position: [-6, 9, 262], target: [190, 30, 150], fov: 60 },
  gatehouse: { position: [262, 82, -150], target: [160, 76, -119], fov: 54 },
  stairs: { position: [118, 30, -265], target: [28, 20, -238], fov: 58 },
  street: { position: [193, 7, -177], target: [150, 9, -213], fov: 64 },
  'upper-street': { position: [90.9, 148, -114.5], target: [72.9, 150, -126.4], fov: 64 },
  walls: { position: [330, 96, -170], target: [150, 90, -60], fov: 54 },
  market: { position: [197.8, 82, 29.9], target: [182.6, 73, 88.3], fov: 62 },
  // The equivalent close cameras of revision 3019.13, for before/after pairs.
  'great-gate-3019-13': { position: [482, 12, 26], target: [406, 14, 0], fov: 54 },
  'street-3019-13': { position: [318, 6, 212], target: [299, 8, 234], fov: 65 },
};

const base = process.env.MINAS_URL || 'http://127.0.0.1:5173/';
const light = process.env.MINAS_LIGHT || 'daylight';
const folder = path.resolve(process.argv[2] || 'output/circles');
const names = (process.argv[3] || Object.keys(CAMERAS).join(',')).split(',');
await mkdir(folder, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', error => errors.push(error.message));
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
try {
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__MINAS__?.ready && window.__MINAS__?.collision.ready, undefined, { timeout: 180000 });
  await page.evaluate(preset => window.__MINAS__.setLight(preset, false), light);
  await page.keyboard.press('h');
  await page.waitForTimeout(1200);
  const records = [];
  for (const name of names) {
    const camera = CAMERAS[name];
    if (!camera) throw new Error(`Unknown camera ${name}`);
    await page.evaluate(({ position, target, fov }) => {
      const app = window.__MINAS__;
      app.camera.fov = fov; app.camera.updateProjectionMatrix();
      app.teleport(position, target);
    }, camera);
    await page.waitForTimeout(1500);
    await page.waitForFunction(() => !window.__MINAS__.streamer?.loadingCount, undefined, { timeout: 90000 });
    await page.waitForTimeout(900);
    const file = `${light === 'daylight' ? '' : light + '-'}${name}.png`;
    await page.screenshot({ path: path.join(folder, file) });
    records.push({ file, light, ...camera });
    console.log('captured', file);
  }
  await writeFile(path.join(folder, `${light}-captures.json`), JSON.stringify({ capturedAt: new Date().toISOString(), base, records, errors }, null, 2));
  console.log('ERRORS', JSON.stringify(errors));
} finally { await browser.close(); }
