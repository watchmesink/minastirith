// Fixed cameras on the mountain behind the city, for before/after comparison.
// Usage: node scripts/capture-mountain.mjs <output-folder> [camera,camera,...]
// The viewer must already be served at MINAS_URL (default http://127.0.0.1:5173/).
// MINAS_SHADING=clay renders every mesh in one plain grey, so a review judges
// the landforms by their outlines alone; files then carry a `clay-` prefix.
// MINAS_TERRAIN=low shows the 145 m terrain that is visible before the 24 m
// terrain arrives, to check the skyline does not jump; files carry `low-`.
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

// Positions and targets are [east, up, south] in metres.
const CAMERAS = {
  // The Weta collectible's southern three-quarter view (Rath Dínen bridge at left).
  'weta-south': { position: [150, 330, 820], target: [-140, 175, -40], fov: 40 },
  // The collectible's northern side view: city at left, Hallows ridge at right.
  'weta-north': { position: [140, 300, -900], target: [-130, 175, -20], fov: 42 },
  // Revision 3019.17: the shoulder behind the Citadel, from each side, level with
  // the Citadel, as in the side render supplied with the request.
  'shoulder-north': { position: [-150, 245, -720], target: [-230, 190, 0], fov: 44 },
  'shoulder-south': { position: [-120, 235, 700], target: [-240, 185, 0], fov: 44 },
  // Fen Hollen and the winding road down the bastion, from the north-west.
  'fen-hollen': { position: [-232, 196, -72], target: [-142, 166, 0], fov: 50 },
  // Along the Silent Street from the foot of the road to the precipice.
  street: { position: [-266, 156.6, 1.5], target: [-430, 186, 0], fov: 60 },
  // Above the shoulder, looking back at the Citadel's free rear.
  'citadel-rear': { position: [-330, 260, 150], target: [-60, 215, -5], fov: 46 },
  // The rock prow among the circles, and the level ends against the Hill of Guard.
  'prow-south': { position: [215, 70, 135], target: [120, 95, 15], fov: 50 },
  'prow-north': { position: [215, 70, -135], target: [120, 95, -15], fov: 50 },
  'prow-tip': { position: [330, 45, 55], target: [235, 25, 0], fov: 50 },
  'prow-deck': { position: [40, 250, 70], target: [170, 200, 0], fov: 55 },
  'ends-north': { position: [-120, 120, -340], target: [-140, 80, -170], fov: 50 },
  'ends-south': { position: [-120, 120, 340], target: [-140, 80, 170], fov: 50 },
  // Along the Hallows street toward the mountain.
  hallows: { position: [-120, 215, -250], target: [-300, 205, -60], fov: 52 },
  // From the north-west, over the ridge toward the Citadel.
  rear: { position: [-760, 520, -620], target: [-90, 200, -40], fov: 46 },
  // Low on the Pelennor south-east of the gate, framed like the film's arrival still.
  pelennor: { position: [1450, 22, 820], target: [-260, 230, -140], fov: 38 },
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
const clay = process.env.MINAS_SHADING === 'clay';
const lowTerrain = process.env.MINAS_TERRAIN === 'low';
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
    if (lowTerrain) {
      await page.evaluate(() => {
        const app = window.__MINAS__;
        app.content.traverse(o => { if (o.userData?.nearTerrainLow) o.visible = true; });
        const near = app.assets.loaded.get(app.manifest.landscapeDetail);
        if (!near) throw new Error('The detailed terrain has not loaded');
        near.visible = false;
      });
      await page.waitForTimeout(600);
    }
    if (clay) {
      // Streamed sectors arrive with their own materials, so re-apply per view.
      await page.evaluate(() => {
        const app = window.__MINAS__;
        const meshes = [];
        app.content.traverse(o => { if (o.isMesh) meshes.push(o); });
        // The page does not expose THREE; borrow the standard material's class.
        const sample = meshes.flatMap(o => [o.material].flat()).find(m => m?.isMeshStandardMaterial);
        if (!sample) throw new Error('No standard material to derive the clay from');
        const grey = new sample.constructor({ color: 0xb8bab4, roughness: .95, metalness: 0 });
        for (const o of meshes) o.material = grey;
      });
      await page.waitForTimeout(600);
    }
    const file = `${clay ? 'clay-' : ''}${lowTerrain ? 'low-' : ''}${light === 'daylight' ? '' : light + '-'}${name}.png`;
    await page.screenshot({ path: path.join(folder, file) });
    records.push({ file, light, shading: clay ? 'clay' : 'textured', terrain: lowTerrain ? 'low' : 'detailed', ...camera });
    console.log('captured', file);
  }
  await writeFile(path.join(folder, `${light}-captures.json`), JSON.stringify({ capturedAt: new Date().toISOString(), base, records, errors }, null, 2));
  console.log('ERRORS', JSON.stringify(errors));
} finally { await browser.close(); }
