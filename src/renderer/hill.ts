import { Box3, Frustum, InstancedMesh, Matrix4, Mesh, Vector3 } from 'three';
import type { Object3D, PerspectiveCamera } from 'three';
import type { SceneManifest } from '../types';

interface Surface{mesh:Mesh;box:Box3}

/** A volume strictly inside the five successive rock fills. The sixth
 * street is its lid. Nothing here assumes a closed gate or an opaque
 * parapet. The north and south portions overlap, leaving both rear
 * cuts of the hill outside the volume. */
export class Hill {
  private slope=0;
  private foot=0;
  private top=0;
  private tiers:SceneManifest['levels']=[];
  private x=0;
  private y=0;
  private z=0;
  private radius=0;
  available=false;

  constructor(tiers:SceneManifest['levels']){
    this.tiers=tiers;
    if(tiers.length<6)return;
    const run=tiers[5].height-tiers[1].height;
    if(run<=0)return;
    this.top=tiers[5].height-1;
    this.slope=(tiers[1].radius-tiers[5].radius)/run;
    // At every riser the taper fits below the narrowest inside cut.
    // 1.03 m of rock relief, chord error and packed vertex tolerances
    // are all inside this four-metre margin.
    this.foot=Math.min(...tiers.slice(1,6).map((l,i)=>l.radius+this.slope*tiers[i].height-4));
  }

  update(eye:Vector3):void{
    this.available=false;
    if(this.foot<=0||eye.y<.5)return;
    const {x,y,z}=eye;
    // A free camera can enter solid rock. In that case the outside
    // envelope does not bound its first visible face.
    if(y<=this.top+1){
      let i=1;
      while(i<5&&y>this.tiers[i].height)i++;
      if(x*x+z*z<(this.tiers[i].radius+.5)**2)return;
    }
    this.x=x;this.y=y;this.z=z;
    this.radius=this.foot-this.slope*y;
    this.available=true;
  }

  // Clip a segment to the horizontal slabs and one rear cut. Inside
  // this interval the squared distance to the tapered side is quadratic.
  private covered(x:number,y:number,z:number,side:number):boolean{
    const dx=x-this.x,dy=y-this.y,dz=z-this.z;
    let lo=0,hi=1;
    if(this.y>this.top){
      if(y>=this.top)return false;
      lo=(this.top-this.y)/dy;
    }else if(y>this.top)hi=(this.top-this.y)/dy;
    if(y<.4)hi=Math.min(hi,(.4-this.y)/dy);

    // tan(2.28 - pi/2) > .84. Both half-planes are inset eastward.
    const start=this.x+side*this.z-1;
    const end=x+side*z-1;
    if(start<0){
      if(end<=0)return false;
      lo=Math.max(lo,start/(start-end));
    }else if(end<0)hi=Math.min(hi,start/(start-end));
    if(lo>=hi)return false;

    const dr=this.slope*dy;
    const a=dx*dx+dz*dz-dr*dr;
    const b=this.x*dx+this.z*dz+this.radius*dr;
    const t=a>0?Math.max(lo,Math.min(hi,-b/a)):(a*(lo+hi)+2*b<0?hi:lo);
    const u=this.x+t*dx,v=this.z+t*dz,r=this.radius-t*dr;
    return u*u+v*v<r*r;
  }

  hidden(box:Box3):boolean{
    if(!this.available)return false;
    const {min,max}=box;
    if(Math.min(min.y,this.y)>=this.top)return false;
    // The shadow of a convex solid as seen from a point is convex.
    // All eight corners must be behind the SAME solid. A mix of rays
    // crossing different halves does not prove that the span is hidden.
    const side=this.z+min.z+max.z>0?.81:-.81;
    return this.behind(min,max,side)||this.behind(min,max,-side);
  }

  private behind(min:Vector3,max:Vector3,s:number):boolean{
    // Test the highest corners first. Most roofs survive this test.
    for(let i=0;i<8;i++)if(!this.covered(i&1?max.x:min.x,i&4?min.y:max.y,i&2?max.z:min.z,s))return false;
    return true;
  }
}

/** Additional eye-only culling for the static city. Three's bounding
 * sphere is loose on long horizontal strips of terrain. Use a world
 * box, then test the rock. Never change the set of light casters. */
export class StreetVisibility{
  private readonly surfaces:Surface[]=[];
  private readonly hidden:Mesh[]=[];
  private readonly frustum=new Frustum();
  private readonly view=new Matrix4();
  private hill?:Hill;
  enabled=true;

  index(roots:Object3D[],levels:SceneManifest['levels']):void{
    this.surfaces.length=0;
    this.hill=new Hill(levels);
    for(const root of roots){
      root.updateWorldMatrix(true,true);
      root.traverse(o=>{
        if(!(o instanceof Mesh)||o instanceof InstancedMesh||Array.isArray(o.material))return;
        if(!/^MT_(stone|trim|paving|wall_dark|terrain|rock|mountain|wood|roof|roof_warm|metal|dark|statuary|gold|silver|marble|glass|patina|verdigris|basalt|black_marble|hide|glaze)$/.test(o.material.name))return;
        const bounds=o.geometry.boundingBox;
        if(!bounds||bounds.isEmpty())return;
        const box=bounds.clone().applyMatrix4(o.matrixWorld).expandByScalar(.04);
        this.surfaces.push({mesh:o,box});
      });
    }
  }

  begin(eye:PerspectiveCamera):void{
    if(!this.enabled||!this.hill)return;
    this.view.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.view,eye.coordinateSystem,eye.reversedDepth);
    this.hill.update(eye.position);
    for(const {mesh,box} of this.surfaces){
      if(!mesh.layers.isEnabled(0)||!mesh.visible)continue;
      if(this.frustum.intersectsBox(box)&&!this.hill.hidden(box))continue;
      this.hidden.push(mesh);
      mesh.layers.disable(0);
    }
  }

  end():void{
    for(const mesh of this.hidden)mesh.layers.enable(0);
    this.hidden.length=0;
  }
}
