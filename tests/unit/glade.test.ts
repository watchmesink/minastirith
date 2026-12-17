import { describe,expect,it } from 'vitest';
import { Vector3 } from 'three';
import sharp from 'sharp';
import { flora,woodlandPlant } from '../../src/glade';
import { forestShade } from '../../src/ithilien';
import { eastRoadZ,riverCentre,riverScale } from '../../src/geography';

describe('Early spring in Ithilien',()=>{
  it('distinguishes open glades on the wooded shelf from bare ground',async()=>{
    const {data,info}=await sharp('public/textures/ithilien.webp').raw().toBuffer({resolveWithObject:true});
    const chart={read:(x:number,z:number)=>{
      const i=info.channels*(Math.floor(x/16)+info.width*Math.floor((z+20480)/16));
      return data[i]|(data[i+1]<<8)|(data[i+2]<<16);
    }};
    const lawn=forestShade(chart,21557,-13316);
    expect(lawn).toBeGreaterThan(0);
    expect(lawn).toBeLessThan(.25);
    expect(forestShade(chart,21688,-13341)).toBeGreaterThan(.8);
    // Compare against a fully mature stand right up to a wet edge or road.
    const all={read:()=>0xffffff};
    for(let n=-17833;n<5300;n+=705){
      expect(forestShade(all,riverCentre(n)+424*riverScale(n),n)).toBe(-1);
      expect(forestShade(all,riverCentre(n)-910,n)).toBe(-1);
    }
    for(let x=18660;x<22701;x+=161)expect(forestShade(all,x,eastRoadZ(x)+35)).toBe(-1);
    expect(forestShade({read:()=>0},21688,-13341)).toBe(-1);
  });

  it('interpolates cover from cell centres without discontinuities at tile edges',()=>{
    const map={read:(x:number,z:number)=>{
      const i=Math.floor(x/16),j=Math.floor(z/16);
      return 0x810000|(i*114+j*83&255);
    }};
    for(let x=21120;x<22240;x+=8)for(let z=-13408;z<-13248;z+=8){
      expect(forestShade(map,x-.00001,z-.00001)).toBeCloseTo(forestShade(map,x+.00001,z+.00001),4);
      if(x%16&&z%16)expect(forestShade(map,x,z)).toBeCloseTo((map.read(x,z)&255)/255,6);
    }
  });

  it('roots the complete clumps, keeps all faces finite and gives the flowers different profiles',()=>{
    const heights:Record<string,number>={};
    const a=new Vector3(),b=new Vector3(),c=new Vector3();
    for(const kind of flora){
      const shape=woodlandPlant(kind);
      const {position,normal,color}=shape.attributes;
      expect(position.count).toBe(normal.count);
      expect(color.count).toBe(position.count);
      expect(position.array).toEqual(woodlandPlant(kind).attributes.position.array);
      heights[kind]=shape.boundingBox!.max.y;
      expect(shape.boundingBox!.min.y).toBeLessThan(0);
      expect(Math.min(...color.array)).toBeGreaterThan(0);
      const tri=shape.index!.array;
      let area=Infinity;
      for(let j=0;j<tri.length;j+=3){
        a.fromBufferAttribute(position,tri[j]);
        b.fromBufferAttribute(position,tri[j+1]);
        c.fromBufferAttribute(position,tri[j+2]);
        area=Math.min(area,b.sub(a).cross(c.sub(a)).length());
      }
      expect(area).toBeGreaterThan(1e-8);
      expect(normal.array.every(Number.isFinite)).toBe(true);
      shape.dispose();
    }
    expect(heights.litter).toBeLessThan(.06);
    expect(heights.primrose).toBeLessThan(heights.anemone);
    expect(heights.sage).toBeGreaterThan(1.7*heights.anemone);
    expect(heights.asphodel).toBeGreaterThan(1.5*heights.sage);
    expect(heights.asphodel).toBeLessThan(1.12);
  });
});
