import * as THREE from 'three';
import { ScreenPass, surface } from './pass';

/** The recorder supplies regularly spaced poses while the shutter is open.
 * Defocus, glare and the iris belong to each pose. Tone mapping, transfer,
 * grain and the transition to the next shot belong to the finished frame.
 * No 8-bit intermediate, readback or per-pose canvas copy. */
export class Shutter {
  private plate=surface('Exposure · linear irradiance',THREE.HalfFloatType);
  private integrate:ScreenPass;
  private print:ScreenPass;
  private weight={value:1};
  private steps=0;
  private taken=0;

  constructor(film:ScreenPass){
    const {fragmentShader,uniforms}=film.material;
    this.integrate=new ScreenPass('Open shutter','#define MT_EXPOSE\n'+fragmentShader,
      {...uniforms,shutterWeight:this.weight});
    const m=this.integrate.material;
    m.transparent=true;
    m.blendSrc=THREE.OneFactor;
    m.blendDst=THREE.OneFactor;
    m.blendEquation=THREE.AddEquation;
    this.print=new ScreenPass('Develop exposure','#define MT_DEVELOP\n'+fragmentShader,
      {...uniforms,sensor:{value:this.plate.texture}});
  }
  get active(){return this.taken<this.steps;}
  open(steps:number){
    if(this.active)throw Error('Previous shutter is still open');
    if(!Number.isInteger(steps)||steps<1||steps>16)throw RangeError('Expected 1–16 poses');
    this.steps=steps;this.taken=0;
    this.weight.value=1/steps;
  }
  add(device:THREE.WebGLRenderer){
    if(!this.active)throw Error('No open shutter');
    const {width,height}=device.domElement;
    if(!this.taken)this.plate.setSize(width,height);
    if(this.plate.width!==width||this.plate.height!==height)throw Error('Resized during an exposure');
    // Overwrite every texel on the first pass, then add with unit
    // coefficients. The current content of the backbuffer is irrelevant.
    const clear=device.autoClear;
    device.autoClear=false;
    try{
      this.integrate.material.blending=this.taken?THREE.CustomBlending:THREE.NoBlending;
      this.integrate.draw(device,this.plate);
    }finally{device.autoClear=clear;}
    if(++this.taken===this.steps)this.print.draw(device,null);
  }
  dispose(){
    this.plate.dispose();this.integrate.dispose();this.print.dispose();
  }
}
