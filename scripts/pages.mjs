// Build the GitHub Pages tree separately from dist/, which may contain
// large standalone HTMLs, print masters and other private working files.
import { strict as assert } from 'node:assert';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { copyFile, mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import { build } from 'vite';
import sharp from 'sharp';

const [album,output,readyMovies]=process.argv.slice(2);
if(!album||!output)throw Error('Usage: npm run pages -- <unpacked album> <new directory> [pre-encoded streams]');
const src=resolve(album),out=resolve(output),city=join(out,'city'),media=join(out,'media');
const web='https://watchmesink.github.io/minastirith/';
const repo='https://github.com/watchmesink/minastirith';
// Pages can be published from a feature branch before its notes reach main.
// Keep the atlas and credits tied to the same revision as the city.
const ref=existsSync('.git')?execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim():'main';
const source=`${repo}/blob/${ref}`;
const read=file=>readFile(file,'utf8');
const {revision,viewpoints}=JSON.parse(await read('public/scene-manifest.json'));
const release=repo+'/releases/download/v'+revision+'/';
const book=await read(join(src,'Gallery.html'));
const index=book.match(/<script id="index" type="application\/json">([^<]+)<\/script>/);
assert(index,'Build the offline album first');
const data=JSON.parse(index[1]);
assert.equal(data.photos.length,61);
assert.equal(data.chapters.length,16);
assert([...data.photos,...data.chapters].every(p=>viewpoints.some(v=>v.id===p.view)));
assert.equal(data.duration,96);
await mkdir(out); // Require a new target. Never empty an existing site or checkout.
await mkdir(media);
await writeFile(join(out,'.nojekyll'),'');
await build({build:{outDir:city,emptyOutDir:false}});
assert.equal(JSON.parse(await read(join(city,'scene-manifest.json'))).revision,revision);
const textFile=async(name,source)=>writeFile(join(out,name),source);
const tags=(path,title,summary)=>`
  <meta property="og:url" content="${web}${path}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${summary}">
  <meta property="og:image" content="${web}preview.jpg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">`;

// The viewer and the atlas share their base directory, fonts and lightweight
// links. Keep all routing relative so a copied site also works under a prefix.
const extras=`<nav class="exhibit-links" aria-label="Other ways to explore">
  <a href="../">Film and photographs</a>
  <a href="./Seven-Circles.html" hreflang="en">Illustrated atlas</a>
</nav>`;
const viewer=(await read(join(city,'index.html')))
  .replace('</head>',tags('city/','Minas Tirith · The White City','Fly through the seven circles and see the Pelennor Fields from the Citadel.')+`
  <style>
    #loading, #fatal-error {background-image:linear-gradient(#0b171c94,#07171dca),url('../media/cover-1600.webp');background-size:cover;background-position:72% 45%}
    .exhibit-links {display:flex;flex-wrap:wrap;justify-content:center;gap:8px 26px;margin-top:clamp(20px,5vh,60px);font-size:13px}
    .exhibit-links a {color:var(--white);text-underline-offset:5px;text-decoration-color:#efcf9199}
    .exhibit-links a:is(:hover,:focus-visible) {color:var(--gold)}
    #loading,#fatal-error {overflow:auto;justify-content:safe center}
  </style>
</head>`)
  .replace('<span id="loading-percent">0%</span></p>',m=>m+extras)
  .replace(/<button id="retry-button"[^]*?<\/button>/,m=>m+extras)
  .replace('<div class="source-links">',m=>m+'<a href="../" hreflang="en">Film and photographs ↗</a>');
assert.equal(viewer.split('class="exhibit-links"').length,3);
await textFile('city/index.html',viewer);

const atlas=(await read('docs/seven-circles.html'))
  .replace('<body id="top">','<body id="top" data-viewer="./">')
  .replace('href="data:,"','href="./favicon.svg"')
  .replaceAll('href="../?', 'href="./?')
  .replace(/href="((?:(?:SOURCES|RENDERER)-[\d.]+|DEFENCES-AND-HALLOWS)\.md)"/g,`href="${source}/docs/$1"`)
  .replace('</head>',tags('city/Seven-Circles.html','Minas Tirith · Atlas','Explore the Citadel plan, a cross-section of the seven circles and the streets of the White City.')+'\n</head>');
assert(atlas.includes('data-viewer="./"'));
await textFile('city/Seven-Circles.html',atlas);
await textFile('city/seven-circles.css',(await read('docs/seven-circles.css')).replace('../public/fonts/','./fonts/'));
for(const script of ['seven-circles.js','seven-circles-data.js'])
  await copyFile(join('docs',script),join(city,script));
await mkdir(join(city,'validation'));
for(const report of ['plan','views']){
  const path=`validation/${report}-${revision}.json`;
  await copyFile(join('docs',path),join(city,path));
}
const plates='comparisons/'+revision;
await mkdir(join(city,plates),{recursive:true});
const pairs=(await readdir(join('docs',plates))).filter(f=>f.endsWith('.webp'));
assert.equal(pairs.length,78);
for(const f of pairs)await copyFile(join('docs',plates,f),join(city,plates,f));

const comparisons='comparisons/defences';
await mkdir(join(city,comparisons));
const gallery=(await read(join('docs',comparisons,'index.html')))
  .replace('href="data:,"','href="../../favicon.svg"')
  .replace('<body>','<body data-viewer="../../">');
await textFile('city/'+comparisons+'/index.html',gallery);
for(const name of await readdir(join('docs',comparisons))){
  if(name.endsWith('.webp'))await copyFile(join('docs',comparisons,name),join(city,comparisons,name));
}

sharp.concurrency(3);
const cover=join(src,'Stills/watch.png');
await sharp(cover).resize(1200,630).jpeg({quality:90,mozjpeg:true}).toFile(join(out,'preview.jpg'));
for(const width of [960,1600,2560])
  await sharp(cover).resize(width).webp({quality:89}).toFile(join(media,'cover-'+width+'.webp'));

// Use the exact same chapter frames as the local exhibition. Split thumbnails
// so the first visit only downloads the visible series and its neighbours.
for(const [i,item] of [...data.chapters,...data.photos].entries()){
  const path='media/preview-'+i+'.webp';
  assert(item.preview.startsWith('data:image/webp;base64,'));
  await writeFile(join(out,path),Buffer.from(item.preview.split(',')[1],'base64'));
  item.preview=path;
}
for(const item of data.photos){
  assert(/^(Stills|Posters)\/[a-z\d-]+\.png$/.test(item.path));
  const series=item.path.startsWith('Posters/')?'poster-':'photo-';
  const path='media/'+series+basename(item.path,'.png')+'.webp';
  const info=await sharp(join(src,item.path)).webp({quality:92,effort:4,smartSubsample:true}).toFile(join(out,path));
  assert.equal(info.width,item.width);
  assert.equal(info.height,item.height);
  item.path=path;
}
assert.equal(new Set(data.photos.map(p=>p.path)).size,data.photos.length);
console.log('Public album prepared with',data.photos.length,'full-resolution photographs');


// Pages serves progressive MP4 with range requests. The two high-bitrate
// masters and the lossless PNG set stay in the release.
data.city='./city/';
data.movies=['media/film-1080p.mp4','media/film-720p.mp4'];
for(const [i,name] of data.movies.entries()){
  const target=join(out,name);
  if(readyMovies){
    await copyFile(join(readyMovies,basename(name)),target);
  }else{
    execFileSync('ffmpeg',['-v','error','-i',join(src,'Minas-Tirith-1080p.mp4'),
      '-map','0:v:0','-an','-map_chapters','0','-map_metadata','0',
      ...(i?['-vf','scale=1280:720:flags=lanczos']:[]),
      '-c:v','libx264','-threads','5','-preset','medium','-crf',i?'19':'18',
      '-maxrate',i?'3150k':'7500k','-bufsize',i?'5200k':'10000k','-pix_fmt','yuv420p',
      '-g','48','-keyint_min','12','-force_key_frames','chapters',
      '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
      '-movflags','+faststart',target]);
  }
  const {chapters,streams}=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0',
    '-show_entries','stream=width,height,duration,nb_frames:chapter=start_time:chapter_tags=title','-of','json',target]));
  assert.equal(streams[0].height,i?720:1080);
  assert.equal(+streams[0].nb_frames,data.duration*24);
  assert.equal(+streams[0].duration,data.duration);
  assert.equal(chapters.length,data.chapters.length);
  assert(chapters.every((v,n)=>v.tags.title===data.chapters[n].title&&
    Math.abs(+v.start_time-data.chapters[n].start)<.001));
}

const fields={
  style:(await read('scripts/album/screen.css')).replace('@FONT@','city/fonts/CormorantGaramond.ttf'),
  icon:'city/favicon.svg',cover:'media/cover-1600.webp',
  data:JSON.stringify(data).replaceAll('<','\\u003c'),script:await read('scripts/album/screen.js')
};
const summary='Explore the seven circles of Minas Tirith in 3D, visit the Citadel and watch the short film.';
const downloads=`
  <a href="${release}Minas-Tirith.mp4">4K film ↓</a>
  <a href="${release}Minas-Tirith-offline.zip">Offline viewer and atlas ↓</a>
  <a href="${release}Minas-Tirith-widescreen.zip">Widescreen PNGs ↓</a>
  <a href="${release}Minas-Tirith-album.zip">Complete album ↓</a>
  <a href="${repo}/releases/tag/v${revision}">Downloads</a>
  <a href="${repo}">GitHub</a>
  <a href="${source}/THIRD-PARTY-NOTICES.md">Credits and licences</a>`;
const albumHTML=(await read('scripts/album/screen.html'))
  .replace('<title>',`<meta name="description" content="${summary}">${tags('','Minas Tirith · The Seven Circles',summary)}
  <title>`)
  .replace('class="cover"',`class="cover" fetchpriority="high" srcset="media/cover-960.webp 960w, media/cover-1600.webp 1600w, media/cover-2560.webp 2560w" sizes="(max-width: 760px) 1100px, 100vw"`)
  .replaceAll('Seven-Circles.html','city/Seven-Circles.html')
  .replace('Minas-Tirith.html?view=watch&amp;light=daylight','city/')
  .replace(/(<button id="play"[^]*?<\/button>)\s*(<a class="outline" href="city\/"[^]*?<\/a>)/,
    (_,button,link)=>link.replace('class="outline"','class="primary"')+'\n      '+
      button.replace('class="primary"','class="outline"'))
  .replace('4K · 24 fps','Full HD · 24 fps')
  .replace('>1080p</button>','>720p</button>').replace('>4K</button>','>1080p</button>')
  .replace('<a href="#top">Back to top',`<a href="city/?tour=1&amp;hud=off">Guided flight</a>
  <a href="city/?tour=defences">From the Great Gate to the Hallows</a>
  <a href="city/comparisons/defences/">Compare the reconstructions</a>${downloads}
  <a href="#top">Back to top`)
  .replace('</style>',`
    #runtime {font-size:.87em;color:var(--cloud);opacity:.86;font-variant-numeric:tabular-nums}
    #play {background-color:#0a181aa6}
    #play:hover {background-color:#233232b8}
    .intro a.primary svg {width:1.04em;height:1.04em}
    @media(max-width:350px){.actions > * {padding:0 .7em}}
  </style>`)
  .replace(/@([a-z]+)@/g,(_,key)=>{
    assert(Object.hasOwn(fields,key),'Unrecognized template field '+key);
    return fields[key];
  });
assert(albumHTML.includes('class="primary" href="city/"'));
await textFile('index.html',albumHTML);

let bytes=0;
const paths=await readdir(out,{recursive:true,withFileTypes:true});
for(const f of paths){
  if(f.isDirectory())continue;
  const path=join(f.parentPath,f.name);
  assert(f.isFile()&&!f.name.endsWith('.map')&&!f.name.endsWith('.zip')&&!f.name.startsWith('.env'),path);
  const {size}=await stat(path);
  assert(size<100*1024**2,'Exceeds the GitHub file limit: '+path);
  bytes+=size;
}
assert(bytes<1_000_000_000,'Site exceeds the Pages size limit');
console.log(`GitHub Pages · ${revision} · ${Math.ceil(bytes/2**20)} MiB in ${out}`);
