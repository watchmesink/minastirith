import { test,expect } from '@playwright/test';

test('develops a variable HDR exposure once, then dissolves the finished print',async({page})=>{
  await page.route('**/exposure.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html>'}));
  await page.goto('/exposure.html');
  const results=await page.evaluate(async()=>{
    const path='/tests/browser/shutter-fixture.ts';
    return ((await import(path)) as typeof import('./shutter-fixture')).expose();
  });
  const {steady,black,peak,first,last,eight,cleared,dissolve,autoClear,error}=results;
  expect(error).toBe(0);
  expect(autoClear).toBeTruthy();
  expect(cleared).toEqual(black);
  for(const [i,light] of steady.entries()){
    expect(peak[i]).toBeGreaterThan(light);
    expect(light).toBeGreaterThan(170);
    expect(black[i]).toBeLessThan(20);
    for(const p of [first,last,eight]){
      expect(Math.abs(p[i]-light)).toBeLessThanOrEqual(1);
      expect(p[i]-(peak[i]+3*black[i])/4).toBeGreaterThan(100);
    }
    expect(Math.abs(dissolve[i]-(light+black[i])/2)).toBeLessThanOrEqual(1);
  }
});


test('cloud cover attenuates the HDR sun and its horizontal streak together',async({page})=>{
  await page.route('**/exposure.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html>'}));
  await page.goto('/exposure.html');
  const results=await page.evaluate(async()=>{
    const path='/tests/browser/shutter-fixture.ts';
    return ((await import(path)) as typeof import('./shutter-fixture')).solarColumn();
  });
  const {clear,half,covered,above,error}=results;
  expect(error).toBe(0);
  expect(clear.disc).toBeGreaterThan(80);
  expect(covered.disc).toBeLessThan(2);
  expect(Math.abs(half.disc-(clear.disc+covered.disc)*.5)).toBeLessThan(1);
  expect(clear.streak).toBeGreaterThan(clear.offAxis+35);
  expect(clear.streak).toBeGreaterThan(half.streak+10);
  expect(half.streak).toBeGreaterThan(covered.streak+25);
  expect(covered.streak).toBeLessThan(12);
  expect(above).toEqual(clear);
});
