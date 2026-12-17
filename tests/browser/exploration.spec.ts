import { test, expect } from '@playwright/test';

const ready=async(page:any)=>{
  await page.waitForFunction(()=>window.__MINAS__?.ready&&window.__MINAS__?.collision.ready,undefined,{timeout:120000});
  await expect(page.locator('#loading')).toBeHidden();
};
test.beforeEach(async({page})=>page.setDefaultTimeout(15000));

test('loads the city, landmarks, lighting, overhead view and keyboard controls',async({page})=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/');await ready(page);
  expect(await page.evaluate(()=>window.__MINAS__!.manifest.levels.length)).toBe(7);
  await page.getByRole('button',{name:'Places',exact:true}).click();
  await expect(page.getByRole('dialog',{name:'Choose your view'})).toBeVisible();
  await page.locator('[data-view="palace"]').focus();await page.keyboard.press('Enter');
  await expect(page.locator('#view-title')).toHaveText('The Citadel and Mindolluin');
  await page.waitForFunction(()=>!window.__MINAS__!.flight.transitioning);
  const palace=await page.evaluate(()=>window.__MINAS__!.camera.position.toArray());
  expect(palace[0]).toBeCloseTo(120);expect(palace[1]).toBeCloseTo(310);
  await page.getByRole('button',{name:'Places',exact:true}).click();
  await page.locator('[data-view="gate"]').click();
  await expect(page.locator('#view-title')).toHaveText('The Great Gate');
  await page.waitForFunction(()=>!window.__MINAS__!.flight.transitioning);
  const exact=await page.evaluate(()=>window.__MINAS__!.camera.position.toArray());
  // Wide framing from the east road, in the light falling on the gate.
  expect(exact[0]).toBeCloseTo(393);expect(exact[1]).toBeCloseTo(8);
  await expect(page.locator('#light-label')).toHaveText('Morning');
  await page.keyboard.press('o');await page.waitForFunction(()=>!window.__MINAS__!.flight.transitioning);
  const overhead=await page.evaluate(()=>{
    const a=window.__MINAS__!;const d=a.camera.position.clone();a.camera.getWorldDirection(d);return d.toArray();
  });
  expect(overhead[1]).toBeLessThan(-.999);
  await page.locator('#light-toggle').click();await expect(page.locator('#light-label')).toHaveText('Evening');
  await page.keyboard.press('l');await expect(page.locator('#light-label')).toHaveText('Night');
  await expect(page.locator('#light-icon')).toHaveAttribute('href','#i-moon');
  await page.locator('#light-toggle').click();await expect(page.locator('#light-label')).toHaveText('Morning');
  await page.keyboard.press('l');await expect(page.locator('#light-label')).toHaveText('Daylight');
  await page.keyboard.press('r');await page.waitForFunction(()=>!window.__MINAS__!.flight.transitioning);
  expect((await page.evaluate(()=>window.__MINAS__!.camera.position.toArray()))[0]).toBeCloseTo(640);
  await page.getByRole('button',{name:'Navigation help',exact:true}).focus();await page.keyboard.press('Enter');
  await expect(page.locator('#help-dialog')).toBeVisible();await page.keyboard.press('Escape');
  await expect(page.locator('#help-dialog')).toBeHidden();
  await expect(page.getByRole('button',{name:'Navigation help',exact:true})).toBeFocused();
  await page.keyboard.press('h');await expect(page.locator('body')).toHaveClass(/hud-hidden/);
  await page.keyboard.press('h');
  expect(errors).toEqual([]);
});

test('flies through the Great Gate, stops at walls, releases capture, and stops on focus loss',async({page})=>{
  await page.goto('/?view=gate');await ready(page);
  await page.evaluate(()=>{
    const a=window.__MINAS__!;a.setReducedMotion(true);a.teleport([305,6,0],[250,6,0]);a.flight.setSpeed(30);
  });
  await page.locator('#mode-drone').click();
  await page.waitForFunction(()=>!!document.pointerLockElement);
  await page.keyboard.down('w');
  // Reproduce lock acquisition being reported after the first keydown.
  // The document is already locked and must keep its current input.
  const held=await page.evaluate(()=>{
    document.dispatchEvent(new Event('pointerlockchange'));
    return window.__MINAS__!.flight.keys.has('KeyW');
  });
  expect(held).toBe(true);
  await page.waitForTimeout(1800);await page.keyboard.up('w');
  await page.waitForTimeout(700);
  const entered=await page.evaluate(()=>window.__MINAS__!.camera.position.toArray());
  // From the forecourt inside the Great Gate, stop short of the keel at X=247.
  expect(entered[0]).toBeLessThan(280);expect(entered[0]).toBeGreaterThan(246);
  await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.pointerLockElement);
  expect(await page.evaluate(()=>window.__MINAS__!.flight.velocity.length())).toBe(0);
  await page.locator('#capture-button').click();await page.waitForFunction(()=>!!document.pointerLockElement);
  await page.keyboard.down('e');await page.waitForTimeout(250);
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await page.keyboard.up('e');
  await page.waitForFunction(()=>!document.pointerLockElement);
  expect(await page.evaluate(()=>({keys:window.__MINAS__!.flight.keys.size,speed:window.__MINAS__!.flight.velocity.length()}))).toEqual({keys:0,speed:0});
  await page.keyboard.press('1');expect(await page.evaluate(()=>window.__MINAS__!.flight.mode)).toBe('helicopter');
  const contacts=await page.evaluate(()=>{
    const a=window.__MINAS__!,p=a.camera.position.clone().set(316,7,30),delta=p.clone().set(-120,0,0),v=delta.clone();
    const collided=a.collision.move(p,delta,v);return {collided,position:p.toArray(),contacts:a.collision.contacts};
  });
  expect(contacts.collided).toBe(true);expect(contacts.position[0]).toBeGreaterThan(278);
});

test('resizes correctly, preserves settings, and respects reduced motion',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/');await ready(page);
  expect(await page.evaluate(()=>window.__MINAS__!.options.reducedMotion)).toBe(true);
  await page.locator('#overhead-button').click();
  expect(await page.evaluate(()=>window.__MINAS__!.flight.transitioning)).toBe(false);
  await page.setViewportSize({width:1280,height:720});
  await expect.poll(()=>page.evaluate(()=>[window.__MINAS__!.canvas.width,window.__MINAS__!.canvas.height])).toEqual([1280,720]);
  await page.getByRole('button',{name:'View settings',exact:true}).click();
  await page.locator('#preset-night').click();
  await expect(page.locator('#preset-night')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#preset-daylight')).toHaveAttribute('aria-pressed','false');
  await page.locator('input[name=quality][value=low]').check();
  await page.locator('#resolution-scale').focus();await page.keyboard.press('Home');
  for(let i=0;i<3;i++)await page.keyboard.press('ArrowRight');
  await expect.poll(()=>page.evaluate(()=>[window.__MINAS__!.canvas.width,window.__MINAS__!.canvas.height])).toEqual([1024,576]);
  await page.keyboard.press('Escape');await page.reload();await ready(page);
  expect(await page.evaluate(()=>({quality:window.__MINAS__!.options.quality,resolution:window.__MINAS__!.options.resolution}))).toEqual({quality:'low',resolution:.8});
  await expect(page.locator('#light-label')).toHaveText('Night');
  await page.getByRole('button',{name:'Places',exact:true}).click();
  await page.locator('[data-view="gate"]').click();
  await expect(page.locator('#view-title')).toHaveText('The Great Gate');
  await expect(page.locator('#light-label')).toHaveText('Night');
  await page.keyboard.press('v');
  await page.waitForFunction(()=>window.__MINAS__!.tour?.index===0);
  await expect(page.locator('#light-label')).toHaveText('Night');
  await page.keyboard.press('Escape');
  await page.goto('/?view=riverbank&light=evening');await ready(page);
  await expect(page.locator('#light-label')).toHaveText('Evening');
  await page.keyboard.press('l');
  await expect(page.locator('#view-description')).toContainText('Moonlight');
  await expect(page).toHaveURL(/light=night/);
});

test('shows a recoverable error for an essential scene asset',async({page})=>{
  let fail=true;await page.route('**/assets/structure.glb',route=>fail?route.fulfill({status:503,body:'Temporary test failure'}):route.continue());
  await page.goto('/');await expect(page.locator('#fatal-error')).toBeVisible();
  await expect(page.locator('#error-title')).toHaveText('A part of the city is missing.');
  fail=false;await page.locator('#retry-button').click();await ready(page);
  await expect(page.locator('#fatal-error')).toBeHidden();
});

test('keeps distant districts visible and retries failed detail assets',async({page})=>{
  let fail=true;await page.route('**/assets/level-1-south-high.glb',route=>fail?route.fulfill({status:503,body:'Detail failure'}):route.continue());
  await page.goto('/?view=gate');await ready(page);
  await expect(page.locator('#toast')).toBeVisible();await expect(page.locator('#toast-message')).toContainText('distant view');
  const visible=await page.evaluate(()=>{
    let found=false;window.__MINAS__!.assets.loaded.get('assets/city-distant.glb')!.traverse(o=>{if(o.userData.sector==='level-1-south')found=o.visible;});return found;
  });expect(visible).toBe(true);
  await page.locator('#toast-action').click();
  await expect(page.locator('#toast-message')).toContainText('still unavailable');
  await expect(page.locator('#toast-action')).toBeEnabled();
  fail=false;await page.locator('#toast-action').click();
  await page.waitForFunction(()=>window.__MINAS__!.assets.loaded.has('assets/level-1-south-high.glb'));
  await expect(page.locator('#toast')).toBeHidden();
});

test('recovers missing collision data without disabling helicopter navigation',async({page})=>{
  let fail=true;
  await page.route('**/assets/collision-index.bin.gz',route=>fail?route.fulfill({status:503,body:'Unavailable collision data'}):route.continue());
  await page.goto('/');await page.waitForFunction(()=>window.__MINAS__?.ready);
  await expect(page.locator('#loading')).toBeHidden();
  await expect(page.locator('#toast-message')).toContainText('Flight paths');
  await page.locator('#overhead-button').click();
  expect(await page.evaluate(()=>window.__MINAS__!.currentView.id)).toBe('overhead');
  await page.locator('#mode-drone').click();
  expect(await page.evaluate(()=>!!document.pointerLockElement)).toBe(false);
  // A navigation notice must not discard the pending recovery action.
  await expect(page.locator('#toast-action')).toBeVisible();
  fail=false;await page.locator('#toast-action').click();await ready(page);
  await expect(page.locator('#toast')).toBeHidden();
});

test('preserves every surface recovery when multiple textures fail',async({page})=>{
  let fail=true;
  await page.route('**/textures/limestone-*.webp',route=>fail?route.fulfill({status:503,body:'Temporary surface failure'}):route.continue());
  await page.goto('/');await ready(page);
  await expect(page.locator('#toast-message')).toContainText('4 files to retry');
  await page.locator('#toast-action').click();
  await expect(page.locator('#toast-message')).toContainText('still unavailable');
  fail=false;
  for(let i=0;i<4;i++){
    await page.locator('#toast-action').click();await expect(page.locator('#toast-action')).toBeEnabled();
  }
  await expect(page.locator('#toast')).toBeHidden();
  const dimensions=await page.evaluate(()=>{
    const stone=window.__MINAS__!.materials.cache.get('stone')!;
    return [stone.map,stone.normalMap,stone.roughnessMap,stone.aoMap].map(t=>t!.image.width);
  });expect(dimensions).toEqual([1024,1024,1024,1024]);
});

test('discards interrupted benchmarks and restores the saved camera',async({page})=>{
  await page.goto('/');await ready(page);
  const result=await page.evaluate(async()=>{
    const a=window.__MINAS__!,before=a.camera.position.toArray(),fov=a.camera.fov;
    const recording=a.runBenchmark(1500).then(()=>({completed:true,message:''}),error=>({completed:false,message:error.message}));
    await new Promise(resolve=>setTimeout(resolve,160));
    Object.defineProperty(document,'hidden',{configurable:true,value:true});
    document.dispatchEvent(new Event('visibilitychange'));
    const outcome=await recording;
    delete (document as unknown as {hidden?:boolean}).hidden;
    document.dispatchEvent(new Event('visibilitychange'));
    return {...outcome,before,after:a.camera.position.toArray(),fov,restoredFov:a.camera.fov};
  });
  expect(result.completed).toBe(false);expect(result.message).toContain('hidden');
  result.after.forEach((v,i)=>expect(v).toBeCloseTo(result.before[i],5));
  expect(result.restoredFov).toBe(result.fov);
  const restarted=await page.evaluate(()=>window.__MINAS__!.runBenchmark(1800));
  expect(restarted.frames).toBeGreaterThan(0);expect(restarted.metadata.viewport).toEqual([1440,900]);
  const contextInterruption=await page.evaluate(async()=>{
    const a=window.__MINAS__!,recording=a.runBenchmark(10000).then(()=>'completed',error=>error.message);
    a.renderer.forceContextLoss();return recording;
  });
  expect(contextInterruption).toContain('graphics context');
  await expect(page.locator('#error-title')).toHaveText('The graphics view was interrupted.');
  await page.locator('#retry-button').click();await ready(page);
});

test('explains WebGL unavailability and exposes a keyboard accessible retry',async({page})=>{
  await page.goto('/?webgl=off');await expect(page.locator('#fatal-error')).toBeVisible();
  await expect(page.locator('#error-title')).toHaveText('This view needs WebGL 2.');
  await expect(page.locator('#retry-button')).toBeFocused();await expect(page.locator('#loading')).toBeHidden();
});

test('presents the city and allows flight while optional high ground is delayed',async({page})=>{
  let resume!:()=>void;
  const waiting=new Promise<void>(resolve=>{resume=resolve;});
  let requested=false;
  await page.route('**/assets/landscape-near.glb',async route=>{
    requested=true;
    await waiting;
    await route.continue();
  });
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  try{
    await page.goto('/');
    await ready(page);
    expect(requested).toBe(true);
    const before=await page.evaluate(()=>{
      const a=window.__MINAS__!;
      return [a.detailReady,a.assets.loaded.has(a.manifest.landscapeDetail),a.renderer.info.render.triangles>0];
    });
    expect(before).toEqual([false,false,true]);
    await page.locator('#mode-drone').click();
    await page.waitForFunction(()=>!!document.pointerLockElement);
    await page.keyboard.press('Escape');
    await page.keyboard.press('1');
  }finally{resume();}
  await page.waitForFunction(()=>window.__MINAS__?.detailReady&&window.__MINAS__.readyToCapture,undefined,{timeout:90000});
  expect(await page.evaluate(()=>window.__MINAS__!.renderer.getContext().getError())).toBe(0);
  expect(errors).toEqual([]);
});
