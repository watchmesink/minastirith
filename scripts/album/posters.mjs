// Typeset a set of full-bleed posters in Chromium at the same physical
// resolution as the 3D renders. The companion wallpapers stay unlettered.
import { chromium } from '@playwright/test';
import { strict as assert } from 'node:assert';
import { mkdir,readFile,writeFile,rm } from 'node:fs/promises';
import { join,resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { posters } from './places.mjs';

const [folder,output]=process.argv.slice(2);
if(!output)throw Error('Usage: node scripts/album/posters.mjs <prints> <typeset>');
const width=6000,height=3375;
const dir=resolve(output);
await mkdir(dir,{recursive:true});
const font=await readFile('public/fonts/CormorantGaramond.ttf','base64');
const mast=await readFile(new URL('screen.html',import.meta.url),'utf8');
const symbol=mast.match(/<svg viewBox="-25 -29 50 58"[^]*?<\/svg>/)[0];
const rays=`<svg viewBox="0 0 310 20" aria-hidden="true">
  <path d="M0 10H250" stroke="currentColor" stroke-width="1.7"/>
  <path fill="currentColor" d="M245 10l17-4 17 4-17 4zM292 10l7-7 7 7-7 7z"/>
</svg>`;
const style=`
  @font-face{font-family:Citadel;src:url('data:font/ttf;base64,${font}') format('truetype');font-weight:300 700}
  body{margin:0;overflow:hidden;background:#081211;color:#f2deb3}
  img{display:block;width:6000px;height:3375px}
  .shade{position:absolute;inset:0;background:linear-gradient(0deg,#070e10d9,rgba(8,15,16,.47) 15%,rgba(0,0,0,.085) 29%,transparent 42%)}
  .left .shade{background:radial-gradient(ellipse 66% 38% at 11% 100%,#060d10f5,#0610129c 45%,transparent 94%),linear-gradient(0deg,#0712124d,transparent 23%)}
  .right .shade{background:radial-gradient(ellipse 66% 38% at 89% 100%,#060d10f5,#0610129c 45%,transparent 94%),linear-gradient(0deg,#0712124d,transparent 23%)}
  .terraces .shade::after,.palace .shade::after{content:'';position:absolute;inset:0;background:radial-gradient(ellipse 42% 26% at 50% 91%,#051013b5,#06101266 46%,transparent 100%)}
  .palace .shade::after{background:radial-gradient(ellipse 31% 24% at 80% 91%,#07101382,#07101352 54%,transparent 100%)}
  .title{position:absolute;bottom:185px;display:grid;justify-items:center;filter:drop-shadow(0 5px 9px #11181499)}
  .left .title{left:300px}
  .right .title{right:300px}
  .centre .title{left:0;width:100%}
  h1,p{margin:0;text-transform:uppercase;white-space:nowrap;font-family:Citadel,serif;font-kerning:normal}
  h1{font-size:222px;line-height:1.04;font-weight:510;letter-spacing:.155em;padding-left:.155em}
  .centre h1{font-size:256px}
  p{display:flex;align-items:center;font-size:63px;font-weight:600;letter-spacing:.25em;padding-left:.26em;line-height:1.25;color:#e4cda0;margin-top:27px}
  p i{display:block;width:14px;height:14px;background:#d3b077;transform:rotate(45deg);margin:0 49px 0 34px}
  .finial{display:flex;align-items:center;gap:46px;color:#dfc694;margin-bottom:25px}
  .finial svg{width:310px;display:block}
  .finial svg:nth-child(2){width:134px;fill:none;stroke:currentColor;stroke-width:1.12;stroke-linecap:round;stroke-linejoin:round}
  .finial svg:last-child{transform:scaleX(-1)}
  h1{background:linear-gradient(#fff5d8 10%,#f3ddb0 57%,#d1ab70 100%);background-clip:text;color:transparent}
`;

const browser=await chromium.launch({channel:'chrome',headless:true});
const proof=join(dir,'proof-'+process.pid+'.html');
try{
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
  for(const [roman,light,view,caption,side] of posters){
    const base=light+'-'+view;
    const source=resolve(folder,'final-'+base+'.png');
    const info=await sharp(source).metadata();
    assert.equal(info.width,width);assert.equal(info.height,height);
    const report=JSON.parse(await readFile(join(folder,'final-'+light+'-captures.json'),'utf8'));
    const record=report.records.find(r=>r.view===view);
    assert.deepEqual(report.errors,[]);
    assert.deepEqual(record.renderSize,[width,height]);
    assert(record.light===light&&record.samples===16&&record.glError===0&&!record.clipped);
    const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Minas Tirith · ${caption}</title>
      <style>${style}</style></head>
      <body class="${side} ${view}"><img alt="" src="${pathToFileURL(source).href}"><div class="shade"></div>
      <section class="title"><div class="finial">${rays}${symbol}${rays}</div>
        <h1>Minas Tirith</h1><p>${roman}<i></i>${caption}</p>
      </section></body></html>`;
    // Load in the same file origin as the source image.
    await writeFile(proof,html);
    await page.goto(pathToFileURL(proof).href,{waitUntil:'load'});
    const layout=await page.evaluate(async()=>{
      await document.images[0].decode();
      await document.fonts.ready;
      const title=document.querySelector('h1').getBoundingClientRect();
      return {ready:[...document.fonts].every(font=>font.status==='loaded'),
        x:title.x,y:title.y,width:title.width,right:title.right};
    });
    assert(layout.ready&&layout.x>100&&layout.right<width-100&&layout.width>1400);
    const path=join(dir,base+'.png');
    await page.screenshot({path,scale:'css',animations:'disabled',timeout:120000});
    console.log(roman,caption,side,Math.round(layout.width));
  }
}finally{await browser.close();await rm(proof,{force:true})}
