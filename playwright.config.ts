import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir:'tests/browser',timeout:120000,expect:{timeout:10000},workers:1,fullyParallel:false,
  reporter:[['list'],['json',{outputFile:'docs/validation/chrome-tests.json'}]],
  use:{baseURL:process.env.MINAS_URL||'http://127.0.0.1:5173/',viewport:{width:1440,height:900},deviceScaleFactor:1,
    launchOptions:{channel:'chrome',args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']},
    screenshot:'only-on-failure',trace:'retain-on-failure'},
});
