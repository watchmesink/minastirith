// An offline companion to the 3D viewer. Only the atlas and the 3D
// file need to travel together. Each photograph is embedded once.
import { readFile, writeFile, mkdir, readdir, rename, rm } from 'node:fs/promises';
import { basename } from 'node:path';
const root=new URL('../',import.meta.url);
const read=(name,encoding='utf8')=>readFile(new URL(name,root),encoding);
const dir='docs/comparisons/3019.21/';
const photos=(await readdir(new URL(dir,root))).filter(path=>path.endsWith('.webp')).sort();
const css=(await read('docs/seven-circles.css')).replace('../public/fonts/CormorantGaramond.ttf',
  'data:font/ttf;base64,'+await read('public/fonts/CormorantGaramond.ttf','base64'));
const license=await read('public/fonts/CormorantGaramond-OFL.txt');
const data=await read('docs/seven-circles-data.js');
const script=await read('docs/seven-circles.js');
let page=(await read('docs/seven-circles.html'))
  .replace('<link rel="stylesheet" href="seven-circles.css">',()=>'<style>'+css+'</style>')
  .replace(/ *<script defer src="seven-circles(?:-data)?\.js"><\/script>\n/g,'')
  .replace(/(src|href)="comparisons\/3019\.21\/([\w-]+)\.webp"/g,(_,kind,key)=>{
    if(!photos.includes(key+'.webp'))throw Error('Missing plate '+key);
    return `data-${kind}-key="${key}"`;
  });
if(page.includes('comparisons/3019.21/')||page.includes('seven-circles.css')||
  /<script[^>]+src=/.test(page)||!css.includes('data:font/ttf'))throw Error('Check the atlas template');
const blocks=[`<script type="text/plain" id="font-license">${license}</script>`];
async function embed(key,path){
  if(!/^[\w.-]+$/.test(key))throw Error('Unexpected resource name '+key);
  blocks.push(`<script type="application/octet-stream" id="res-${key}">${await read(path,'base64')}</script>`);
}
for(const name of photos)await embed(basename(name,'.webp'),dir+name);
const documents=new Set();
for(const match of page.matchAll(/href="((?:validation\/)?[\w.-]+\.(?:md|json))"/g)){
  const [attr,path]=match;
  const file=basename(path);
  if(!documents.has(path))await embed(file,'docs/'+path);
  documents.add(path);
  page=page.replace(attr,`data-document="${file}" download="${file}"`);
}
const init=`
(() => {
  const paths=new Map();
  function asset(key,type='image/webp'){
    if(paths.has(key))return paths.get(key);
    const block=document.getElementById('res-'+key);
    if(!block)throw Error('Missing resource '+key);
    const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(block.textContent)
      :Uint8Array.from(atob(block.textContent),ch=>ch.charCodeAt(0));
    const url=URL.createObjectURL(new Blob([bytes],{type}));
    block.remove();
    paths.set(key,url);
    return url;
  }
  window.sevenCircles.asset=asset;
  for(const img of document.querySelectorAll('[data-src-key]'))img.src=asset(img.dataset.srcKey);
  for(const a of document.querySelectorAll('[data-href-key]'))a.href=asset(a.dataset.hrefKey);
  for(const a of document.querySelectorAll('[data-document]')){
    const path=a.dataset.document;
    a.href=asset(path,path.endsWith('.json')?'application/json':'text/markdown');
  }
})();
`;
const code=[data,init,script].join('\n').replace(/<\/script/gi,'<\\/script');
page=page.replace('</body>',()=>blocks.join('\n')+'\n<script>\n'+code+'</script>\n</body>');
const target=new URL('dist/Seven-Circles.html',root);
const tmp=new URL(target.href+'.'+process.pid+'.tmp');
await mkdir(new URL('dist/',root),{recursive:true});
try{
  await writeFile(tmp,page);
  await rename(tmp,target);
}finally{await rm(tmp,{force:true});}
console.log('Offline atlas with '+photos.length+' plates written to dist/Seven-Circles.html');
