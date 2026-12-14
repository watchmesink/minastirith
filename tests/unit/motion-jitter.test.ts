import { describe,expect,it } from 'vitest';
import { Matrix4, PerspectiveCamera, WebGLRenderTarget, type WebGLRenderer } from 'three';
import { MotionJitter } from '../../src/renderer/motion-jitter';
import { MotionBudget, jitter } from '../../src/renderer/city-renderer';
import { bindPassTarget } from '../../src/renderer/pass';

const centre=(t:number)=>t-Math.floor(t+.5);
const width=1280,height=720;
const camera=new PerspectiveCamera(47,width/height,.3,48000);
const focus=104;
const px=2*focus/(height*camera.projectionMatrix.elements[5]);
const previous=camera.projectionMatrix;

describe('motion sampling centred on the tracked subject',()=>{
  it('visits eight distinct rows and columns even through a half-texel pan',()=>{
    const sample=new MotionJitter();
    const columns=new Set<number>(),rows=new Set<number>();
    const clip=previous.clone().multiply(new Matrix4().makeTranslation(.5*px,-.5*px,0));
    let sx=0,sy=0;
    for(let i=0;i<8;i++){
      const [x,y]=sample.sample(i,8,jitter[i],clip,width,height,focus);
      expect(Math.abs(x)).toBeLessThanOrEqual(.5);
      expect(Math.abs(y)).toBeLessThanOrEqual(.5);
      const X=centre(x+.5*i),Y=centre(y-.5*i);
      columns.add(Math.floor((X+.5)*8));
      rows.add(Math.floor((Y+.5)*8));
      sx+=X;sy+=Y;
    }
    expect(columns.size).toBe(8);expect(rows.size).toBe(8);
    expect(sx).toBeCloseTo(0,10);expect(sy).toBeCloseTo(0,10);
  });
  it('rotates the free-flight ray without parallax and forgets a previous exposure',()=>{
    const sample=new MotionJitter();
    const rad=Math.atan(px*.37/focus);
    const clip=previous.clone().multiply(new Matrix4().makeRotationY(rad).setPosition(45,40,5));
    expect(sample.sample(0,16,jitter[0],clip,width,height,0)).toEqual(jitter[0]);
    const [x,y]=sample.sample(1,16,jitter[1],clip,width,height,0);
    expect(x).toBeCloseTo(centre(jitter[1][0]+.37),10);
    expect(y).toBeCloseTo(jitter[1][1],10);
    expect(sample.sample(0,16,jitter[0],clip,width,height,0)).toEqual(jitter[0]);
    const behind=previous.clone().multiply(new Matrix4().makeRotationY(Math.PI));
    expect(sample.sample(1,16,jitter[1],behind,width,height,0)).toEqual(jitter[1]);
  });
  it('applies the extra work limit only to large moving Balanced views under load',()=>{
    const budget=new MotionBudget();
    for(let n=1;n<=49;n++){
      budget.update(n*32,true);
      if(n===25)expect(budget.scale('balanced',2560*1440)).toBeCloseTo(.76*.86);
    }
    expect(budget.scale('balanced',2560*1440)).toBe(.5);
    expect(budget.scale('balanced',1680*1050)).toBeCloseTo(.76*.72);
    expect(budget.scale('balanced',3840*2160)).toBe(.45);
    expect(budget.scale('high',3840*2160)).toBeCloseTo(.88*.72);
    expect(budget.scale('low',3840*2160)).toBeCloseTo(.72*.72);
  });
});

describe('mipmapped reflection targets',()=>{
  it('waits for the first draw before generating mipmaps, including after a failed bind',()=>{
    const t=new WebGLRenderTarget(512,256,{generateMipmaps:true});
    let fail=false;
    const device={setRenderTarget:(rt:WebGLRenderTarget)=>{
      expect(rt.texture.generateMipmaps).toBe(false);
      if(fail)throw Error('lost context');
    }} as unknown as WebGLRenderer;
    bindPassTarget(device,t);
    expect(t.texture.generateMipmaps).toBe(true);
    fail=true;
    expect(()=>bindPassTarget(device,t)).toThrow('lost context');
    expect(t.texture.generateMipmaps).toBe(true);
    t.dispose();
  });
});
