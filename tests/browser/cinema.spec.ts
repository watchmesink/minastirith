import { test,expect,type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

async function atRest(page:Page){
  await page.waitForFunction(()=>{
    const a=window.__MINAS__;
    return a?.ready&&a.collision.ready&&!a.flight.transitioning&&
      !a.pipeline.moving&&a.pipeline.sampleCount===a.pipeline.targetSamples;
  },undefined,{timeout:75000});
  await expect(page.locator('#loading')).toBeHidden();
}

test('renders the motion pass, resolves at rest and exports a clean PNG',async({page})=>{
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{
    if(/GL_INVALID|Shader Error|WebGL warning/i.test(message.text()))errors.push(message.text());
  });
  await page.goto('/?view=watch');
  await atRest(page);
  const phases=await page.evaluate(async()=>{
    const a=window.__MINAS__!;
    const still=a.pipeline.renderSize;
    const samples=a.pipeline.sampleCount;
    a.flight.altitude(2);
    await new Promise(requestAnimationFrame);
    return {still,samples,travel:a.pipeline.renderSize,cleared:a.pipeline.sampleCount};
  });
  expect(phases.travel[0]).toBeLessThan(phases.still[0]);
  expect(phases.samples).toBe(8);
  expect(phases.cleared).toBe(0);
  await atRest(page);
  const download=page.waitForEvent('download');
  await page.locator('#photo').click();
  const png=await download;
  expect(png.suggestedFilename()).toBe('Minas-Tirith-watch-daylight.png');
  const bytes=await readFile((await png.path())!);
  expect(bytes.subarray(1,4).toString()).toBe('PNG');
  expect([bytes.readUInt32BE(16),bytes.readUInt32BE(20)]).toEqual([1440,900]);
  expect(bytes.length).toBeGreaterThan(350000);
  await page.getByRole('button',{name:'Places',exact:true}).click();
  await page.getByRole('searchbox').fill('Osgiliath');
  await page.locator('[data-view="osgiliath"]').click();
  await atRest(page);
  expect(await page.evaluate(()=>window.__MINAS__!.currentView.id)).toBe('osgiliath');
  expect(page.url()).toMatch(/#osgiliath$/);
  expect(page.url()).not.toContain('view=watch');
  expect(await page.evaluate(()=>window.__MINAS__!.renderer.getContext().getError())).toBe(0);
  expect(errors).toEqual([]);
});

test('keeps authored portrait framing, light overrides and saved optics',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/?view=watch&light=morning&hud=off');
  await atRest(page);
  await expect(page.locator('body')).toHaveClass(/hud-hidden/);
  expect(await page.evaluate(()=>window.__MINAS__!.camera.fov)).toBeCloseTo(75);
  await page.keyboard.press('h');
  await expect(page.locator('#light-label')).toHaveText('Morning');
  await page.getByRole('button',{name:'View settings'}).click();
  await page.locator('#adaptive').uncheck();
  await page.locator('#use-optics').uncheck();
  await page.locator('#exposure').press('ArrowRight');
  await page.keyboard.press('Escape');
  await page.reload();
  await atRest(page);
  const result=await page.evaluate(()=>{
    const a=window.__MINAS__!;
    return [a.pipeline.adaptive,a.pipeline.optics,a.pipeline.exposure,a.options.light];
  });
  expect(result).toEqual([false,false,2**.1,'morning']);
  await page.setViewportSize({width:1440,height:900});
  await expect.poll(()=>page.evaluate(()=>window.__MINAS__!.camera.fov)).toBeCloseTo(45);
});

test('orders every camera safely and uses the recommended light of each shot',async({page})=>{
  await page.goto('/?view=afterglow');
  await atRest(page);
  await expect(page.locator('#light-label')).toHaveText('Evening');
  const results=await page.evaluate(async()=>{
    const a=window.__MINAS__!;
    const clips:string[]=[],wrongLight:string[]=[];
    for(const view of a.manifest.viewpoints){
      a.visit(view.id,true);
      await new Promise(requestAnimationFrame);
      if(a.collision.intersects(a.camera.position))clips.push(view.id);
      if(a.options.light!==(view.light??'daylight'))wrongLight.push(view.id);
    }
    return {clips,wrongLight};
  });
  expect(results).toEqual({clips:[],wrongLight:[]});
});


test('keeps the exported streams above all terrain, including road verges and the west bank',async({page})=>{
  await page.goto('/?view=brook');
  await atRest(page);
  await page.waitForFunction(()=>window.__MINAS__!.assets.loaded.has('assets/woodland.glb'));
  const result=await page.evaluate(()=>{
    const a=window.__MINAS__!;
    const ground=(a as unknown as {cover:{ground:{elevation(x:number,z:number):number}}}).cover.ground;
    const v=a.camera.position.clone(),point=v.clone();
    let faces=0,clearance=Infinity;
    a.assets.loaded.get('assets/landscape-low.glb')!.traverse(node=>{
      const mesh=node as import('three').Mesh;
      if(!mesh.isMesh||Array.isArray(mesh.material)||mesh.material.name!=='MT_rill')return;
      const pos=mesh.geometry.getAttribute('position'), index=mesh.geometry.index;
      for(let k=0;k<(index?.count??pos.count);k+=3){
        point.set(0,0,0);
        for(let j=k;j<k+3;j++)point.add(v.fromBufferAttribute(pos,index?index.getX(j):j));
        point.multiplyScalar(1/3).applyMatrix4(mesh.matrixWorld);
        if(point.y< -4.699)continue;
        ++faces;
        clearance=Math.min(clearance,point.y-ground.elevation(point.x,point.z));
      }
    });
    return {faces,clearance,mirror:a.atmosphere.light.mirrorLevel.value};
  });
  expect(result.faces).toBeGreaterThan(13000);
  expect(result.clearance).toBeGreaterThan(.055);
  expect(result.mirror).toBeCloseTo(-1.2,1);
});


test('matches refracted depths to the exported gravel on both shores of Anduin',async({page})=>{
  await page.goto('/?view=riverbank');
  await atRest(page);
  await page.waitForFunction(()=>window.__MINAS__?.detailReady&&window.__MINAS__?.readyToCapture);
  const result=await page.evaluate(()=>{
    const a=window.__MINAS__!;
    const ground=(a as unknown as {cover:{ground:{elevation(x:number,z:number):number}}}).cover.ground;
    const v=a.camera.position.clone(),point=v.clone();
    let faces=0,deep=0,error=0;
    a.assets.loaded.get('assets/landscape-low.glb')!.traverse(node=>{
      const mesh=node as import('three').Mesh;
      if(!mesh.isMesh||Array.isArray(mesh.material)||mesh.material.name!=='MT_water')return;
      const pos=mesh.geometry.getAttribute('position'),uv=mesh.geometry.getAttribute('uv'),index=mesh.geometry.index;
      for(let k=0;k<(index?.count??pos.count);k+=3){
        point.set(0,0,0);
        let depth=0;
        for(let j=k;j<k+3;j++){
          const vertex=index?index.getX(j):j;
          point.add(v.fromBufferAttribute(pos,vertex));
          depth+=uv.getX(vertex)/3;
        }
        point.multiplyScalar(1/3).applyMatrix4(mesh.matrixWorld);
        if(Math.abs(point.z+11025)>220)continue;
        if(depth>5){deep++;continue;}
        ++faces;
        error=Math.max(error,Math.abs(point.y-ground.elevation(point.x,point.z)-depth));
      }
    });
    return {faces,deep,error,mirror:a.atmosphere.light.mirrorLevel.value};
  });
  expect(result.faces).toBeGreaterThan(5000);
  expect(result.deep).toBeGreaterThan(800);
  expect(result.error).toBeLessThan(.001);
  expect(result.mirror).toBeCloseTo(-4.7,3);
});

test('pauses the tour at the current frame and gives control back at the same camera',async({page})=>{
  await page.goto('/');
  await atRest(page);
  await expect(page.locator('#tour-controls')).toBeHidden();
  await page.getByRole('button',{name:'Play guided tour'}).click();
  await page.waitForFunction(()=>window.__MINAS__!.tour!.elapsed>1);
  await page.keyboard.press('Space');
  await atRest(page);
  await expect(page.getByRole('button',{name:'Resume tour'})).toBeVisible();
  const saved=await page.evaluate(()=>window.__MINAS__!.camera.position.toArray());
  await page.waitForTimeout(190);
  expect(await page.evaluate(()=>window.__MINAS__!.camera.position.toArray())).toEqual(saved);
  await page.getByRole('button',{name:'Next shot'}).click();
  await page.waitForFunction(()=>window.__MINAS__!.tour!.index===1&&window.__MINAS__!.tour!.elapsed>1);
  await page.keyboard.press('Space');
  await atRest(page);
  const stopped=await page.evaluate(()=>window.__MINAS__!.camera.position.toArray());
  await page.keyboard.press('Escape');
  await expect(page.locator('#tour-controls')).toBeHidden();
  await expect(page.locator('#tour-start')).toBeVisible();
  await expect(page).toHaveURL(/#arrival$/);
  // The free orbit converts Cartesian → spherical → Cartesian on its
  // first update. Allow for roundoff at a kilometre from the origin.
  const drift=await page.evaluate(p=>Math.hypot(...window.__MINAS__!.camera.position
    .toArray().map((x,i)=>x-p[i])),stopped);
  expect(drift).toBeLessThan(1e-9);
  expect(await page.evaluate(()=>window.__MINAS__!.renderer.getContext().getError())).toBe(0);
});

test('holds the action on the second tour and leaves the visitor at the same instant',async({page})=>{
  await page.setViewportSize({width:840,height:505});
  await page.goto('/?tour=defences');
  await page.waitForFunction(()=>window.__MINAS__?.tour?.index===0);
  const shots=await page.evaluate(()=>window.__MINAS__!.tour!.shots.map(s=>s.id));
  expect(shots[0]).toBe('outthrust');
  await page.evaluate(n=>window.__MINAS__!.stepTour(n),shots.indexOf('guesthouse-steps'));
  await page.waitForFunction(()=>{
    const app=window.__MINAS__!;
    return app.currentView.id==='guesthouse-steps'&&app.tour!.elapsed>.85;
  });
  await page.keyboard.press('Space');
  await atRest(page);
  const frozen=await page.evaluate(async()=>{
    const app=window.__MINAS__!,pipe=app.pipeline;
    const draw=pipe.render.bind(pipe),samples:number[][]=[];
    pipe.render=(time,life,fade,id)=>{
      draw(time,life,fade,id);
      samples.push([app.atmosphere.light.time.value,life??-1]);
    };
    const instant=app.tour!.moment!;
    for(let i=0;i<5;i++)await new Promise(requestAnimationFrame);
    const still=samples.splice(0);
    app.stopTour();
    await new Promise(requestAnimationFrame);
    pipe.render=draw;
    return {instant,still,first:samples[0]};
  });
  expect(frozen.still.length).toBeGreaterThan(2);
  for(const [scene,life] of frozen.still){
    expect(scene).toBeCloseTo(frozen.instant,4);
    expect(life).toBeCloseTo(frozen.instant,4);
  }
  expect(frozen.first[1]).toBeGreaterThanOrEqual(frozen.instant);
  expect(frozen.first[1]-frozen.instant).toBeLessThanOrEqual(.10001);
  await expect(page).toHaveURL(/#guesthouse-steps$/);
  await page.setViewportSize({width:360,height:740});
  await page.keyboard.press('KeyG');
  const play=page.locator('#defences-tour'),search=page.locator('#place-search');
  await expect(play).toBeVisible();
  for(const [width,height] of [[568,320],[740,360],[360,740]]){
    await page.setViewportSize({width,height});
    const layout=await page.locator('#places-dialog').evaluate(dialog=>({
      horizontal:dialog.scrollWidth-dialog.clientWidth,
      vertical:dialog.scrollHeight-dialog.clientHeight,
      list:document.getElementById('places-list')!.clientHeight,
    }));
    expect([layout.horizontal,layout.vertical]).toEqual([0,0]);
    expect(layout.list).toBeGreaterThan(100);
  }
  await search.fill('winged');
  await expect(play).toBeHidden();
  await expect(page.locator('[data-view="winged-helm"]')).toBeVisible();
  await search.clear();
  await play.click();
  await page.waitForFunction(()=>window.__MINAS__?.tour?.index===0);
  await page.evaluate(n=>window.__MINAS__!.stepTour(n),shots.indexOf('lamp-shop'));
  await page.waitForFunction(()=>window.__MINAS__!.currentView.id==='lamp-shop');
  await expect(page.locator('#tour-next')).toBeEnabled();
  expect(await page.evaluate(()=>window.__MINAS__!.options.light)).toBe('night');
  await page.keyboard.press('BracketRight');
  await page.waitForFunction(()=>window.__MINAS__!.currentView.id==='watch');
  await expect(page.locator('#tour-next')).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/#watch$/);
});

test('loads the high ledge on direct entry and releases focus and geometry when leaving',async({page})=>{
  await page.goto('/?view=seedling&hud=off');
  await page.waitForFunction(()=>window.__MINAS__?.ready);
  expect(await page.evaluate(()=>{
    const a=window.__MINAS__!;
    return a.assets.loaded.has(a.manifest.landscapeDetail)&&a.assets.loaded.has(a.manifest.ascent!.url);
  })).toBe(true);
  await atRest(page);
  expect(await page.evaluate(()=>{
    const a=window.__MINAS__!;
    return [a.pipeline.subject,a.collision.intersects(a.camera.position)];
  })).toEqual([[-1384.17,1035.35,491.17],false]);
  const displacement=await page.evaluate(async()=>{
    const a=window.__MINAS__!;
    const start=a.camera.position.clone();
    a.flight.setMode('drone');
    await new Promise(requestAnimationFrame);
    return {moved:a.camera.position.distanceTo(start),focused:!!a.pipeline.subject};
  });
  expect(displacement.moved).toBeLessThan(.01);
  expect(displacement.focused).toBe(false);
  await page.evaluate(()=>window.__MINAS__!.visit('arrival',true));
  await page.waitForFunction(()=>window.__MINAS__!.readyToCapture);
  expect(await page.evaluate(()=>{
    const a=window.__MINAS__!;
    return a.assets.loaded.has(a.manifest.ascent!.url);
  })).toBe(false);
});

test('switches the marble reflection between the Tower Hall and the House of the Stewards',async({page})=>{
  await page.goto('/?view=throne&hud=off');
  await page.waitForFunction(()=>window.__MINAS__?.detailReady&&window.__MINAS__.readyToCapture);
  const probe=()=>page.evaluate(()=>{
    const a=window.__MINAS__!,light=a.atmosphere.light;
    return {enabled:light.hallLit.value,stewards:light.stewardsLit.value,faces:light.hallMap.value?.image?.length??0,
      room:light.hallMap.value?.name,probe:light.hallMap.value?.uuid,
      level:light.mirrorLevel.value,error:a.renderer.getContext().getError()};
  });
  const reflected=await probe();
  expect(reflected).toMatchObject({enabled:true,stewards:false,faces:6,error:0});
  expect(reflected.level).toBeCloseTo(214.088,3);
  await page.evaluate(()=>window.__MINAS__!.visit('stewards',true));
  await atRest(page);
  const inside=await probe();
  expect(inside).toMatchObject({enabled:false,stewards:true,room:'House of the Stewards',faces:6,error:0});
  expect(inside.probe).not.toBe(reflected.probe);
  await page.evaluate(()=>window.__MINAS__!.visit('effigies',true));
  await atRest(page);
  expect(await probe()).toMatchObject({probe:inside.probe,stewards:true,faces:6,error:0});
  await page.evaluate(()=>window.__MINAS__!.setQuality('low',false));
  await atRest(page);
  expect(await probe()).toMatchObject({enabled:false,stewards:false,faces:0,error:0});
  await page.evaluate(()=>window.__MINAS__!.setQuality('balanced',false));
  await atRest(page);
  expect(await probe()).toMatchObject({enabled:false,stewards:true,faces:6,error:0});
  await page.evaluate(()=>window.__MINAS__!.visit('arrival',true));
  await page.waitForFunction(()=>window.__MINAS__!.readyToCapture);
  const outside=await probe();
  expect(outside).toMatchObject({enabled:false,stewards:false,faces:0,error:0});
  expect(outside.level).not.toBeCloseTo(reflected.level,2);
});

test('keeps the close orbit inside the tower and reuses its cube safely in the hall',async({page})=>{
  await page.goto('/?view=anor&hud=off');
  await atRest(page);
  const status=()=>page.evaluate(()=>{
    const a=window.__MINAS__!,light=a.atmosphere.light,o=a.flight.orbit;
    return {hall:light.hallLit.value,upper:light.summitLit.value,faces:light.hallMap.value?.image?.length??0,
      collision:a.collision.intersects(a.camera.position),pan:o.enablePan,range:o.getDistance(),error:a.renderer.getContext().getError()};
  });
  const upper={hall:false,upper:true,faces:6,collision:false,pan:false,error:0};
  expect(await status()).toMatchObject(upper);
  await page.keyboard.press('Minus');
  await page.keyboard.press('Minus');
  await page.keyboard.press('PageDown');
  await page.mouse.move(450,360);await page.mouse.down();
  await page.mouse.move(960,138,{steps:16});
  await page.mouse.up();
  await atRest(page);
  const moved=await status();
  expect(moved).toMatchObject(upper);
  expect(moved.range).toBeLessThan(1.21);
  expect(moved.range).toBeGreaterThan(.85);
  await page.evaluate(()=>window.__MINAS__!.visit('throne',true));
  await atRest(page);
  expect(await status()).toMatchObject({hall:true,upper:false,faces:6,collision:false,pan:true,error:0});
  await page.evaluate(()=>window.__MINAS__!.visit('anor',false));
  await atRest(page);
  expect(await status()).toMatchObject(upper);
});

test('integrates one instant, then resumes the street without skipping steps',async({page})=>{
  await page.setViewportSize({width:800,height:500});
  await page.goto('/?view=potters&hud=off');
  await page.waitForFunction(()=>window.__MINAS__?.detailReady&&window.__MINAS__.readyToCapture,
    undefined,{timeout:85000});
  const result=await page.evaluate(async()=>{
    const app=window.__MINAS__!,pipe=app.pipeline;
    const draw=pipe.render.bind(pipe);
    type Tap={count:number;scene:number;life?:number};
    const taps:Tap[]=[],live:Tap[]=[];
    pipe.render=(time,life,fade,id)=>{
      draw(time,life,fade,id);
      (id?taps:live).push({count:pipe.sampleCount,scene:app.atmosphere.light.time.value,life});
    };
    const next=()=>new Promise(requestAnimationFrame);
    await next();
    const before=live.at(-1)!;
    const shoot=async(moment?:number)=>{
      taps.length=0;live.length=0;
      const image=await app.photograph(moment);
      await next();
      const pixels=await createImageBitmap(image);
      const canvas=document.createElement('canvas');
      canvas.width=pixels.width;canvas.height=pixels.height;
      const ctx=canvas.getContext('2d')!;
      ctx.drawImage(pixels,0,0);pixels.close();
      return {taps:[...taps],after:live[0],data:ctx.getImageData(0,0,canvas.width,canvas.height).data};
    };
    const same=await shoot();
    const one=await shoot(26.75),two=await shoot(26.75),later=await shoot(27.5);
    const diff=(a:Uint8ClampedArray,b:Uint8ClampedArray)=>{
      let sum=0;
      for(let i=0;i<a.length;i++)sum+=Math.abs(a[i]-b[i]);
      return sum/a.length;
    };
    return {before,after:same.after,still:same.taps,pose:one.taps,
      repeated:diff(one.data,two.data),changed:diff(one.data,later.data),
      gl:app.renderer.getContext().getError()};
  });
  const {before,after,still,pose,repeated,changed,gl}=result;
  expect(gl).toBe(0);
  expect(before.life).toBeGreaterThan(0);
  expect(still.map(s=>s.count)).toEqual([1,2,3,4,5,6,7,8]);
  for(const tap of still){
    expect(tap.life).toEqual(before.life);
    expect(tap.scene).toEqual(before.scene);
  }
  expect(after.count).toBe(1);
  expect(after.life!).toBeGreaterThan(before.life!);
  expect(after.life!-before.life!).toBeLessThanOrEqual(.10001);
  expect(after.scene).toBeGreaterThan(before.scene);
  expect(pose).toHaveLength(8);
  expect(pose.every(tap=>tap.life===26.75&&tap.scene===26.75)).toBe(true);
  expect(repeated).toBeLessThan(.02);
  expect(changed).toBeGreaterThan(.1);
});


test('reflects the market canopy in the glaze and reuses the six views until light changes',async({page})=>{
  await page.setViewportSize({width:980,height:612});
  await page.goto('/?view=potters&hud=off');
  await page.waitForFunction(()=>window.__MINAS__?.detailReady&&window.__MINAS__.readyToCapture,
    undefined,{timeout:85000});
  const state=()=>page.evaluate(()=>{
    const a=window.__MINAS__!,light=a.atmosphere.light,cube=light.stallMap.value;
    return {faces:cube?.image?.length??0,blend:light.stallBlend.value,
      centre:light.stallCentre.value.toArray(),version:cube?.pmremVersion??-1,
      error:a.renderer.getContext().getError()};
  });
  const first=await state();
  expect(first).toMatchObject({faces:6,blend:1,error:0});
  expect(first.centre[1]).toBeCloseTo(72.394,3);
  await page.evaluate(()=>window.__MINAS__!.photograph(2.5).then(()=>null));
  expect(await state()).toEqual(first);
  await page.evaluate(()=>window.__MINAS__!.setLight('evening',false));
  await page.waitForFunction(()=>window.__MINAS__?.readyToCapture);
  const sunset=await state();
  expect(sunset).toMatchObject({faces:6,centre:first.centre,error:0});
  expect(sunset.version).toBeGreaterThan(first.version);
  const lamps=()=>page.evaluate(()=>window.__MINAS__!.scene.getObjectByName('Market oil lamps')?.visible);
  expect(await lamps()).toBe(false);
  await page.keyboard.press('l');
  await page.waitForFunction(()=>window.__MINAS__?.readyToCapture);
  expect(await lamps()).toBe(true);
  expect((await state()).version).toBeGreaterThan(sunset.version);
  await page.keyboard.press('l');
  await page.waitForFunction(()=>window.__MINAS__?.readyToCapture);
  expect(await lamps()).toBe(false);
  await page.evaluate(()=>window.__MINAS__!.visit('arrival',true));
  await page.waitForFunction(()=>window.__MINAS__?.readyToCapture);
  expect(await state()).toMatchObject({faces:0,blend:0,error:0});
});
