// Fixed cameras on the mountain behind the city, for before/after comparison.
// Usage: node scripts/capture-mountain.mjs <output-folder> [camera,camera,...]
// The viewer must already be served at MINAS_URL (default http://127.0.0.1:5173/).
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

// Positions and targets are [east, up, south] in metres.
const CAMERAS = {
  // The Weta collectible's southern three-quarter view (Rath Dínen bridge at left).
  'weta-south': { position: [150, 330, 820], target: [-140, 175, -40], fov: 40 },
  // The collectible's northern side view: city at left, Hallows ridge at right.
  'weta-north': { position: [140, 300, -900], target: [-130, 175, -20], fov: 42 },
  // Close on the bridge, its ravine and the knoll where it lands.
  bridge: { position: [-20, 250, -330], target: [-170, 190, -95], fov: 50 },
  // Along the Hallows street toward the mountain.
  hallows: { position: [-120, 215, -250], target: [-300, 205, -60], fov: 52 },
  // From the north-west, over the ridge toward the Citadel.
  rear: { position: [-760, 520, -620], target: [-90, 200, -40], fov: 46 },
  // The saved arrival and Mindolluin panoramas.
  arrival: { position: [1100, 485, 940], target: [-40, 104, 0], fov: 44 },
  mindolluin: { position: [3100, 1350, 3350], target: [-1450, 660, -550], fov: 52 },
  // Close behind the palace, where the cliff meets the hall.
  palace: { position: [120, 310, 170], target: [-60, 238, -5], fov: 52 },
  // The ridge's south flank and its nose over the Tower Hall.
  'ridge-south': { position: [-40, 360, 430], target: [-110, 245, -10], fov: 45 },
  'ridge-east': { position: [40, 268, 40], target: [-62, 250, -5], fov: 55 },
  // Where the 4 m hill terrain meets the 24 m terrain to the south and north.
  'patch-south': { position: [160, 240, 780], target: [-470, 150, 410], fov: 48 },
  'patch-north': { position: [220, 260, -820], target: [-460, 150, -420], fov: 48 },
};

const base = process.env.MINAS_URL || 'http://127.0.0.1:5173/';
const light = process.env.MINAS_LIGHT || 'daylight';
const folder = path.resolve(process.argv[2] || 'docs/comparisons/mountain');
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
