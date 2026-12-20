import { test,expect,type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
const plan=JSON.parse(readFileSync('assets/source/ward-plan.json','utf8'));

async function settled(page:Page,id:string){
  await page.waitForFunction(id=>{
    const city=window.__MINAS__;
    return city?.ready&&city.collision.ready&&city.currentView.id===id&&!city.flight.transitioning&&city.readyToCapture;
  },id,{timeout:65000});
  await expect(page.locator('#loading')).toBeHidden();
  const error=await page.evaluate(()=>{
    const a=window.__MINAS__!;
    return [a.collision.intersects(a.camera.position),a.renderer.getContext().getError()];
  });
  expect(error).toEqual([false,0]);
}

test('reaches the hall of feasts from its actual footprint and returns to the correct circle',async({page})=>{
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/?plan=7');
  const dialog=page.locator('#plan-dialog');
  await expect(dialog).toBeVisible({timeout:65000});
  await expect(page.locator('#loading')).toBeHidden();
  await expect(page.locator('#plan-circles [aria-pressed=true]')).toBeFocused();
  await expect(dialog.locator('.plan-key title')).toHaveText([
    'The Tower Hall','The King’s House','Merethrond','Court of the Fountain',
    'The Seventh Gate','Northern chamber','The north windows','The guard mess',
    'South cloister','The north way','The buttery','The southern tower','The upper battlement',
    'The Prow Passage',
  ]);
  await expect(dialog.locator('.plan-contrast image')).toHaveAttribute('href',/city-plan\.webp/);
  await dialog.locator('#plan-shading').click();
  await expect(dialog.locator('.plan-key').first()).toBeHidden();
  await dialog.locator('#plan-shading').click();
  await dialog.locator('.plan-key[data-site="2"]').click();
  await expect(dialog.locator('#plan-name')).toHaveText('Merethrond');
  await expect(dialog.locator('#plan-atlas')).toHaveAttribute('href','./docs/seven-circles.html#citadel');
  await expect(dialog.locator('#plan-reference')).toContainText('Many Partings');
  await dialog.locator('#plan-visit').click();
  await settled(page,'merethrond');
  expect(new URL(page.url()).hash).toBe('#merethrond');
  expect(new URL(page.url()).searchParams.has('plan')).toBe(false);
  await page.keyboard.press('Shift+M');
  await expect(page.locator('#plan-name')).toHaveText('Merethrond');
  await page.keyboard.press('6');
  await expect(dialog.locator('.plan-house')).toHaveCount(30);
  await expect(dialog.locator('.plan-climb.covered')).toHaveCount(1);
  await page.keyboard.press('2');
  await dialog.locator('.plan-key[data-site="0"]').click();
  await dialog.locator('#plan-visit').click();
  await settled(page,'second-gate');
  expect(errors).toEqual([]);
});

test('follows the marked footpath to the prow passage in the Citadel wall',async({page})=>{
  await page.goto('/?plan=7&light=night');
  const dialog=page.locator('#plan-dialog');
  await expect(dialog).toBeVisible({timeout:65000});
  await dialog.locator('[data-spot="prow-passage"] circle').click();
  await expect(dialog.locator('#plan-reference')).toHaveText('Reconstruction');
  await expect(dialog.locator('.plan-lane.selected')).toHaveAttribute('d','M'+plan.prowWalk.map((p:number[])=>p.join(' ')).join('L'));
  await expect(dialog.locator('[data-spot="lookout"] path')).toHaveAttribute('d','');
  await dialog.locator('#plan-visit').click();
  await settled(page,'prow-passage');
  expect(await page.evaluate(()=>window.__MINAS__!.options.light)).toBe('night');
  await page.keyboard.press('Shift+M');
  await expect(dialog.locator('#plan-name')).toHaveText('The Prow Passage');
});

test('links the real gate, shop and inn footprints and follows the road west of Fen Hollen',async({page})=>{
  await page.goto('/?view=bastion-watch');
  await settled(page,'bastion-watch');
  await page.keyboard.press('Shift+M');
  const dialog=page.locator('#plan-dialog');
  const name=dialog.locator('#plan-name');
  await expect(name).toHaveText('The bastions');
  await expect(dialog.locator('#plan-figures')).toContainText('18.4 m');
  const choice=dialog.locator('#plan-choice');
  const pick=async(view:string)=>{
    const index=await dialog.locator('[data-spot="'+view+'"]').getAttribute('data-site');
    await choice.selectOption('s'+index);
  };
  const place=async(x:number,z:number)=>{
    const at=await dialog.locator('#plan-drawing').evaluate((node,[x,z])=>{
      const {x:a,y:b}=new DOMPoint(x,z).matrixTransform((node as SVGSVGElement).getScreenCTM()!);
      return [a,b];
    },[x,z]);
    await page.mouse.click(at[0],at[1]);
  };
  await pick('gate');
  await place(329,-37);
  await expect(name).toHaveText('The bastions');
  await place(272,20);
  await expect(name).toHaveText('Old Guesthouse');
  await place(274,-10);
  await expect(name).toHaveText('Lampwrights’ Street');
  await dialog.locator('[data-level="2"]').click();
  await dialog.locator('[data-spot="tower-passage"] circle').click();
  await expect(dialog.locator('circle.plan-tower.selected')).toHaveCount(1);
  await expect(name).toHaveText('The tower passage');
  await page.setViewportSize({width:390,height:844});
  await dialog.locator('[data-level="6"]').click();
  const west=dialog.locator('[data-spot="hallows"]');
  await expect(west.locator('path')).toHaveAttribute('d',/^M-11/);
  await west.locator('circle').click();
  await expect(name).toHaveText('Rath Dínen');
  await expect(dialog.locator('.plan-climb.selected')).toHaveAttribute('d',/^M-134 0L-134\.6 .*L-258\.5 0L.*L-393 0$/);
  await expect(dialog.locator('.plan-building.named.selected')).toHaveCount(plan.defences.tombs.length-1);
  await expect(dialog.locator('#plan-figures')).toContainText('27.16 m');
  await dialog.locator('[data-spot="stewards"] circle').click();
  await expect(dialog.locator('.plan-building.named.selected')).toHaveCount(1);
  await expect(dialog.locator('.plan-lane.selected')).toHaveAttribute('d','M-393 0V18');
  await dialog.locator('#plan-visit').click();
  await settled(page,'stewards');
  await page.evaluate(()=>location.hash='effigies');
  await settled(page,'effigies');
  await page.keyboard.press('Shift+M');
  await expect(name).toHaveText('House of the Stewards');
});

test('browses plots, vacant courts and roof views in portrait, with stable URL fragments',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/?view=house-013');
  await settled(page,'house-013');
  await page.keyboard.press('Shift+M');
  const dialog=page.locator('#plan-dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('#plan-name')).toHaveText('House 013');
  await expect(dialog.locator('#plan-choice')).toHaveValue('h12');
  await expect(dialog.locator('#plan-atlas')).toHaveAttribute('href','./docs/seven-circles.html?plot=house-013#plots');
  expect(await dialog.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
  await expect(dialog.locator('.plan-house.selected')).toHaveCount(1);
  await dialog.locator('#plan-roof').click();
  await settled(page,'house-013-roof');
  await page.locator('#next-place').click();
  await settled(page,'house-014-roof');
  await page.evaluate(()=>location.hash='estate-01');
  await settled(page,'estate-01');
  await page.keyboard.press('Shift+M');
  await expect(dialog.locator('#plan-name')).toHaveText('Silent court 01');
  await expect(dialog.locator('#plan-atlas')).toHaveAttribute('href','./docs/seven-circles.html?plot=estate-01#plots');
  await expect(dialog.locator('#plan-method')).toContainText('excluded');
  await dialog.locator('#plan-circles [data-level="5"]').click();
  await dialog.locator('#plan-choice').selectOption('h754');
  await expect(dialog.locator('#plan-name')).toHaveText('House 755');
  await dialog.locator('#plan-visit').click();
  await settled(page,'house-755');
  await expect(page.locator('#shot-total')).toHaveText(String(plan.homes.length+plan.vacant.length));
  await page.keyboard.press('g');
  await page.locator('[data-view="north-room"]').click();
  await settled(page,'north-room');
  await expect(page.locator('#shot-total')).toHaveText(String(await page.evaluate(()=>window.__MINAS__!.manifest.viewpoints.length)));
});

test('zooms optically from the eastern seat and resets on release, blur and navigation',async({page})=>{
  await page.goto('/?view=five-leagues');
  await settled(page,'five-leagues');
  const lens=page.locator('#lens-toggle');
  const read=()=>page.evaluate(()=>{
    const a=window.__MINAS__!,c=a.camera;
    return {eye:c.position.toArray(),target:a.flight.orbit.target.toArray(),fov:c.getEffectiveFOV(),zoom:c.zoom};
  });
  const normal=await read();
  await page.keyboard.down('z');
  await expect(lens).toHaveAttribute('aria-pressed','true');
  await expect.poll(async()=>(await read()).zoom).toBe(9);
  await settled(page,'five-leagues');
  const close=await read();
  expect(close.fov).toBeCloseTo(1.676,2);
  expect(close.eye).toEqual(normal.eye);
  expect(close.target).toEqual(normal.target);
  await page.keyboard.up('z');
  await expect.poll(read).toEqual(normal);
  await lens.click();
  await expect.poll(async()=>(await read()).zoom).toBe(9);
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
  expect(await read()).toEqual(normal);
  await lens.click();
  await page.locator('#next-place').click();
  await expect(lens).toHaveAttribute('aria-pressed','false');
  await expect.poll(async()=>(await read()).zoom).toBe(1);
});


test('separates map pins on every circle and keeps the seat and the north windows reachable',async({page})=>{
  await page.goto('/?plan=7');
  const dialog=page.locator('#plan-dialog');
  await expect(dialog).toBeVisible({timeout:65000});
  await expect(page.locator('#loading')).toBeHidden();
  for(const [width,height] of [[1440,900],[390,844],[320,645]]){
    await page.setViewportSize({width,height});
    for(let level=1;level<=7;level++){
      await dialog.locator('#plan-circles [data-level="'+level+'"]').click();
      const misses=await dialog.locator('.plan-key circle').evaluateAll(nodes=>{
        const boxes=nodes.map(n=>n.getBoundingClientRect());
        return nodes.flatMap((n,i)=>{
          const r=boxes[i],x=r.x+r.width/2,y=r.y+r.height/2;
          const spot=n.parentElement!.dataset.spot;
          if(!spot||document.elementFromPoint(x,y)?.closest('.plan-key')!==n.parentElement)return [spot+' obscured'];
          return boxes.slice(i+1).some(b=>Math.hypot(b.x-r.x,b.y-r.y)<r.width+1)?[spot+' touching']:[];
        });
      });
      expect(misses,width+'px on level '+level).toEqual([]);
    }
  }
  await dialog.locator('[data-spot="lookout"] circle').click();
  await expect(dialog.locator('#plan-name')).toHaveText('The upper battlement');
  await expect(dialog.locator('[data-spot="lookout"] path')).toHaveAttribute('d','');
  await dialog.locator('#plan-reset').click();
  await dialog.locator('[data-spot="prow-passage"] circle').click();
  await expect(dialog.locator('#plan-name')).toHaveText('The Prow Passage');
  await expect(dialog.locator('.plan-lane.selected')).toHaveCount(1);
  await expect(dialog.locator('[data-spot="lookout"] path')).toHaveAttribute('d','');
  await dialog.locator('#plan-reset').click();
  await dialog.locator('[data-spot="north-window"] circle').click();
  await expect(dialog.locator('#plan-name')).toHaveText('The north windows');
  await dialog.locator('#plan-visit').click();
  await settled(page,'north-window');
});
