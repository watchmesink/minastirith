// Fixed Citadel close-ups for before/after comparison of the seventh level.
// Usage: node scripts/capture-citadel.mjs <output-folder> [camera,camera,...]
// The viewer must already be served at MINAS_URL (default http://127.0.0.1:5173/).
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const CAMERAS = {
  court: { position: [70, 262, 40], target: [30, 214, -2], fov: 54 },
  'tower-hall': { position: [78, 244, -5], target: [-20, 238, -5], fov: 50 },
  prow: { position: [470, 330, 150], target: [60, 200, 0], fov: 50 },
  palace: { position: [120, 310, 170], target: [-60, 238, -5], fov: 52 },
  citadel: { position: [76, 226, 36], target: [-18, 246, -4], fov: 56 },
  portal: { position: [138, 214, 104], target: [90, 204, 34], fov: 52 },
  approach: { position: [176, 236, 26], target: [92, 214, 0], fov: 54 },
  skyline: { position: [300, 150, 330], target: [60, 150, 0], fov: 54 },
  crown: { position: [262, 300, -232], target: [0, 226, 0], fov: 42 },
  tower: { position: [62, 236, -66], target: [-14, 268, -29], fov: 58 },
  'prow-tip': { position: [420, 236, -40], target: [330, 213, 0], fov: 55 },
  tunnel: { position: [94, 203.5, 22], target: [104, 204.5, 18], fov: 70 },
  'court-axis': { position: [74, 226, 4], target: [-16, 246, -10], fov: 56 },
  'seventh-gate': { position: [152, 226, 24], target: [92, 219, 0], fov: 52 },
  'prow-view': { position: [440, 258, 30], target: [170, 208, 0], fov: 50 },
  'portal-close': { position: [86.4, 206, 66], target: [89.8, 205, 36], fov: 55 },
  mouth: { position: [104, 214.5, 0], target: [132, 208.5, 0], fov: 62 },
};

const base = process.env.MINAS_URL || 'http://127.0.0.1:5173/';
const light = process.env.MINAS_LIGHT || 'daylight';
const folder = path.resolve(process.argv[2] || 'docs/comparisons/citadel');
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
