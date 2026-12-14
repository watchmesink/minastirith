import type { Matrix4 } from 'three';

// Eight strata in both dimensions, two points per quadrant.
// The two-dimensional mean is exactly the centre of the pixel.
const strata=[[1,-3],[-1,3],[5,1],[-3,-5],[-5,5],[-7,-1],[3,7],[7,-7]];
function centre(x:number):number {return x-Math.floor(x+.5);}

/** Register the subpixel sequence to the tracked surface. A pan by
 * half a shading pixel can cancel the odd/even offsets of a sequence
 * fixed to the screen. Project the centre ray into the last frame and
 * subtract only the fractional part of that drift. A free camera without
 * an anchor uses the point at infinity, compensating rotation alone. */
export class MotionJitter {
  private x=0;
  private y=0;
  private offset:[number,number]=[0,0];

  sample(index:number,count:number,fallback:readonly number[],previousClip:Matrix4,
         width:number,height:number,distance:number):readonly number[]{
    const e=previousClip.elements;
    const depth=distance>0?1/distance:0;
    const w=e[15]*depth-e[11];
    if(index===0||w<=.1){
      this.x=this.y=0;
    }else{
      const dx=.5*width*(e[12]*depth-e[8])/w;
      const dy=.5*height*(e[13]*depth-e[9])/w;
      this.x=centre(this.x+dx);
      this.y=centre(this.y+dy);
    }
    const point=count===8?strata[index%8]:fallback;
    const unit=count===8?1/16:1;
    this.offset[0]=centre(point[0]*unit-this.x);
    this.offset[1]=centre(point[1]*unit-this.y);
    return this.offset;
  }
}
