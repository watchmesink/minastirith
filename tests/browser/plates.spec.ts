import { test, expect, type Page } from '@playwright/test';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const survey=pathToFileURL(resolve('docs/seven-circles.html')).href;
const offline=pathToFileURL(resolve('dist/Minas-Tirith.html')).href;

test('compares the gate, Hallows, street and headwear photographs without a network',async({page})=>{
  const file=pathToFileURL(resolve('docs/comparisons/defences/index.html'));
  await page.context().setOffline(true);
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  for(const [lang,width] of [['ru',320],['en',1080]] as const){
    await page.setViewportSize({width,height:850});
    await page.goto(file.href+'?lang='+lang);
    await expect(page.locator('html')).toHaveAttribute('lang',lang);
    await expect(page.locator('#source')).toHaveText(lang==='ru'?'«Возвращение короля» · V.4':'The Return of the King · V.4');
    await expect(page.locator('#tour')).toHaveJSProperty('href',offline+'?tour=defences');
    const tabs=page.locator('nav button'),thumbs=page.locator('#thumbs button');
    await expect(tabs).toHaveCount(4);
    const photos=new Set<string>();
    for(let i=0;i<4;i++){
      await tabs.nth(i).click();
      await expect(tabs.nth(i)).toHaveAttribute('aria-pressed','true');
      const count=await thumbs.count();
      for(let j=0;j<count;j++){
        await expect(thumbs.nth(j)).toHaveAttribute('aria-pressed','true');
        await expect(page.locator('#note')).toHaveText(lang==='ru'?/[А-Яа-я]/:/[A-Za-z]/);
        const mode=await page.locator('#screen').getAttribute('data-mode');
        const images=await page.locator('#screen img:visible').evaluateAll(async elements=>{
          const pictures=elements as HTMLImageElement[];
          await Promise.all(pictures.map(p=>p.decode()));
          return pictures.map(p=>[p.src,p.naturalWidth,p.naturalHeight] as const);
        });
        const plan=mode==='plan',section=mode==='section',portraits=mode==='portraits',hallows=mode==='hallows';
        const sheet=plan||section||portraits||hallows;
        expect(images).toHaveLength(mode==='one'||sheet?1:2);
        const visit=page.locator('#visit');
        if(i===3||sheet)await expect(visit).toBeHidden();
        else{
          const target=new URL(await visit.evaluate(a=>(a as HTMLAnchorElement).href));
          expect(target.searchParams.get('view')).toBe(new URL(page.url()).hash.slice(1).replace(/-night$/,''));
          expect(target.href.split('?')[0]).toBe(offline);
        }
        for(const [src,w,h] of images){
          const size=section?[4410,1780]:plan?[3456,2340]:hallows?[3880,3180]:portraits?[2160,1620]:i===3?[568,568]:[1600,960];
          expect([w,h]).toEqual(size);
          photos.add(src);
        }
        if(sheet){
          const suffix=lang==='ru'?'-ru':'';
          const plate=section?'mindolluin-section'+suffix:plan?'gate-plan'+suffix:hallows?'hallows-plan'+suffix:'inhabitants';
          expect(images[0][0]).toBe(new URL(plate+'.webp',file).href);
          await page.locator('#later').click();
          const box=page.locator('#screen');
          await expect(box).toHaveClass('large');
          expect(await box.evaluate(e=>e.scrollLeft)).toBeGreaterThan(0);
          expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
          await page.locator('#enlarge').press(plan?'Escape':'Enter');
          await expect(box).not.toHaveClass('large');
          expect(await box.evaluate(e=>e.scrollWidth)).toBeLessThanOrEqual(width);
        }
        if(mode==='fit'&&j===0){
          const slider=page.locator('#slider');
          await expect(slider).toBeHidden();
          await page.locator('#earlier').click();
          await expect(slider).toBeVisible();
          await slider.press('Home');
          await expect(page.locator('#oldLabel')).toBeHidden();
          await page.locator('#enlarge').press('Enter');
          await expect(slider).toBeHidden();
          await expect(page.locator('#oldLabel')).toBeVisible();
        }
        expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
        await page.keyboard.press('ArrowRight');
      }
      await expect(thumbs.first()).toHaveAttribute('aria-pressed','true');
    }
    expect(photos.size).toBe(64);
    await tabs.first().click();
    const slider=page.locator('#slider');
    await slider.press('Home');
    await expect(page.locator('#oldLabel')).toBeHidden();
    await slider.press('End');
    await expect(page.locator('#newLabel')).toBeHidden();
    await expect(page.locator('#oldLabel')).toBeVisible();
    const box=(await slider.boundingBox())!;
    await slider.click({position:{x:box.width*.25,y:box.height/2}});
    expect(Math.abs(Number(await slider.inputValue())-25)).toBeLessThan(2);
    await page.goto(file.href+'?lang='+lang+'#stewards');
    await expect(page.locator('#visit')).toHaveAttribute('href',/Minas-Tirith\.html\?view=stewards&light=morning$/);
    await expect(slider).toBeHidden();
  }
  expect(errors).toEqual([]);
});

async function open(page:Page){
  await page.context().setOffline(true);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(survey);
  await page.evaluate(async()=>{
    await document.fonts.ready;
    await Promise.all(Array.from(document.images).filter(img=>img.src).map(img=>{
      img.loading='eager';
      return img.decode();
    }));
  });
}

test('the local atlas, plan and housing estimate work at phone and desktop widths',async({page})=>{
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  await open(page);
  for(const width of [320,360,393,660,768,810,1024,1280,1440]){
    await page.setViewportSize({width,height:850});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    await expect(page.locator('header a[href="#compare"]:visible')).toHaveCount(1);
  }
  await page.setViewportSize({width:393,height:852});
  for(const mode of ['morning','evening','night','daylight']){
    const btn=page.locator(`#sun [data-mode=${mode}]`);
    await btn.click();
    await expect(btn).toHaveAttribute('aria-pressed','true');
    await page.locator('#cover').evaluate((img:HTMLImageElement)=>img.decode());
    await expect(page.locator('#open-city')).toHaveJSProperty('href',offline+'?view=arrival&light='+mode);
    if(mode==='night'){
      await expect(page.locator('#cover')).toHaveAttribute('src',/night-watch\.webp$/);
      await expect(page.locator('.cta')).toHaveJSProperty('href',offline+'?tour=1&hud=off&light=night');
    }
  }
  await expect(page.locator('.light-views [data-scene]').last()).toHaveJSProperty('href',offline+'?view=tree&light=night');
  expect(await page.locator('.cta').evaluate((a:HTMLAnchorElement)=>a.href)).toBe(offline+'?tour=1&hud=off');
  await expect(page.locator('#plate .pin')).toHaveCount(10);
  await expect(page.locator('#plate .turret')).toHaveCount(7);
  await page.locator('#towers').click();
  await expect(page.locator('#plate')).toHaveClass(/show-towers/);
  for(let i=0;i<10;i++){
    const pin=page.locator('#plate .pin').nth(i);
    await pin.click({timeout:3000});
    await expect(pin).toHaveAttribute('aria-pressed','true');
    await expect(page.locator('#sites')).toHaveValue(String(i));
    await page.locator('#site-image').evaluate((img:HTMLImageElement)=>img.decode());
  }
  await page.locator('#site-next').click();
  await expect(page.locator('#sites')).toHaveValue('0');
  await expect(page.locator('#site-link')).toHaveAttribute('href',/Minas-Tirith\.html\?view=throne$/);
  const scheme=page.locator('#scheme');
  await scheme.click();
  await expect(scheme).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#plate .pin:visible')).toHaveCount(5);
  await expect(page.locator('#leaders .axes')).toBeVisible();
  await expect(page.locator('#scheme-note')).toBeVisible();
  await page.locator('#plate .pin').nth(2).click();
  await expect(page.locator('#site-link')).toHaveAttribute('href',/\?view=merethrond$/);
  await page.locator('#sites').selectOption('8');
  await expect(page.locator('#plate .pin:visible')).toHaveCount(10);
  await expect(scheme).toHaveAttribute('aria-pressed','false');
  await expect(page.locator('#scheme-note')).toBeHidden();
  await expect(page.locator('#site-link')).toHaveAttribute('href',/\?view=north-way$/);
  for(const [i,n] of [380,139,97,84,64,28].entries()){
    await page.locator('#rings button').nth(i).click();
    await expect(page.locator('#figures dd').first()).toHaveText(String(n));
    await expect(page.locator('#district-link')).toHaveAttribute('href',new RegExp(`plan=${i+1}$`));
    await page.locator('#street').evaluate((img:HTMLImageElement)=>img.decode());
  }
  const population=()=>page.locator('#residents').evaluate(el=>Number(el.textContent!.replace(/\D/g,'')));
  expect(await population()).toBe(25582);
  await page.locator('#area').press('End');
  expect(await population()).toBe(13857);
  await page.locator('#base').click();
  expect(await population()).toBe(25582);
  expect(errors).toEqual([]);
});

test('all 25 matched camera pairs decode, align and remain operable by keyboard',async({page})=>{
  await open(page);
  await expect(page.locator('#pairs option')).toHaveCount(25);
  const matches=new Set<string>();
  for(let i=0;i<25;i++){
    const id=await page.evaluate(async()=>{
      const image=(id:string)=>document.getElementById(id) as HTMLImageElement;
      const asset=(id:string)=>document.getElementById(id) as HTMLAnchorElement;
      const key=new URL(asset('pair-link').href).searchParams.get('view');
      for(const item of ['before','after']){
        const img=image(item);
        await img.decode();
        const filename=(item==='before'?'before-':'')+key+'.webp';
        if(img.naturalWidth!==1920||img.naturalHeight!==1200||!img.src.endsWith('/'+filename)||
          asset('raw-'+item).href!==img.src)throw Error(filename);
      }
      return key;
    });
    expect(id).toBeTruthy();
    matches.add(id!);
    await page.locator('#pair-next').click();
  }
  expect(matches.size).toBe(25);
  await expect(page.locator('#pairs')).toHaveValue('0');
  await page.locator('#pair-back').click();
  await expect(page.locator('#pairs')).toHaveValue('24');
  for(const [key,at] of [['Home',0],['End',100],['ArrowLeft',99]] as const){
    await page.locator('#divider').press(key);
    expect(await page.locator('#pair').evaluate(el=>(el as HTMLElement).style.getPropertyValue('--at'))).toBe(at+'%');
    const line=(await page.locator('.divider').boundingBox())!;
    const pair=(await page.locator('#pair').boundingBox())!;
    expect(Math.abs(line.x+line.width/2-pair.x-pair.width*at/100)).toBeLessThan(1);
  }
  await page.locator('#raw-after').click();
  await expect(page.locator('#loupe')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#loupe')).not.toBeVisible();
});

test('matches every door and roof URL to its address on the orthographic plate',async({page})=>{
  await open(page);
  await page.setViewportSize({width:393,height:852});
  await expect(page.locator('#plot-select option')).toHaveCount(806);
  await expect(page.locator('#plot-select')).toHaveValue('house-294');
  const result=await page.evaluate(async()=>{
    const address=document.querySelector<HTMLSelectElement>('#plot-select')!;
    const front=document.querySelector<HTMLAnchorElement>('#front-link')!;
    const roof=document.querySelector<HTMLAnchorElement>('#roof-link')!;
    const stamp=document.querySelector<SVGImageElement>('#roof-sheet')!;
    const image=new Image();
    image.src=stamp.href.baseVal;
    await image.decode();
    const issues:string[]=[];
    for(let i=0;i<address.options.length;i++){
      const name=i<792?'house-'+String(i+1).padStart(3,'0'):'estate-'+String(i+1-792).padStart(2,'0');
      address.selectedIndex=i;
      address.dispatchEvent(new Event('change'));
      const focus=document.querySelector('.lot.selected');
      if(address.value!==name||focus?.getAttribute('data-index')!==String(i)
        ||front.search!=='?view='+name||roof.search!=='?view='+name+'-roof')issues.push(name);
    }
    return {width:image.naturalWidth,height:image.naturalHeight,issues};
  });
  expect(result).toEqual({width:5400,height:4032,issues:[]});
  await page.locator('#plot-next').click();
  await expect(page.locator('#plot-select')).toHaveValue('house-001');
  await expect(page.locator('#front-link')).toHaveJSProperty('href',offline+'?view=house-001');
  await page.locator('#plot-back').click();
  await expect(page.locator('#plot-select')).toHaveValue('estate-14');
  await page.locator('#plot-select').selectOption('estate-01');
  await expect(page.locator('#plot-values dd').nth(2)).toHaveText('28.07 m');
  await expect(page.locator('#roof-link')).toHaveJSProperty('href',offline+'?view=estate-01-roof');
  for(const width of [320,393,810,1090,1360]){
    await page.setViewportSize({width,height:840});
    await expect(page.locator('#plot-map')).toBeVisible();
    const b=(await page.locator('#plot-map').boundingBox())!;
    const p=(await page.locator('.lot.selected').boundingBox())!;
    expect(Math.abs(b.x+b.width/2-p.x-p.width/2)).toBeLessThan(1);
    expect(Math.abs(b.y+b.height/2-p.y-p.height/2)).toBeLessThan(1);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  }
  await page.locator('#plot-select').selectOption('house-294');
  await page.locator('.lot[data-index="294"] .main').click();
  await expect(page.locator('#plot-select')).toHaveValue('house-295');
  await expect(page.locator('#roof-link')).toHaveJSProperty('href',offline+'?view=house-295-roof');
  await page.goto(survey+'?plot=estate-07#plots');
  await expect(page.locator('#plot-select')).toHaveValue('estate-07');
  await expect(page.locator('#rings button').nth(2)).toHaveAttribute('aria-pressed','true');
});

test('reads seven storey datums from the section at the White Tower',async({page})=>{
  await open(page);
  const cut=page.locator('#cut-level button'),sides=page.locator('.cut-sides button');
  const detail=page.locator('#cut-detail');
  await expect(cut).toHaveCount(7);
  const measure=(id:string)=>page.locator(id).evaluate(el=>parseFloat(el.textContent!.replace(',','.')));
  const widths=[72,32,28,26,24,48,172];
  for(let i=0;i<7;i++){
    await cut.nth(i).click();
    await expect(cut.nth(i)).toHaveAttribute('aria-pressed','true');
    expect(await measure('#cut-up')).toBeCloseTo(i*35.56,2);
    expect(await measure('#cut-reach')).toBe(widths[i]);
    await expect(page.locator('#cut-link')).toHaveAttribute('href',new RegExp('plan='+(i+1)+'$'));
    if(i<6){
      await sides.first().click();
      const first=(await detail.getAttribute('viewBox'))!.split(' ').map(Number);
      await sides.last().click();
      const last=(await detail.getAttribute('viewBox'))!.split(' ').map(Number);
      expect(first[0]+first[2]).toBeCloseTo(-last[0],3);
      expect(first.slice(1)).toEqual(last.slice(1));
    }else await expect(sides.first()).toBeDisabled();
  }
  for(const width of [320,768,1280]){
    await page.setViewportSize({width,height:870});
    const overview=page.locator('#cut-lines');
    const box=(await overview.boundingBox())!;
    for(const [index,z] of [[0,-282],[2,201],[5,-103],[6,0]]){
      await overview.click({position:{x:(336+z)*box.width/672,y:(index===6?.24:.78)*box.height}});
      await expect(cut.nth(index)).toHaveAttribute('aria-pressed','true');
    }
    await page.locator('.breadth summary').click();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  }
});
