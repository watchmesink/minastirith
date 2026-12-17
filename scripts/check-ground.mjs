// Check surface height, local normal and vegetation exclusions on every
// landscape layer. The optional reference is the same scene with the old
// Map-of-arrays index. One digest covers the raw float64 results, including
// misses. The camera must trigger the deferred high ledge before sampling.
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile,writeFile } from 'node:fs/promises';

const url=process.env.MINAS_URL||'http://127.0.0.1:5173/';
const out=process.env.MINAS_OUT||'docs/validation/ground-3019.21.json';
const args=['--enable-gpu','--ignore-gpu-blocklist'];
if(process.platform==='darwin')args.push('--use-angle=metal');
const browser=await chromium.launch({channel:'chrome',headless:true,args});

async function measure(base){
  const page=await browser.newPage({viewport:{width:1056,height:660},deviceScaleFactor:1});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try {
    await page.goto(new URL('?view=high-ledge&hud=off',base).href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>{
      const a=window.__MINAS__;
      return a?.detailReady&&a.readyToCapture&&a.cover.cliffs.length===0;
    },null,{timeout:120000});
    const record=await page.evaluate(async()=>{
      const a=window.__MINAS__,ground=a.cover.ground;
      const layers=[...ground.layers,...ground.water,...a.cover.lawns.layers,...a.cover.paving.layers];
      const normal=a.camera.position.clone();
      const draws=12000,boundary=7;
      const values=new Float64Array(5*layers.length*(draws+boundary));
      let seed=14859,n=0,hits=0,bins=0,references=0,indexBytes=0,triangles=0;
      const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
      for(const layer of layers){
        const {box:{min,max},cell}=layer;
        triangles+=layer.triangles.length/10;
        if(layer.grid){
          bins+=layer.grid.size;
          for(const bucket of layer.grid.values())references+=bucket.length;
        }else{
          bins+=layer.starts.length-1;
          references+=layer.ids.length;
          indexBytes+=layer.ids.byteLength+layer.starts.byteLength+(layer.bounds?.byteLength??0);
        }
        for(let k=-boundary;k<draws;k++){
          const x=k===-7?min.x:k===-6?max.x:k===-5?0:k===-4?cell:k===-3?-cell:min.x+(max.x-min.x)*rand();
          const z=k===-7?min.z:k===-6?max.z:k===-2?0:k===-1?cell:min.z+(max.z-min.z)*rand();
          normal.set(0,0,0);
          const y=layer.elevation(x,z,-Infinity,normal);
          if(Number.isFinite(y))hits++;
          values[n++]=y;
          values[n++]=normal.x;
          values[n++]=normal.y;
          values[n++]=normal.z;
          values[n++]=ground.occupied(x,z,y,.42)?1:0;
        }
      }
      const digest=await crypto.subtle.digest('SHA-256',values);
      return {
        revision:a.manifest.revision,layout:indexBytes?'packed':'lists',
        layers:layers.length,triangles,bins,references,indexBytes:indexBytes||null,
        samples:n/5,hits,sha256:Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')
      };
    });
    assert.deepEqual(errors,[]);
    return record;
  } finally {await page.close();}
}

try{
  const reference=process.env.MINAS_REFERENCE?await measure(process.env.MINAS_REFERENCE)
    :JSON.parse(await readFile(out,'utf8')).reference;
  const current=await measure(url);
  assert.equal(reference.layout,'lists');
  assert.equal(current.layout,'packed');
  assert(current.references<reference.references);
  for(const key of ['revision','triangles','layers','samples','hits','sha256'])
    assert.equal(current[key],reference[key],key);
  await writeFile(out,JSON.stringify({browser:browser.version(),reference,current},null,2)+'\n');
  console.log('All surface samples match',current);
}finally{await browser.close();}
