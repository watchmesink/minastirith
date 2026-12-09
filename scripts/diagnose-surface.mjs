import {chromium} from '@playwright/test';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu']});
try{
 const page=await browser.newPage();await page.goto('http://127.0.0.1:5173/?view=alley');
 await page.waitForFunction(()=>window.__MINAS__?.ready&&window.__MINAS__?.collision.ready,{timeout:120000});
 console.log(JSON.stringify(await page.evaluate(async()=>{
  const a=window.__MINAS__,{Raycaster,Vector3}=await import('/node_modules/three/build/three.module.js');
  const ray=new Raycaster();
  const surfaces=[];
  for(const [x,z] of [[318,212],[311,208],[322,215],[440,0],[407,0]]){
   ray.set(new Vector3(x,60,z),new Vector3(0,-1,0));
   surfaces.push({x,z,hits:ray.intersectObject(a.content,true).slice(0,7).map(i=>({y:i.point.y,name:i.object.name,material:i.object.material.name,normal:i.face.normal.toArray(),uv:i.uv?.toArray()}))});
  }
  return surfaces;
 }),null,2));
}finally{await browser.close();}
