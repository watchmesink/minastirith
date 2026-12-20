// Prepare the film and photographs. The viewer can be unpacked separately.
// The album only embeds small proofs. Full prints, movies and the HTML files stay
// independent, so selecting one item never makes the browser load the others.
import { constants } from 'node:fs';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import sharp from 'sharp';
import { scenes, times, posters, panoramas } from './places.mjs';

const [film,stills,tall,folder,wide=dirname(tall||".")]=process.argv.slice(2);
if(!folder||!film.endsWith('.json'))
  throw Error('Usage: node scripts/album/build.mjs film.json stills/ posters/ unpacked-folder/ [widescreen-source/]');
const json=async path=>JSON.parse(await readFile(path,'utf8'));
const source=path=>readFile(new URL(path,import.meta.url),'utf8');
const dest=resolve(folder);
await mkdir(dest,{recursive:true});
const {fps,frames,shots,revision}=await json(film);
const {viewpoints,revision:scene}=await json('public/scene-manifest.json');
const cameras=new Set(viewpoints.map(p=>p.id));
if(revision!==scene||!shots.every(shot=>shot.title&&cameras.has(shot.view)))
  throw Error('Use an annotated film recorded on this scene revision.');
const prints=['','-1080p'].map(suffix=>film.slice(0,-5)+suffix+'.mp4');
const movies=['Minas-Tirith.mp4','Minas-Tirith-1080p.mp4'];
async function place(file,name){
  const to=join(dest,name);
  if(resolve(file)===to)return;
  await mkdir(dirname(to),{recursive:true});
  await copyFile(file,to,constants.COPYFILE_FICLONE);
}
for(const [index,file] of prints.entries()){
  const info=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0',
    '-show_entries','stream=nb_frames,width,r_frame_rate:chapter=start_time:chapter_tags=title','-of','json',file]));
  const [track]=info.streams;
  if(+track.nb_frames!==frames||track.r_frame_rate!==fps+'/1'||track.width!==[3840,1920][index]||
    info.chapters.length!==shots.length||shots.some(({first,title},i)=>
      Math.abs(info.chapters[i].start_time-first/fps)>.001||info.chapters[i].tags.title!==title))
    throw Error('Mismatched film or chapter list: '+file);
}
sharp.concurrency(2);
const webp=async (image,quality=85)=>'data:image/webp;base64,'+(await image.webp({quality}).toBuffer()).toString('base64');
// One decode of the small print, in display order. Each chapter points to
// its real first frame, even when the picture shown in the strip is mid-shot.
const width=512,height=288,size=width*height*3;
const selected=shots.map(({referenceFrame})=>'eq(n,'+referenceFrame+')').join('+');
const strip=execFileSync('ffmpeg',['-v','error','-threads','3','-i',prints[1],'-vf',
  `select='${selected}',scale=${width}:${height}:flags=lanczos+accurate_rnd+full_chroma_int`,
  '-fps_mode','passthrough','-pix_fmt','rgb24','-f','rawvideo','-'],{maxBuffer:size*(shots.length+1)});
if(strip.length!==shots.length*size)throw Error('Missing a chapter preview');
const chapters=[];
for(const [i,{view,first,title,light,referenceFrame}] of shots.entries()){
  const data=strip.subarray(size*i,size*(i+1));
  const preview=await webp(sharp(data,{raw:{width,height,channels:3}}));
  chapters.push({view,title,light,preview,start:first/fps,still:referenceFrame/fps});
}
const photos=[];
async function collect(directory,prefix,group,views,subdir,w,h,format=''){
  const {records,errors}=await json(join(directory,`final-${prefix}captures.json`));
  if(errors.length)throw Error('Source capture has errors in '+directory);
  for(const [view,label] of Object.entries(views)){
    const take=records.find(r=>r.view===view);
    const key=prefix+view+'.png',filename=format+key;
    const file=format==='print-'?join(wide,'typeset',key):join(directory,'final-'+key);
    const original=sharp(file);
    const {width,height}=await original.metadata();
    if(width!==w||height!==h||take?.revision!==scene||!cameras.has(view)||
        take.renderSize[0]!==w||take.renderSize[1]!==h||take.stage!=='final'||
        !(take.light in times)||take.quality!=='high'||take.samples!==16||take.clipped||take.glError||
        (prefix&&prefix!==take.light+'-'))
      throw Error('Invalid capture or metadata for '+file);
    const path=subdir+'/'+filename;
    const title=prefix&&!format?label+' · '+times[take.light]:label;
    const preview=await webp(original.resize(w/h>2?1000:w>h?768:420));
    photos.push({group,view,title,light:take.light,width,height,path,preview});
    await place(file,path);
  }
}
for(const [number,light,view,label] of posters)
  await collect(join(wide,'prints'),light+'-','Posters',{[view]:number+' · '+label},'Posters',6000,3375,'print-');
for(const [light,view,label] of panoramas)
  await collect(join(wide,'panorama'),light+'-','Cinema',{[view]:label},'Stills',5160,2160,'cinema-');
for(const [,light,view,label] of posters)
  await collect(join(wide,'prints'),light+'-','Wallpapers',{[view]:label},'Stills',6000,3375,'wallpaper-');
for(const [group,views] of Object.entries(scenes))
  await collect(stills,'',group,views,'Stills',3840,2160);
for(const light of Object.keys(times))
  await collect(stills,light+'-','Portraits',{'high-ledge':'A ledge on Mindolluin'},'Stills',1920,4320);
for(const view of ['watch','high-ledge'])for(const light of Object.keys(times))
  await collect(tall,light+'-','Tall posters',{[view]:scenes.Citadel[view]??scenes.Countryside[view]},'Posters',2016,6000);
if(photos.length!==61||new Set(photos.map(p=>p.path)).size!==photos.length)
  throw Error('Incomplete album or conflicting file names');
await place('public/fonts/CormorantGaramond-OFL.txt','public/fonts/CormorantGaramond-OFL.txt');
await place('THIRD-PARTY-NOTICES.md','THIRD-PARTY-NOTICES.md');
await place('docs/START.txt','START.txt');
for(const name of ['three','meshoptimizer']){
  const license='public/licenses/'+name+'.txt';
  await place(license,license);
}
for(const [i,print] of prints.entries())await place(print,movies[i]);

const cover=await webp(sharp(join(stills,'final-watch.png')).resize(2560),90);
const font='data:font/ttf;base64,'+(await readFile('public/fonts/CormorantGaramond.ttf')).toString('base64');
const data={movies,chapters,photos,duration:frames/fps,times};
const fields={
  style:(await source('screen.css')).replace('@FONT@',font),
  icon:'data:image/svg+xml;base64,'+(await readFile('public/favicon.svg')).toString('base64'),
  cover, data:JSON.stringify(data).replaceAll('<','\\u003c'), script:await source('screen.js')
};
const target=join(dest,'Gallery.html');
const html=(await source('screen.html')).replace(/@([a-z]+)@/g,(_,key)=>{
  if(!(key in fields))throw Error('Unknown template field '+key);
  return fields[key];
});
await writeFile(target,html);
console.log(`${target} · ${chapters.length} chapters, ${photos.length} photographs · ${(Buffer.byteLength(html)/2**20).toFixed(1)} MiB`);
