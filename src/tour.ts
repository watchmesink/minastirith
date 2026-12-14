import { MathUtils, Vector3 } from 'three';
import { frameView } from './camera-path';
import type { LightPreset, Vec3, Viewpoint } from './types';

interface Shot {
  id:string;
  seconds:number;
  light:LightPreset;
  // Metres relative to the final composition, in the same axes as the
  // city. Aim and dolly travel independently to keep subjects in frame.
  dolly:Vec3;
  pan:Vec3;
  zoom:number;
}

// A day from the stream beneath the southern road to dusk on the north
// wall. Distinct camera moves, each landing on a named, shareable view.
export const sequence:Shot[]=[
  {id:'brook',     seconds:6,light:'morning', dolly:[1.75,.14,-1.3],pan:[.5,-1,1.5],zoom:3},
  {id:'arrival',   seconds:7,light:'morning', dolly:[143,-53,21],pan:[8,-17,21],zoom:1},
  {id:'track',     seconds:5,light:'morning', dolly:[3.9,.64,2.49],pan:[1.9,.85,1.01],zoom:3},
  {id:'gate',      seconds:6,light:'morning', dolly:[13,1.5,-18],pan:[1,-3,0],zoom:2},
  {id:'tenements', seconds:5,light:'morning', dolly:[-1.5,.21,2.25],pan:[-1,1.4,-1],zoom:4},
  {id:'paved-way', seconds:5,light:'morning', dolly:[-1,3,-3],pan:[1,-1,1],zoom:2},
  {id:'potters',   seconds:5,light:'daylight',dolly:[.155,.09,-.275],pan:[-.46,-.207,.44],zoom:3},
  {id:'terraces',  seconds:6,light:'daylight',dolly:[-46,-28,71],pan:[-12,-7,13],zoom:3},
  {id:'ridge',     seconds:6,light:'daylight',dolly:[13,13,-6],pan:[-13,38,-19],zoom:3},
  {id:'seventh-gate',seconds:5,light:'daylight',dolly:[5.8,3.25,3.11],pan:[1.2,-.67,-1.1],zoom:2},
  {id:'tree',      seconds:6,light:'daylight',dolly:[-3.6,-.7,-.69],pan:[.4,.64,-.42],zoom:2},
  {id:'throne',    seconds:6,light:'daylight',dolly:[3.67,.23,0],pan:[0,-1.5,0],zoom:0},
  {id:'watch',     seconds:7,light:'daylight',dolly:[85,-24,-57],pan:[-34,14,-2],zoom:4},
  {id:'high-ledge',seconds:7,light:'evening', dolly:[6.3,7.71,-9.42],pan:[-7,26,-4],zoom:4},
  {id:'riverbank', seconds:6,light:'evening', dolly:[.5,.44,-2.7],pan:[24,-10,0],zoom:2},
  {id:'afterglow', seconds:8,light:'evening', dolly:[109,26,32],pan:[26,-16,14],zoom:3},
];

export const runtime=sequence.reduce((s,shot)=>s+shot.seconds,0);

export function compose(shot:Shot,view:Viewpoint,aspect:number,reduced=false){
  const end=frameView(view,aspect);
  const start={position:end.position.clone(),target:end.target.clone(),fov:end.fov};
  if(!reduced){
    start.position.add(new Vector3(...shot.dolly));
    start.target.add(new Vector3(...shot.pan));
    start.fov+=shot.zoom;
  }
  return {start,end};
}

/** Keep the outgoing print in GPU memory while the next shot's assets
 * stream in. A slow or failed optional download cannot stall the tour.
 * Time is measured in visible seconds. Long decodes never skip a shot. */
export class Tour {
  index=-1;
  elapsed=0;
  paused=false;
  dissolve=-1;
  private next=0;
  private waiting=0;
  private move?:ReturnType<typeof compose>;
  private readonly views:Viewpoint[];

  constructor(views:Viewpoint[],private enter:(view:Viewpoint,light:LightPreset)=>void){
    this.views=sequence.map(shot=>{
      const view=views.find(v=>v.id===shot.id);
      if(!view)throw Error('Missing tour viewpoint '+shot.id);
      return view;
    });
  }

  get progress():number {
    let before=0;
    for(let i=0;i<this.index;i++)before+=sequence[i].seconds;
    return Math.min(1,(before+this.elapsed)/runtime);
  }

  skip(direction:number):void {
    this.next=MathUtils.clamp(Math.max(this.index,0)+direction,0,sequence.length-1);
    this.paused=false;
  }

  update(dt:number,aspect:number,ready:boolean,reduced:boolean):boolean {
    dt=Math.min(dt,.08);
    if(this.next>=0){
      // draw the last frame before changing camera, light or shadow maps
      if(this.dissolve!==0){this.dissolve=0;return false;}
      this.index=this.next;this.next=-1;
      this.elapsed=0;this.waiting=0;this.dissolve=.00001;
      const shot=sequence[this.index],view=this.views[this.index];
      this.move=compose(shot,view,aspect,reduced);
      this.enter(view,shot.light);
      return false;
    }
    if(this.paused){this.dissolve=-1;return false;}
    if(!this.elapsed&&!ready&&this.waiting<(this.index?1.7:6)){
      this.waiting+=dt;
      return false;
    }
    const duration=sequence[this.index].seconds;
    this.elapsed=Math.min(duration,this.elapsed+dt);
    if(this.dissolve>0)this.dissolve=this.elapsed>=.84?-1:MathUtils.smoothstep(this.elapsed,0,.84);
    if(this.elapsed===duration){
      if(this.index===sequence.length-1)return true;
      this.next=this.index+1;
    }
    return false;
  }

  /** The last fraction of a second is a stationary exposure. */
  frame(position:Vector3,target:Vector3):number|undefined {
    if(!this.move)return;
    const {start,end}=this.move;
    const fraction=MathUtils.smoothstep(this.elapsed,0,sequence[this.index].seconds-.42);
    position.lerpVectors(start.position,end.position,fraction);
    target.lerpVectors(start.target,end.target,fraction);
    return MathUtils.lerp(start.fov,end.fov,fraction);
  }
}
