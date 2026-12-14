import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile,writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { existsSync } from 'node:fs';
import { scenes,times,posters,panoramas } from './places.mjs';

// Compare two runs of capture.mjs. A different camera, lens or moment
// would make a pixel difference ambiguous, so check the records first.
const [reference,repeat,output]=process.argv.slice(2);
if(!output)throw Error('Usage: node scripts/album/compare.mjs reference/ repeat/ report.json');

const settings=['view','position','target','fov','zoom','near','viewport','renderSize',
  'quality','light','stage','moment','samples'];
const plates=[];
const totals={pixels:0,changed:0,overThree:0,worst:0,identicalPNGs:0};
const hash=data=>createHash('sha256').update(data).digest('hex');
const rgb=async file=>sharp(file).removeAlpha().raw().toBuffer({resolveWithObject:true});

async function compare(folder,prefix,views){
  const pair=[reference,repeat].map(base=>join(base,folder));
  const reports=await Promise.all(pair.map(async path=>{
    const report=JSON.parse(await readFile(join(path,'final-'+prefix+'captures.json'),'utf8'));
    assert.deepEqual(report.errors,[]);
    assert.deepEqual(report.records.map(r=>r.view).sort(),[...views].sort());
    return new Map(report.records.map(record=>[record.view,record]));
  }));
  for(const view of views){
    const name=prefix+view+'.png';
    const [a,b]=reports.map(rows=>rows.get(view));
    for(const key of settings)assert.deepEqual(a[key],b[key],name+' · '+key);
    for(const frame of [a,b]){
      assert.equal(frame.glError,0);
      assert.equal(frame.clipped,false);
      assert.equal(frame.samples,16);
      assert.equal(frame.quality,'high');
      assert.deepEqual(frame.renderSize,frame.viewport);
    }
    const [width,height]=a.viewport;
    const raw=await Promise.all(pair.map(path=>readFile(join(path,'final-'+name))));
    const [before,after]=raw.map(hash);
    const record={folder,name,width,height,before,after,changed:0,overThree:0,meanError:0,maxError:0};
    for(const bytes of raw)assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[width,height]);
    if(before===after)totals.identicalPNGs++;
    else{
      const decoded=await Promise.all(raw.map(rgb));
      for(const {info} of decoded)assert.deepEqual([info.width,info.height,info.channels],[width,height,3]);
      const [old,now]=decoded.map(frame=>frame.data);
      let sum=0;
      for(let j=0;j<old.length;j+=3){
        const r=Math.abs(now[j]-old[j]),g=Math.abs(now[j+1]-old[j+1]),b=Math.abs(now[j+2]-old[j+2]);
        const largest=Math.max(r,g,b);
        sum+=r+g+b;
        record.maxError=Math.max(record.maxError,largest);
        if(largest>0)record.changed++;
        if(largest>3)record.overThree++;
      }
      record.meanError=+(sum/old.length).toFixed(9);
    }
    totals.pixels+=width*height;
    totals.changed+=record.changed;
    totals.overThree+=record.overThree;
    totals.worst=Math.max(totals.worst,record.maxError);
    plates.push(record);
  }
}
await compare('stills','',Object.values(scenes).flatMap(group=>Object.keys(group)));
for(const light of Object.keys(times)){
  await compare('stills',light+'-',['high-ledge']);
  await compare('posters',light+'-',['high-ledge','watch']);
}
assert.equal(plates.length,33);
// The original 33-image control has no panorama or 6K directories.
// A new pair of complete captures also checks the 21 additional exposures.
if([repeat,reference].every(dir=>existsSync(join(dir,'prints')))){
  for(const light of Object.keys(times)){
    await compare('prints',light+'-',posters.filter(row=>row[1]===light).map(row=>row[2]));
    await compare('panorama',light+'-',panoramas.filter(row=>row[0]===light).map(row=>row[1]));
  }
  assert.equal(plates.length,54);
}
await writeFile(output,JSON.stringify({
  method:'PNG SHA-256, then 8-bit RGB. Counts are pixels with any channel over the stated threshold. Mean error is per channel.',
  matched:settings,totals,plates,
},null,2)+'\n');
console.log(totals);
