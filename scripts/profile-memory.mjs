import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const viewport = { width: 2560, height: 1440 };
const headless = process.env.MINAS_HEADLESS === '1';
const base = process.env.MINAS_URL || 'http://127.0.0.1:5173/';
const cycles = Number(process.argv[2] || 6);
if (!Number.isInteger(cycles) || cycles < 1) throw new Error('Pass a positive number of routes.');
const output = resolve(process.argv[3] || `output/playwright/memory-profile-${Date.now()}.json`);
const profile = await mkdtemp(join(tmpdir(), 'minas-memory-'));

// Query only the PIDs reported by this isolated Chrome instance. Walking the
// whole system process tree can stall on an unrelated task under load.
async function browserMemoryMiB(browserSession) {
  const { processInfo } = await browserSession.send('SystemInfo.getProcessInfo');
  const roles = new Map(processInfo.map(({ id, type }) => [id, type.toLowerCase()]));
  if (!roles.size) throw new Error('Empty Chrome process list');
  const breakdown = { browser: 0, renderer: 0, gpu: 0, other: 0 };
  // On macOS even a comma-separated -p list can enumerate every task.
  // Single-PID lookups keep sampling tied to this browser under load.
  for (const [pid, role] of roles) {
    let line;
    try {
      line = execFileSync('ps', ['-p', String(pid), '-o', 'rss='], {
        encoding: 'utf8', timeout: 15000, killSignal: 'SIGKILL',
      }).trim();
    } catch (error) {
      // Short-lived utility processes can exit after the CDP snapshot.
      if (error.status === 1 && !error.stdout?.trim() && !error.stderr?.trim()) continue;
      throw error;
    }
    if (!/^\d+$/.test(line)) throw new Error('Invalid Chrome memory sample');
    const kind = role === 'browser' || role === 'renderer' || role === 'gpu' ? role : 'other';
    breakdown[kind] += Number(line);
  }
  if (!breakdown.browser || !breakdown.renderer || !breakdown.gpu)
    throw new Error('Missing Chrome browser, renderer or GPU process in memory sample');
  return Object.fromEntries(Object.entries(breakdown).map(([kind, kib]) => [kind, Math.round(kib / 1024)]));
}

const context = await chromium.launchPersistentContext(profile, {
  channel: 'chrome', headless, viewport, deviceScaleFactor: 1,
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'],
});
const errors = [];
const samples = [];
const checks = {};
try {
  const page = context.pages()[0] || await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error' || /GL_INVALID|Shader Error/i.test(message.text())) errors.push(message.text());
  });
  const settled = () => page.waitForFunction(() => window.__MINAS__?.detailReady && window.__MINAS__.readyToCapture,
    undefined, { timeout: 90000 });
  const report = () => writeFile(output, JSON.stringify({
    base, headless, viewport, browserVersion: context.browser()?.version(),
    rssSource: 'ps RSS for the processes listed by this Chrome instance via CDP SystemInfo.getProcessInfo',
    samples, checks, errors
  }, null, 2) + '\n');
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__MINAS__?.ready && window.__MINAS__?.collision.ready, undefined, { timeout: 120000 });
  await page.evaluate(() => {
    const app = window.__MINAS__;
    app.setQuality('balanced'); app.setResolution(1); app.setLight('daylight'); app.visit('arrival', true);
  });
  const browserSession = await context.browser().newBrowserCDPSession();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Performance.enable');

  const sample = async (cycle, route = null) => {
    await page.evaluate(() => window.__MINAS__.visit('arrival', true));
    await settled();
    await cdp.send('HeapProfiler.collectGarbage');
    const [heap, performanceMetrics, scene] = await Promise.all([
      cdp.send('Runtime.getHeapUsage'),
      cdp.send('Performance.getMetrics'),
      page.evaluate(() => {
        const app = window.__MINAS__;
        return {
          revision: app.manifest.revision,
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
    const rss = await browserMemoryMiB(browserSession);
    const record = {
      cycle, frames: route?.frames ?? null, peakDetailedSectors: route?.peakDetailedSectors ?? null,
      peakResidentOrPending: route?.peakResidentOrPending ?? null,
      peakSectorBytes: route?.peakSectorBytes ?? null,
      browserRssMiB: Object.values(rss).reduce((sum, value) => sum + value, 0), rssBreakdownMiB: rss,
      heapUsedMiB: Math.round(heap.usedSize / 1048576),
      heapCommittedMiB: Math.round(heap.totalSize / 1048576),
      backingStorageMiB: Math.round(heap.backingStorageSize / 1048576),
      jsEventListeners: metrics.JSEventListeners, nodes: metrics.Nodes, ...scene,
    };
    samples.push(record);
    console.log(JSON.stringify(record));
    if (cycle && (record.peakResidentOrPending > 5 || record.peakSectorBytes > 24 * 1048576))
      throw new Error('Balanced sector budget exceeded in cycle ' + cycle);
  };

  await sample(0);
  for (let cycle = 1; cycle <= cycles; cycle++) {
    console.log(`Profiling route ${cycle}/${cycles}…`);
    const route = await page.evaluate(async () => {
      const app = window.__MINAS__, enabled = app.flight.orbit.enabled;
      const streamer = app.streamer, update = streamer.update;
      let peakResidentOrPending = streamer.loadedCount + streamer.loadingCount;
      let peakSectorBytes = streamer.geometryBytes;
      streamer.update = position => {
        update.call(streamer, position);
        peakSectorBytes = Math.max(peakSectorBytes, streamer.geometryBytes);
        peakResidentOrPending = Math.max(peakResidentOrPending, streamer.loadedCount + streamer.loadingCount);
      };
      const events = ['pointerdown', 'pointerup', 'click', 'dblclick', 'keydown', 'keyup', 'wheel', 'input', 'change'];
      const isolate = event => { event.preventDefault(); event.stopImmediatePropagation(); };
      for (const type of events) window.addEventListener(type, isolate, { capture: true, passive: false });
      app.flight.orbit.enabled = false;
      try {
        const result = await app.runBenchmark(45000);
        return { frames: result.frames, peakDetailedSectors: result.metadata.peakWorkload.loadedSectors, peakResidentOrPending, peakSectorBytes };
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
  await report();
  await page.evaluate(() => { const app=window.__MINAS__; app.setQuality('high'); app.visit('gate', true); });
  const district = () => page.evaluate(() => {
    const s = window.__MINAS__.streamer;
    return { loaded: s.loadedCount, pending: s.loadingCount, bytes: s.geometryBytes, limit: s.limitBytes };
  });
  await settled();
  checks.high = await district();
  if (!checks.high.loaded || checks.high.loaded > 8 || checks.high.pending || checks.high.bytes > 42 * 1048576)
    throw new Error('Invalid High sector count or size');
  await page.evaluate(() => window.__MINAS__.setQuality('low'));
  await settled();
  checks.low = await district();
  if (checks.low.loaded !== 0 || checks.low.pending !== 0) throw new Error(`Low quality retained detail: ${JSON.stringify(checks.low)}`);
  await page.evaluate(() => window.__MINAS__.setQuality('balanced'));
  await settled();
  checks.balanced = await district();
  if (!checks.balanced.loaded || checks.balanced.loaded > 5 || checks.balanced.pending || checks.balanced.bytes > 24 * 1048576) throw new Error(`Balanced quality exceeded its budget: ${JSON.stringify(checks.balanced)}`);
  checks.disposed = await page.evaluate(() => {
    const app=window.__MINAS__;
    app.dispose();
    return {globalCleared:window.__MINAS__===undefined,loadedAssets:app.assets.loaded.size,detailedSectors:app.streamer.loadedCount,pendingSectors:app.streamer.loadingCount};
  });
  if (!checks.disposed.globalCleared || checks.disposed.loadedAssets || checks.disposed.detailedSectors || checks.disposed.pendingSectors) throw new Error(`Viewer disposal retained resources: ${JSON.stringify(checks.disposed)}`);
  await report();
  if (errors.length) throw new Error(JSON.stringify(errors));
  console.log(`Saved ${output}`);
} finally {
  await context.close();
  await rm(profile, { recursive: true, force: true });
}
