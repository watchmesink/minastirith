// Build the same viewer as a single file for offline use. Keep binary
// assets outside the JavaScript parser and decode on first use.
import { build } from 'vite';
import { readFile, readdir, mkdir, open, rename, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const result = await build({root, configFile:false, base:'./', logLevel:'error', build:{
  target:'es2022', write:false, rollupOptions:{output:{inlineDynamicImports:true}},
}});
const find = ext => result.output.find(o=>o.fileName.endsWith(ext));
const data = async file => (await readFile(path.join(root,'public',file))).toString('base64');
const font = 'data:font/ttf;base64,'+await data('fonts/CormorantGaramond.ttf');
const css = find('.css').source.replace(/(?:\.\.\/|\.\/|\/)fonts\/CormorantGaramond\.ttf/g,()=>font);
const files = ['scene-manifest.json','population.json'];
for (const dir of ['textures','assets']) {
  for (const file of (await readdir(path.join(root,'public',dir))).sort()) {
    // The streamer swaps the always resident shell for the high detail kit.
    if (/\.(webp|gz|glb)$/.test(file) && !file.endsWith('-mid.glb')) files.push(dir+'/'+file);
  }
}
const icon = 'data:image/svg+xml;base64,'+await data('favicon.svg');
const script = find('.js').code.replace(/<\/script/gi,'<\\/script');
const html = find('.html').source.replace('./favicon.svg',()=>icon)
  .replace(/<link rel="preload"[^>]+>/g,'')
  .replace(/<script type="module"[^>]*><\/script>/,'')
  .replace(/<link rel="stylesheet"[^>]*>/,()=>'<style>'+css+'</style>');
const end=html.lastIndexOf('</body>');
if(end<0 || !html.includes(font) || !html.includes(icon) || /<script [^>]*\bsrc=/.test(html))
  throw Error('The Vite entry or its offline font and icon changed. Check the standalone template.');
const bootstrap=`<script type="module">
  {
    const urls = new Map();
    window.minasLocalAsset = path => {
      // GLTFLoader also asks for the base directory. All the embedded
      // binary scenes are self-contained and never fetch from this URL.
      if (path === 'assets/') return './assets/';
      if (urls.has(path)) return urls.get(path);
      const block = document.getElementById('mt:'+path);
      if (!block) throw new Error('Missing offline asset: '+path);
      const mime = path.endsWith('.webp') ? 'image/webp' : 'application/octet-stream';
      let bytes;
      if (Uint8Array.fromBase64) bytes=Uint8Array.fromBase64(block.textContent);
      else {
        const raw=atob(block.textContent);
        bytes=new Uint8Array(raw.length);
        for(let i=0;i<raw.length;i++) bytes[i]=raw.charCodeAt(i);
      }
      const url = URL.createObjectURL(new Blob([bytes],{type:mime}));
      block.remove();
      urls.set(path,url);
      return url;
    };
  }
  ${script}
</script>`;
const dir=path.join(root,'dist');
await mkdir(dir,{recursive:true});
const target=path.join(dir,'Minas-Tirith.html');
const tmp=target+'.'+process.pid+'.tmp';
// A single concatenated HTML string approaches V8's maximum string
// length. Write one resource at a time and publish only a complete file.
try {
  const file=await open(tmp,'wx');
  try {
    await file.writeFile(html.slice(0,end));
    for (const license of ['licenses/three.txt','licenses/meshoptimizer.txt','fonts/CormorantGaramond-OFL.txt']) {
      const notice=await readFile(path.join(root,'public',license),'utf8');
      await file.writeFile(`<script type="text/plain" id="notice:${license}">\n${notice.replace(/<\/script/gi,'<\\/script')}\n</script>\n`);
    }
    for (const key of files) {
      if(!/^[a-zA-Z0-9./_-]+$/.test(key)) throw Error('Unexpected filename '+key);
      await file.writeFile(`<script type="application/octet-stream" id="mt:${key}">`);
      await file.writeFile(await data(key),'ascii');
      await file.writeFile('</script>\n');
    }
    await file.writeFile(bootstrap+html.slice(end));
  } finally {
    await file.close();
  }
  await rename(tmp,target);
} finally {
  await rm(tmp,{force:true});
}
console.log('Standalone viewer written to dist/Minas-Tirith.html');
