import { test,expect } from '@playwright/test';
import sharp from 'sharp';

test('the oil lamp lights the maker, the customer and the counter without lighting the next shop',async({page})=>{
  await page.setViewportSize({width:960,height:576});
  await page.goto('/?view=lamp-shop&light=night&hud=off');
  await page.waitForFunction(()=>window.__MINAS__?.detailReady&&window.__MINAS__.readyToCapture);
  const result=await page.evaluate(async()=>{
    const app=window.__MINAS__!,pipe=app.pipeline;
    const render=pipe.render,light=app.atmosphere.light.handLamp.value;
    const exposure=async()=>{
      const bitmap=await createImageBitmap(await app.photograph(2.5));
      const canvas=document.createElement('canvas');
      canvas.width=bitmap.width;canvas.height=bitmap.height;
      const ctx=canvas.getContext('2d')!;
      ctx.drawImage(bitmap,0,0);bitmap.close();
      const mean=(u:number,v:number)=>{
        const rgba=ctx.getImageData(u*canvas.width-6,v*canvas.height-6,12,12).data;
        const sum=[0,0,0,0];
        for(let i=0;i<rgba.length;i++)sum[i%4]+=rgba[i]/144;
        return sum;
      };
      return [mean(.37,.63),mean(.31,.68),mean(.49,.72),mean(.73,.35),mean(.045,.33)];
    };
    const lit=await exposure();
    // Trip the same shutter, suppressing just the moving source. All
    // other lamps, poses, shadows and exposure settings remain unchanged.
    pipe.render=function(...args){
      const w=light.w;
      light.w=0;
      try{return render.apply(this,args);}finally{light.w=w;}
    };
    try{
      const dark=await exposure();
      return lit.map((rgb,i)=>rgb.map((v,k)=>v-dark[i][k]));
    }finally{pipe.render=render;}
  });
  expect(result[0][0]).toBeGreaterThan(110);
  for(const [red,,blue] of result.slice(1,4)){
    expect(red).toBeGreaterThan(12);
    expect(red).toBeGreaterThan(blue*1.35);
  }
  expect(Math.abs(result[4][0])).toBeLessThan(3);
});

test('night keeps a cool sky, a visible moon and warm windows, then returns to daylight',async({page})=>{
  await page.setViewportSize({width:960,height:600});
  await page.goto('/?view=watch&light=night&hud=off');
  const capture=async()=>{
    await page.waitForFunction(()=>window.__MINAS__?.detailReady&&window.__MINAS__.readyToCapture);
    // The scene can finish accumulating while the loading screen still fades.
    await expect(page.locator('#loading')).toBeHidden();
    expect(await page.evaluate(()=>window.__MINAS__!.renderer.getContext().getError())).toBe(0);
    return sharp(await page.screenshot()).removeAlpha().raw().toBuffer();
  };
  const night=await capture();
  await expect(page.locator('#light-label')).toHaveText('Night');
  let amber=0,moon=0,blue=0;
  for(let i=0;i<night.length;i+=3){
    const r=night[i],g=night[i+1],b=night[i+2];
    blue+=b-r;
    if(i<night.length*.16&&Math.min(r,g,b)>180)moon++;
    if(i>night.length*.4&&r>125&&r>b*1.45&&g>60)amber++;
  }
  expect(blue/(night.length/3)).toBeGreaterThan(10);
  expect(moon).toBeGreaterThan(10);
  expect(amber).toBeGreaterThan(150);
  await page.keyboard.press('l');
  await page.keyboard.press('l');
  await expect(page).toHaveURL(/light=daylight/);
  const day=await capture();
  const mean=(rgb:Buffer)=>rgb.reduce((sum,c)=>sum+c,0)/rgb.length;
  expect(mean(night)).toBeGreaterThan(15);
  expect(mean(night)).toBeLessThan(.65*mean(day));
});

test('all eight faces of each White Tower chamber agree after dark',async({page})=>{
  await page.setViewportSize({width:480,height:640});
  await page.goto('/?view=watch&light=night&hud=off');
  await page.waitForFunction(()=>window.__MINAS__?.detailReady&&window.__MINAS__.readyToCapture);
  const floors=await page.evaluate(async()=>{
    const app=window.__MINAS__!,camera=app.camera;
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})!;
    // Sample the outer half of each window, clear of the mullions,
    // cross rails and the gable in front of the east pair.
    const panes=[[5.95,33.49],[5.39,43.04],[4.46,57.16],[3.47,69.77]];
    const warmth=panes.map(()=>[] as number[]);
    for(let i=0;i<4;i++){
      const azimuth=i*Math.PI/2;
      app.teleport([-11+78*Math.cos(azimuth),267,78*Math.sin(azimuth)],[-11,267,0]);
      camera.fov=39;camera.updateProjectionMatrix();
      const image=await createImageBitmap(await app.photograph(2.5));
      canvas.width=image.width;canvas.height=image.height;
      ctx.drawImage(image,0,0);image.close();
      for(const side of [-1,1]){
        const angle=azimuth+side*Math.PI/8,x=Math.cos(angle),z=Math.sin(angle);
        panes.forEach(([r,h],j)=>{
          const p=camera.position.clone().set(-11+r*x-side*.53*z,213.36+h,r*z+side*.53*x).project(camera);
          const rgba=ctx.getImageData((1+p.x)*canvas.width/2-3,(1-p.y)*canvas.height/2-3,6,6).data;
          let sum=0;
          for(let k=0;k<rgba.length;k+=4)sum+=rgba[k]-rgba[k+2];
          warmth[j].push(sum/36);
        });
      }
    }
    return warmth;
  });
  for(const row of floors.slice(0,3))expect(Math.min(...row)).toBeGreaterThan(35);
  expect(Math.max(...floors[3])).toBeLessThan(12);
});

test('keeps the same valley, shadows and pool with or without EXT_clip_control',async({page})=>{
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{
    if(m.type()==='error'||/GL_INVALID|Shader Error|WebGL warning/i.test(m.text()))errors.push(m.text());
  });
  await page.setViewportSize({width:960,height:600});
  const capture=async(forceStandard:boolean)=>{
    await page.goto('/?view=watch&hud=off&light=daylight');
    const result=[];
    for(const view of ['watch','tree']){
      if(view!=='watch')await page.evaluate(id=>window.__MINAS__!.visit(id,true),view);
      await page.waitForFunction(id=>{
        const a=window.__MINAS__;
        return a?.currentView.id===id&&a.detailReady&&a.readyToCapture;
      },view);
      await expect(page.locator('#loading')).toBeHidden();
      const state=await page.evaluate(()=>{
        const a=window.__MINAS__!,gl=a.renderer.getContext();
        return {supported:!!gl.getExtension('EXT_clip_control'),reversed:a.camera.reversedDepth,
          sun:a.atmosphere.sun.shadow.camera.reversedDepth,gl:gl.getError()};
      });
      if(forceStandard)expect(state.supported).toBeFalsy();
      expect(state.reversed).toBe(state.supported);
      expect(state.sun).toBe(state.supported);
      expect(state.gl).toBe(0);
      // Reject a missing sky, a white frame, inverted fog or shadow acne.
      // Downsampling keeps animated drops and individual walkers out of the comparison.
      const image=await page.screenshot();
      const pixels=await sharp(image).resize(96,60).removeAlpha().raw().toBuffer();
      const mean=pixels.reduce((a,b)=>a+b,0)/pixels.length;
      expect(mean).toBeGreaterThan(38);
      expect(mean).toBeLessThan(220);
      result.push(pixels);
    }
    return result;
  };
  const native=await capture(false);
  await page.addInitScript(()=>{
    const api=WebGL2RenderingContext.prototype,get=api.getExtension,list=api.getSupportedExtensions;
    api.getSupportedExtensions=function(){return list.call(this)?.filter(x=>x!=='EXT_clip_control')??null;};
    api.getExtension=new Proxy(get,{apply(fn,ctx,args){
      return args[0]==='EXT_clip_control'?null:Reflect.apply(fn,ctx,args);
    }});
  });
  const fallback=await capture(true);
  for(const [i,a] of native.entries()){
    const error=a.reduce((sum,v,j)=>sum+Math.abs(v-fallback[i][j]),0)/a.length;
    expect(error).toBeLessThan(6);
  }
  expect(errors).toEqual([]);
});

test('does not cache a white placeholder at the first transition to the river at dusk',async({page})=>{
  let fail=true,attempts=0;
  await page.route('**/textures/dusk-sky.webp',route=>{
    attempts++;
    return fail?route.fulfill({status:503,body:'Simulated cloud atlas failure'}):route.continue();
  });
  await page.setViewportSize({width:1320,height:825});
  await page.goto('/?view=arrival');
  await page.waitForFunction(()=>window.__MINAS__?.ready&&window.__MINAS__.detailReady);
  // Evening is available for the first mirror pass, even from a daytime start.
  expect(attempts).toBe(1);
  await page.evaluate(()=>window.__MINAS__!.visit('riverbank',true));
  await page.waitForFunction(()=>window.__MINAS__?.readyToCapture);
  const before=await page.evaluate(()=>{
    const a=window.__MINAS__!,air=a.atmosphere;
    const sky=air.light.skyMap.value!.image as HTMLCanvasElement;
    const texel=sky.getContext('2d')!.getImageData(0,0,1,1).data;
    return {light:a.options.light,size:sky.width,brightest:Math.max(...texel.slice(0,3)),
      revision:air.revision,hall:air.hallRevision,mirror:air.light.mirrorLevel.value};
  });
  expect(before.light).toBe('evening');expect(before.size).toBe(1);
  expect(before.brightest).toBeLessThan(140);
  expect(before.mirror).toBeCloseTo(-4.7);
  fail=false;
  await page.locator('#toast-action').click();
  await page.waitForFunction(({revision,hall})=>{
    const a=window.__MINAS__!,air=a.atmosphere;
    return air.light.skyMap.value!.image.width>1&&air.revision>revision&&air.hallRevision>hall&&a.readyToCapture;
  },before);
  expect(attempts).toBeGreaterThan(1);
  await expect(page.locator('#toast')).toBeHidden();
  const green=await page.evaluate(async()=>{
    const blob=await window.__MINAS__!.photograph();
    const bitmap=await createImageBitmap(blob);
    const patch=document.createElement('canvas');patch.width=350;patch.height=80;
    const ctx=patch.getContext('2d')!;
    ctx.drawImage(bitmap,210,490,350,80,0,0,350,80);bitmap.close();
    const rgba=ctx.getImageData(0,0,350,80).data;
    let sum=0;
    for(let i=1;i<rgba.length;i+=4)sum+=rgba[i];
    return sum/(350*80);
  });
  expect(green).toBeGreaterThan(105);
  expect(green).toBeLessThan(231);
});
