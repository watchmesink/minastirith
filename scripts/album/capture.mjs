import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { scenes, times, posters, panoramas } from './places.mjs';

// Keep one browser at a time. Capture logs travel with each format and the
// album checks their scene revision, light, sample count and camera IDs.
const base=process.argv[2]||'output/album';
function capture(folder,width,height,views,light=''){
  const env={...process.env,MINAS_OUT:join(base,folder),MINAS_WIDTH:String(width),
    MINAS_HEIGHT:String(height),MINAS_LIGHT:light,MINAS_ZOOM:'1',MINAS_HUD:'off',MINAS_QUALITY:'high'};
  execFileSync(process.execPath,['scripts/capture-views.mjs','final',views.join(',')],{env,stdio:'inherit'});
}
capture('stills',3840,2160,Object.values(scenes).flatMap(group=>Object.keys(group)));
for(const light of Object.keys(times))capture('stills',1920,4320,['high-ledge'],light);
for(const light of Object.keys(times))capture('posters',2016,6000,['high-ledge','watch'],light);

for(const light of Object.keys(times)){
  capture('prints',6000,3375,posters.filter(row=>row[1]===light).map(row=>row[2]),light);
  capture('panorama',5160,2160,panoramas.filter(row=>row[0]===light).map(row=>row[1]),light);
}
execFileSync(process.execPath,['scripts/album/posters.mjs',join(base,'prints'),join(base,'typeset')],{stdio:'inherit'});
