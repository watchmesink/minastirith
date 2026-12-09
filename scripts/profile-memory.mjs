import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const base = process.env.MINAS_URL || 'http://127.0.0.1:5173/';
const cycles = Number(process.argv[2] || 6);
if (!Number.isInteger(cycles) || cycles < 1) throw new Error('Pass a positive number of routes.');
const output = resolve(process.argv[3] || `output/playwright/memory-profile-${Date.now()}.json`);
const profile = await mkdtemp(join(tmpdir(), 'minas-memory-'));

function browserMemoryMiB() {
  const lines = execFileSync('ps', ['-axo', 'pid=,ppid=,rss=,command='], { encoding: 'utf8' }).trim().split('\n');
  const processes = lines.map(line => {
    const match = line.trim().match(/^(\d+)\s+(\d+)\s+(\d+)\s+(.*)$/);
    return match && { pid: Number(match[1]), ppid: Number(match[2]), rss: Number(match[3]), command: match[4] };
  }).filter(Boolean);
  const root = processes.find(process => process.command.includes(profile) && !process.command.includes('--type='));
  if (!root) return null;
  const included = new Set([root.pid]);
  for (let changed = true; changed;) {
    changed = false;
    for (const process of processes) {
      if (!included.has(process.pid) && included.has(process.ppid)) { included.add(process.pid); changed = true; }
    }
  }
  const breakdown = { browser: 0, renderer: 0, gpu: 0, other: 0 };
  for (const process of processes.filter(process => included.has(process.pid))) {
    const kind = process.pid === root.pid ? 'browser' : process.command.includes('--type=renderer') ? 'renderer' : process.command.includes('--type=gpu-process') ? 'gpu' : 'other';
    breakdown[kind] += process.rss;
  }
  return Object.fromEntries(Object.entries(breakdown).map(([kind, kib]) => [kind, Math.round(kib / 1024)]));
}

const context = await chromium.launchPersistentContext(profile, {
  channel: 'chrome', headless: false, viewport: { width: 2560, height: 1440 }, deviceScaleFactor: 1,
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'],
});
const errors = [];
const samples = [];
const checks = {};
try {
  const page = context.pages()[0] || await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__MINAS__?.ready && window.__MINAS__?.collision.ready, undefined, { timeout: 120000 });
  await page.evaluate(() => {
    const app = window.__MINAS__;
    app.setQuality('balanced'); app.setResolution(1); app.setLight('daylight'); app.visit('arrival', true);
  });
  const cdp = await context.newCDPSession(page);
  await cdp.send('Performance.enable');

  const sample = async (cycle, route = null) => {
    await page.evaluate(() => window.__MINAS__.visit('arrival', true));
    await page.waitForTimeout(3000);
    await cdp.send('HeapProfiler.collectGarbage');
    const [heap, performanceMetrics, scene] = await Promise.all([
      cdp.send('Runtime.getHeapUsage'),
      cdp.send('Performance.getMetrics'),
      page.evaluate(() => {
        const app = window.__MINAS__;
        return {
          geometries: app.renderer.info.memory.geometries,
          textures: app.renderer.info.memory.textures,
          programs: app.renderer.info.programs?.length ?? 0,
          loadedAssets: app.assets.loaded.size,
          detailedSectors: app.streamer?.loadedCount ?? 0,
          pendingSectors: app.streamer?.loadingCount ?? 0,
          view: app.currentView.id,
          quality: app.options.quality,
        };
      }),
    ]);
    const metrics = Object.fromEntries(performanceMetrics.metrics.map(({ name, value }) => [name, value]));
    const rss = browserMemoryMiB();
    const record = {
      cycle, frames: route?.frames ?? null, peakDetailedSectors: route?.peakDetailedSectors ?? null,
      browserRssMiB: rss && Object.values(rss).reduce((sum, value) => sum + value, 0), rssBreakdownMiB: rss,
      heapUsedMiB: Math.round(heap.usedSize / 1048576),
      heapCommittedMiB: Math.round(heap.totalSize / 1048576),
      jsEventListeners: metrics.JSEventListeners, nodes: metrics.Nodes, ...scene,
    };
    samples.push(record);
    console.log(JSON.stringify(record));
  };

  await sample(0);
  for (let cycle = 1; cycle <= cycles; cycle++) {
    console.log(`Profiling route ${cycle}/${cycles}…`);
    const route = await page.evaluate(async () => {
      const app = window.__MINAS__, enabled = app.flight.orbit.enabled;
      const streamer = app.streamer, update = streamer.update.bind(streamer);
      let peakResidentOrPending = streamer.loadedCount + streamer.loadingCount;
      streamer.update = position => {
        update(position);
        peakResidentOrPending = Math.max(peakResidentOrPending, streamer.loadedCount + streamer.loadingCount);
      };
      const events = ['pointerdown', 'pointerup', 'click', 'dblclick', 'keydown', 'keyup', 'wheel', 'input', 'change'];
      const isolate = event => { event.preventDefault(); event.stopImmediatePropagation(); };
      for (const type of events) window.addEventListener(type, isolate, { capture: true, passive: false });
      app.flight.orbit.enabled = false;
      try {
        const result = await app.runBenchmark(45000);
        return { frames: result.frames, peakDetailedSectors: result.metadata.peakWorkload.loadedSectors, peakResidentOrPending };
      }
      finally {
        app.flight.orbit.enabled = enabled;
        streamer.update = update;
        for (const type of events) window.removeEventListener(type, isolate, true);
      }
    });
    await sample(cycle, route);
  }
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, JSON.stringify({ base, browserVersion: context.browser()?.version(), samples, errors }, null, 2));
  await page.evaluate(() => { const app=window.__MINAS__; app.setQuality('high'); app.visit('gate', true); });
  await page.waitForTimeout(250);
  await page.evaluate(() => window.__MINAS__.setQuality('low'));
  await page.waitForTimeout(1200);
  checks.low = await page.evaluate(() => ({loaded:window.__MINAS__.streamer.loadedCount,pending:window.__MINAS__.streamer.loadingCount}));
  if (checks.low.loaded !== 0 || checks.low.pending !== 0) throw new Error(`Low quality retained detail: ${JSON.stringify(checks.low)}`);
  await page.evaluate(() => window.__MINAS__.setQuality('balanced'));
  await page.waitForTimeout(3000);
  checks.balanced = await page.evaluate(() => ({loaded:window.__MINAS__.streamer.loadedCount,pending:window.__MINAS__.streamer.loadingCount}));
  if (checks.balanced.loaded + checks.balanced.pending > 8) throw new Error(`Balanced quality exceeded its budget: ${JSON.stringify(checks.balanced)}`);
  checks.disposed = await page.evaluate(() => {
    const app=window.__MINAS__;
    app.dispose();
    return {globalCleared:window.__MINAS__===undefined,loadedAssets:app.assets.loaded.size,detailedSectors:app.streamer.loadedCount,pendingSectors:app.streamer.loadingCount};
  });
  if (!checks.disposed.globalCleared || checks.disposed.loadedAssets || checks.disposed.detailedSectors || checks.disposed.pendingSectors) throw new Error(`Viewer disposal retained resources: ${JSON.stringify(checks.disposed)}`);
  await writeFile(output, JSON.stringify({ base, browserVersion: context.browser()?.version(), samples, checks, errors }, null, 2));
  console.log(`Saved ${output}`);
} finally {
  await context.close();
  await rm(profile, { recursive: true, force: true });
}
