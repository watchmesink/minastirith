import { describe, it, expect } from 'vitest';
import sharp from 'sharp';
import { PerspectiveCamera, Vector3 } from 'three';
import { projectionDepth } from '../../src/renderer/depth';
import { CountrySelector, countryGeometry, outerCourse, riverBeyond } from '../../src/renderer/country';
import { riverCentre } from '../../src/geography';
import source from '../../assets/source/river-light.json';
import regional from '../../assets/source/geography.json';
import country from '../../assets/source/outerlands.json';

describe('The valley beyond the field of view of the gate',()=>{
  it('keeps both reaches of Anduin continuous with their banks at every mapped bend',()=>{
    const [,,north,south]=regional.bounds;
    for(const edge of [north,south]){
      const [at,slope]=riverBeyond(edge);
      expect(at).toBeCloseTo(riverCentre(edge),6);
      expect(slope).toBeCloseTo(0,6);
    }
    for(const [x,z] of outerCourse.slice(1,-1)){
      expect(riverBeyond(z)[0]).toBeCloseTo(x,6);
      expect(riverBeyond(z-.01)[1]).toBeCloseTo(riverBeyond(z+.01)[1],4);
    }
  });
  it('keeps every grid within Uint16 and reaches the end of the shading chart',async()=>{
    const m=countryGeometry(),v=m.getAttribute('position');
    expect(m.instanceCount).toBe(3);
    expect(v.count).toBeLessThan(65536);
    expect(m.index!.array.every(i=>i>=0&&i<v.count)).toBe(true);
    expect(v.getZ(v.count-1)).toBe(country.reach);
    const info=await sharp('public/textures/country.webp').metadata();
    expect([info.width,info.height]).toEqual(country.size);
    m.dispose();
  });
  it('keeps distant hills in the zoom frustum across both corners of the outer grid',()=>{
    const [west,east,north,south]=regional.bounds;
    const g=countryGeometry(),selector=new CountrySelector();
    const camera=new PerspectiveCamera(1.16,1.6,.15,48000);
    camera.position.set(-21,224,-70);
    for(const reverse of [false,true])for(const fov of [1.16,2.4,5.8,12,26,48]){
      projectionDepth(camera,reverse);
      camera.fov=fov;camera.updateProjectionMatrix();
      for(const face of [0,1,2])for(const q of [.119,.44,.78,.949])for(const t of [.013,.41,.64,.987]){
        const d=country.reach*q*(.095+.905*q);
        const x=face===0?west-d:west-d+(east+64-west+d)*t;
        const z=face===0?north-d+(south-north+2*d)*t:face===1?north-d:south+d;
        camera.lookAt(new Vector3(x,536-((x+21)**2+(z+70)**2)/12742000,z));
        camera.updateMatrixWorld();
        selector.update(camera,g);
        const n=selector.divisions;
        const chosen=selector.active.slice(0,g.instanceCount);
        const tile=(Math.floor(q*n)*3+face)*n+Math.floor(t*n);
        expect(chosen).toContain(tile);
        expect(g.instanceCount).toBeLessThanOrEqual(selector.active.length);
        expect(g.drawRange.start+g.drawRange.count).toBeLessThanOrEqual(g.index!.count);
        if(fov<2)expect(n).toBeGreaterThanOrEqual(16);
        if(fov>40)expect(g.instanceCount).toBe(3);
      }
    }
    g.dispose();
  });

  it('integrates the sky visible above each bank at every wind state',async()=>{
    const {data,info}=await sharp('public/textures/river-light.webp').raw().toBuffer({resolveWithObject:true});
    const {views,thresholds,roughness}=source.facet;
    const origin=info.width-thresholds;
    const energy=(wind:number,eye:number,bank=0)=>{
      const offset=3*((views*wind+eye)*info.width+origin+bank);
      return (data[offset]/255)**2;
    };
    let consistent=true;
    for(let k=0;k<roughness;k++)for(let j=0;j<views;j++){
      const start=3*((views*k+j)*info.width+origin);
      const total=data[start];
      let previous=total;
      for(let n=0;n<thresholds;n++){
        const i=start+3*n;
        // The remaining sky and its first moment are nonnegative.
        // Raising the horizon can only reduce reflected irradiance.
        if(data[i]>previous||data[i+1]>data[i]||data[i+2]!==total)consistent=false;
        previous=data[i];
      }
    }
    expect(consistent).toBe(true);
    const n=1.333,normal=((n-1)/(n+1))**2;
    expect(energy(0,views-1)).toBeCloseTo(normal,3);
    expect(energy(0,0)).toBeGreaterThan(.8);
    expect(energy(roughness-1,0)).toBeLessThan(energy(0,0));
    expect(energy(0,0,thresholds-1)).toBe(0);
  });
  it('finds the high banks at Osgiliath and the mountains west of Harlond in the reflection lookup',async()=>{
    const [,,north,south]=regional.bounds;
    const {data,info}=await sharp('public/textures/river-light.webp').raw().toBuffer({resolveWithObject:true});
    const {rows,columns,bearings,range}=source;
    expect([info.width,info.height,info.channels]).toEqual([columns*bearings+source.facet.thresholds,rows,3]);
    function read(z:number,sector:number){
      const y=Math.floor((z-north)/(south-north)*rows);
      const offset=3*(y*info.width+sector*columns+(columns-1)/2);
      return [0,1,2].map(j=>(data[offset+j]/255)**2*(j===2?range:1));
    }
    const crossing=-15440;
    expect(read(crossing,0)[0]).toBeGreaterThan(.14);
    expect(read(crossing,16)[0]).toBeGreaterThan(.1);
    expect(read(crossing,8)[0]).toBeLessThan(.018);
    const [,up,distance]=read(5490,4);
    expect(up).toBeGreaterThan(.17);
    expect(distance).toBeGreaterThan(8000);
    expect(distance).toBeLessThan(12500);
  });
});
