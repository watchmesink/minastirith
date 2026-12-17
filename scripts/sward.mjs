// Offline only. Project the short grass beneath the individual animated
// blades in the court. The two maps must retain exactly the same scale.
import { cache, target } from './polyhaven.mjs';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

const run=promisify(execFile);
const name='Grass005_1K-JPG',file=join(cache,name+'.zip');
const digest='58a7fb7f32c44a86879483325b62781d04e0ab8f70b0f70ede36c8f1726f8a22';
const valid=async()=>createHash('sha256').update(await readFile(file)).digest('hex')===digest;
if(!await valid().catch(()=>false)){
  await run('curl',['-fsSL','--retry','3','--max-time','180',
    'https://ambientcg.com/get?file='+name+'.zip','-o',file]);
  if(!await valid())throw Error('Grass 005 source checksum changed');
}
for(const [src,map] of [['Color','color'],['NormalGL','normal']]){
  const {stdout}=await run('unzip',['-p',file,name+'_'+src+'.jpg'],{encoding:'buffer',maxBuffer:8*1024*1024});
  await sharp(stdout).webp({quality:93,effort:6,smartSubsample:true}).toFile(join(target,'sward-'+map+'.webp'));
}
