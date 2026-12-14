import { test,expect } from '@playwright/test';
import type { InstancedMesh,WebGLRenderTarget } from 'three';

test('roots flowers in the eastern glades and integrates light through the leaves only there',async({page})=>{
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{
    if(/GL_INVALID|Shader Error|WebGL warning/i.test(message.text()))errors.push(message.text());
  });
  await page.setViewportSize({width:1152,height:720});
  await page.goto('/?view=woods&hud=off');
  await page.waitForFunction(()=>window.__MINAS__?.detailReady&&window.__MINAS__.readyToCapture);
  const stand=()=>page.evaluate(()=>{
    const a=window.__MINAS__!,air=a.atmosphere.light;
    const cover=a.cover as unknown as {
      flowers:Record<string,{mesh:InstancedMesh}>;
      ground:{elevation(x:number,z:number):number};
    };
    const roots:Record<string,number>={};
    let error=0,overflow=false;
    for(const [name,{mesh}] of Object.entries(cover.flowers)){
      const data=mesh.instanceMatrix;
      roots[name]=mesh.count;
      if(mesh.count>=data.count)overflow=true;
      for(let j=12;j<16*mesh.count;j+=16){
        const y=cover.ground.elevation(data.array[j],data.array[j+2]);
        error=Math.max(error,Math.abs(y-data.array[j+1]));
      }
    }
    const ao=a.pipeline.ao;
    const target=(ao as unknown as {target:WebGLRenderTarget}).target;
    const {width:w,height:h}=target;
    const buffer=new Uint16Array(w*h*4);
    a.renderer.readRenderTargetPixels(target,0,0,w,h,buffer);
    // Inspect the actual half-float shadow fraction recorded in blue.
    // 0x3000 = 0.125, 0x3b00 = 0.875. An unbound depth sampler would
    // collapse this distribution to one end or the other.
    let open=0,dappled=0,shade=0,invalid=0;
    for(let i=2;i<buffer.length;i+=4){
      const f=buffer[i];
      if(f>0x3c00)invalid++;
      else if(f<0x3000)open++;
      else if(f<0x3b00)dappled++;
      else shade++;
    }
    return {roots,error,overflow,invalid,open,dappled,shade,
      dew:air.woodland.value,active:ao.uniforms.inGrove.value,
      steps:ao.uniforms.fogSteps.value,near:ao.uniforms.sunDepth.value===air.localDepth.value,
      gl:a.renderer.getContext().getError()};
  });
  const first=await stand();
  expect(first).toMatchObject({overflow:false,invalid:0,active:true,near:true,gl:0});
  expect(Object.keys(first.roots).sort()).toEqual(['anemone','asphodel','litter','primrose','sage']);
  expect(Math.min(...Object.values(first.roots))).toBeGreaterThan(10);
  expect(first.error).toBeLessThan(.003);
  expect(first.dew).toBeGreaterThan(.1);
  expect(first.steps).toBeGreaterThanOrEqual(24);
  expect(first.dappled).toBeGreaterThan(512);
  expect(first.open).toBeGreaterThan(512);
  expect(first.shade).toBeGreaterThan(512);
  await page.evaluate(()=>window.__MINAS__!.visit('track',true));
  await page.waitForFunction(()=>window.__MINAS__!.readyToCapture);
  const road=await stand();
  expect(road).toMatchObject({dew:0,active:false,near:false,gl:0});
  expect(Object.values(road.roots).reduce((a,b)=>a+b,0)).toBe(0);
  await page.evaluate(()=>window.__MINAS__!.visit('woods',true));
  await page.waitForFunction(()=>window.__MINAS__!.readyToCapture);
  expect((await stand()).roots).toEqual(first.roots);
  expect(errors).toEqual([]);
});
