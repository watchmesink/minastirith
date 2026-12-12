// Bundle the existing viewer as a self-contained HTML file for local review.
// The usual Vite deployment keeps streaming individual assets over HTTP.
import { build } from 'vite';
import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const result = await build({root, configFile:false, base:'./', logLevel:'error', build:{
  target:'es2022', write:false, rollupOptions:{output:{inlineDynamicImports:true}},
}});
const find = ext => result.output.find(o=>o.fileName.endsWith(ext));
let html = find('.html').source;
const data = async file => (await readFile(path.join(root,'public',file))).toString('base64');
const font = 'data:font/ttf;base64,'+await data('fonts/CormorantGaramond.ttf');
const css = find('.css').source.replace(/\.\.\/fonts\/CormorantGaramond.ttf/g,font);
const files = ['scene-manifest.json','population.json'];
for (const dir of ['textures','assets']) {
  for (const file of await readdir(path.join(root,'public',dir))) {
    if (/\.(webp|gz|glb)$/.test(file) && !file.endsWith('-mid.glb')) files.push(dir+'/'+file);
  }
}
// These non-executable blocks stay out of the JavaScript parser. Decode
// only the files requested by the streamer and release the source text.
const blocks=[];
for(const file of files) {
  if(!/^[a-zA-Z0-9./_-]+$/.test(file)) throw Error('Unexpected filename '+file);
  blocks.push(`<script type="application/octet-stream" id="mt:${file}">${await data(file)}</script>`);
}
const icon = 'data:image/svg+xml;base64,'+await data('favicon.svg');
const script = find('.js').code.replace(/<\/script/gi,'<\\/script');
html=html.replace('./favicon.svg',icon).replace(/<link rel="preload"[^>]+>/g,'')
  .replace(/<script type="module"[^>]*><\/script>/,'')
  .replace(/<link rel="stylesheet"[^>]*>/,()=>'<style>'+css+'</style>')
  .replace('</body>',()=>`${blocks.join('\n')}
  <script type="module">
    {
      const urls = new Map();
      window.minasLocalAsset = path => {
        if (urls.has(path)) return urls.get(path);
        const block = document.getElementById('mt:'+path);
        if (!block) return;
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
  </script></body>`);
const dir=path.join(root,'dist');
await mkdir(dir,{recursive:true});
await writeFile(path.join(dir,'Minas-Tirith.html'),html);
console.log('Standalone viewer written to dist/Minas-Tirith.html');
