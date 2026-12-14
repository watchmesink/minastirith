import { test,expect } from '@playwright/test';
import { packCorner } from '../../scripts/arris.mjs';
import codes from '../../assets/source/edge-codes.json' with {type:'json'};

test('a dressed block keeps the original lime and a 31 mm edge after stretching',async({page})=>{
  await page.route('**/stone.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html>'}));
  await page.goto('/stone.html');
  const wash=codes.wash.flatMap(level=>codes.masks.map(mask=>[level,mask]));
  while(wash.length<256)wash.push([codes.wash[wash.length%codes.wash.length],5]);
  const {top,middle,bottom,scaled,ramp,error}=await page.evaluate(async({corners,values})=>{
    const path='/tests/browser/arris-fixture.ts';
    return ((await import(path)) as typeof import('./arris-fixture')).section(corners,values);
  },{corners:[0,2,0,2].map(mask=>packCorner(104,mask)),values:wash.map(([w,m])=>packCorner(w,m))});
  expect(error).toBe(0);
  expect(ramp.filter((_,i)=>!(i%4))).toEqual(wash.map(p=>p[0]));
  expect(ramp.filter((_,i)=>i%4===1)).toEqual(wash.map(p=>p[1]));
  for(const row of [top,middle,bottom,scaled]){
    let maxError=0;
    for(let i=0;i<256;i++){
      const gap=255.5-i;
      const red=104,green=127.5+127.5*Math.max(0,1-gap/31)*Math.SQRT1_2;
      maxError=Math.max(maxError,Math.abs(row[i*4]-red),Math.abs(row[i*4+1]-green),
                        Math.abs(row[i*4+2]-127.5));
    }
    expect(maxError).toBeLessThan(1.11);
  }
});
