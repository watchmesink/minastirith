// Offline navigation, frame-accurate chapter entry and 1:1 inspection.
// Pass OUTPUT_SCREENSHOTS to keep page captures during design review.
import { strict as assert } from 'node:assert';
import { chromium } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import sharp from 'sharp';

const folder=process.argv[2],saveTo=process.env.OUTPUT_SCREENSHOTS;
if(!folder)throw Error('Pass the folder containing the album, both movies and the HTMLs.');
const target=pathToFileURL(join(folder,'Gallery.html'));
const browser=await chromium.launch({channel:'chrome',headless:true});
const errors=[];
try{
  const page=await browser.newPage({offline:true,reducedMotion:'reduce'});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  page.on('requestfailed',r=>{
    if(!['media','image'].includes(r.resourceType())||!r.failure()?.errorText?.includes('ABORTED'))
      errors.push(r.url().slice(0,200));
  });
  const click=name=>page.locator('#'+name).click({timeout:15000});
  const snap=async name=>{
    if(!saveTo)return;
    // Leave time for the compositor to present the resized surface, especially
    // when several portrait and landscape viewports are tested in succession.
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>{
      requestAnimationFrame(()=>requestAnimationFrame(resolve));
    })));
    const capture=await page.screenshot({path:join(saveTo,name+'.png'),animations:'disabled'});
    if(name.startsWith('screen-')){
      const {data,info}=await sharp(capture).removeAlpha().raw().toBuffer({resolveWithObject:true});
      const stride=info.width*info.channels;
      assert.equal(data.indexOf(data.subarray(0,8*stride),stride),-1,name+' repeats the top of the cover');
    }
  };
  const measure=async width=>{
    const report=await page.evaluate(()=>{
      const body=document.documentElement;
      const outside=[...document.querySelectorAll('header a,header button,.heading,.tools,footer a,#categories button,#photos button')].find(el=>{
        const {left,right}=el.getBoundingClientRect();
        return left<-.5||right>body.clientWidth+.5;
      });
      const tools=document.querySelector('.tools');
      const clipped=tools.scrollWidth>tools.clientWidth+1;
      return {page:body.scrollWidth,clipped,outside:outside?.innerText??''};
    });
    assert.deepEqual(report,{page:width,clipped:false,outside:''});
  };
  await page.goto(target.href);
  await page.evaluate(async()=>{
    await document.fonts.ready;
    await Promise.all([...document.images].filter(img=>img.hasAttribute('src')).map(img=>{img.loading='eager';return img.decode()}));
  });
  const info=await page.evaluate(()=>{
    const {chapters,photos,duration}=JSON.parse(document.getElementById('index').textContent);
    return {duration,chapters:chapters.map(({view,start,still,title,light})=>({view,start,still,title,light})),
            groups:[...new Set(photos.map(p=>p.group))],photos:photos.length};
  });
  assert.equal(info.chapters.length,16);
  assert.equal(info.photos,61);
  assert.deepEqual(info.groups,['Posters','Cinema','Wallpapers','City','Citadel','Countryside','Portraits','Tall posters']);
  for(const [width,height] of [[320,568],[390,844],[640,360],[834,1112],[1280,800],[1600,960],[2180,920]]){
    await page.setViewportSize({width,height});
    await measure(width);
    if([390,1280,1600,2180].includes(width))await snap('screen-'+width);
  }
  await page.setViewportSize({width:1600,height:960});
  await click('on');
  await page.waitForFunction(()=>document.querySelector('#strip').scrollLeft>0);
  await click('back');
  await page.waitForFunction(()=>document.querySelector('#strip').scrollLeft<2);
  await click('play');
  await page.waitForFunction(()=>document.querySelector('video').currentTime>.03);
  await page.locator('video').evaluate(video=>video.pause());
  async function checkShot(index,expectedWidth,at){
    const shot=info.chapters[index];
    await page.waitForFunction(({target,width,view,light,title})=>{
      const v=document.querySelector('video'),link=new URL(document.querySelector('#visit').href);
      return v.paused&&!v.seeking&&v.readyState>=2&&v.videoWidth===width&&Math.abs(v.currentTime-target)<.015&&
        document.querySelector('#name').textContent===title&&link.searchParams.get('view')===view&&link.searchParams.get('light')===light;
    },{target:at??shot.start,width:expectedWidth,...shot},{timeout:20000});
  }
  // Check chapter boundaries independently of the paused preview positions.
  for(let i=info.chapters.length-1;i>=0;i--){
    const {start,still}=info.chapters[i];
    assert(start<=still&&still<(info.chapters[i+1]?.start??info.duration));
    await page.locator('video').evaluate((video,time)=>{video.currentTime=time},start);
    await checkShot(i,3840);
  }
  for(let i=1;i<info.chapters.length;i++){
    await click('next');
    await checkShot(i,3840,info.chapters[i].still);
  }
  await click('previous');
  await checkShot(14,3840,info.chapters[14].still);
  const moment=info.chapters[14].start+(info.chapters[15].start-info.chapters[14].start)*.56;
  await page.locator('video').evaluate((video,t)=>{video.currentTime=t},moment);
  await checkShot(14,3840,moment);
  await page.locator('#sizes button').last().click();
  await checkShot(14,1920,moment);
  await snap('film');
  for(const [width,height] of [[320,568],[390,844],[640,360],[1280,800]]){
    await page.setViewportSize({width,height});
    await measure(width);
  }
  await page.keyboard.press('Escape');
  await page.locator('dialog').waitFor({state:'hidden'});
  await page.locator('#strip button').nth(10).click();
  await page.waitForFunction(t=>document.querySelector('video').currentTime>=t&&document.querySelector('video').videoWidth===1920,info.chapters[10].start);
  await click('close');
  let checked=0;
  for(const name of info.groups){
    await page.getByRole('button',{name,exact:true}).click();
    const images=page.locator('#photos button');
    const count=await images.count();
    await page.locator('#photos img').evaluateAll(imgs=>Promise.all(imgs.map(img=>{img.loading='eager';return img.decode()})));
    if(saveTo){
      await page.evaluate(()=>document.querySelector('#stills').scrollIntoView());
      await snap('series-'+checked);
    }
    await images.first().click();
    for(let i=0;i<count;i++){
      if(i)await page.keyboard.press('ArrowRight');
      const title=await images.nth(i).locator('b').textContent();
      const entry=await page.locator('#print').evaluate(async image=>{
        await image.decode();
        const {photos}=JSON.parse(document.querySelector('#index').textContent);
        const item=photos.find(p=>p.path===image.getAttribute('src'));
        const {href,download}=document.querySelector('#download');
        const link=new URL(document.querySelector('#visit').href);
        return {ok:image.naturalWidth===item.width&&image.naturalHeight===item.height&&image.src===href&&
          download===item.path.split('/').pop()&&link.searchParams.get('view')===item.view&&
          link.searchParams.get('light')===item.light&&document.querySelector('#message').hidden,
          title:document.querySelector('#name').textContent};
      });
      assert.deepEqual(entry,{ok:true,title});
      if(!i){
        await snap('photo-'+checked);
        await click('zoom');
        assert(await page.locator('#stage').evaluate(el=>el.scrollHeight>el.clientHeight&&el.scrollTop>0));
        await click('zoom');
        assert(await page.locator('#stage').evaluate(el=>el.scrollHeight===el.clientHeight));
      }
      checked++;
    }
    await click('close');
  }
  assert.equal(checked,info.photos);
  assert.deepEqual(errors,[]);
  console.log('Offline album ·',info.chapters.length,'chapters with exact seeks ·',checked,'originals · 2 resolutions · 7 viewports');
}finally{
  await browser.close();
}
