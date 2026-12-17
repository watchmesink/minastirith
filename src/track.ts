import * as THREE from 'three';
import type { GroundIndex } from './ground';
import type { Quality } from './types';

// Same route as orchard_track in the planter and the lane in terrain.glsl.
// Divide the transverse distance by the slope of the centreline so that
// both wheel tracks keep the axle width, including on the steepest bend.
function trackZ(x:number):number {
  const t=x-375;
  return .64*t+20*Math.sin(t/76)+6.7*Math.sin(t/23);
}
function stretch(x:number):number {
  const t=x-375;
  return Math.sqrt(1+(.64+20/76*Math.cos(t/76)+6.7/23*Math.cos(t/23))**2);
}
export function trackOffset(x:number,z:number):number{return (z-trackZ(x))/stretch(x);}

export function wear(x:number,distance:number):number{
  return .52+.24*Math.sin(x*.334+distance*.71)+.122*Math.cos(x*.615-distance)
    +.101*Math.sin(.085*x)+.056*Math.sin(2.7*x+distance*4.);
}
// Wain wheel contact centres in figures.ts are 1.882 m apart.
// Vary the route of successive wheels, keeping a single axle width.
export const axleHalf=.941;
function wheelDistance(x:number,d:number){
  const drift=.052*Math.sin(x*.72)+.017*Math.sin(x*1.63)+.021*Math.cos(.154*x);
  return Math.abs(Math.abs(d+drift)-axleHalf);
}
export function rutHeight(x:number,distance:number):number{
  const m=Math.abs(distance);
  const fade=THREE.MathUtils.smoothstep(x,390,430)*(1-THREE.MathUtils.smoothstep(x,1320,1490));
  const use=wear(x,distance);
  const mark=wheelDistance(x,distance);
  const groove=1-THREE.MathUtils.smoothstep(mark,.104,.334);
  const lip=1-THREE.MathUtils.smoothstep(Math.abs(mark-.294),.03,.189);
  const shoulder=1-THREE.MathUtils.smoothstep(m,1.47,2.59);
  const rough=.011*Math.sin(x*10.11+distance*14.7)*Math.cos(distance*11.2-x*2.44)
    +.009*Math.cos(x*1.9-distance*8.12)+.008*Math.sin(x*4.22+distance*3.11);
  // The unmodified ground forms the bed. Bank both sides of the furrow,
  // leaving the verge and the raised centre for stones and grass.
  return fade*shoulder*(.091+.012*Math.cos(x*.917)+.012*lip+rough*.74)*(1-(.56+.347*use)*groove);
}

const step=18,columns=52,rows=96;
export class CartTrack {
  readonly group=new THREE.Group();
  private cache=new Map<number,THREE.Mesh>();
  private center=-1;
  constructor(private ground:GroundIndex,private soil:THREE.Material){
    this.group.name='Pelennor · rutted track';
  }
  update(p:THREE.Vector3,quality:Quality,prepare=false){
    this.group.visible=quality!=='low'&&p.x>312&&p.x<1564&&Math.abs(trackOffset(p.x,p.z))<79;
    if(!this.group.visible)return;
    const center=Math.floor(p.x/step);
    if(this.center===center)return;
    // Build at most one new section per frame above the visibility
    // threshold. A direct visit still finishes all missing sections.
    this.center=prepare?-1:center;
    const lo=Math.max(21,center-5),hi=Math.min(82,center+5);
    for(const [id,mesh] of this.cache){
      if(id>=lo&&id<=hi)continue;
      mesh.geometry.dispose();this.group.remove(mesh);this.cache.delete(id);
    }
    for(let id=lo;id<=hi;id++){
      if(this.cache.has(id))continue;
      const section=this.build(id);
      if(!section)continue;
      this.group.add(section);this.cache.set(id,section);
      if(prepare)break;
    }
  }
  /** The rim throws small chips towards either bank. Place them on the
   * actual skewed triangles, including the bends where the two sections
   * have different widths. Seeds belong to the ground and survive flight. */
  gravel(cx:number,cz:number,emit:(x:number,y:number,z:number,r:number,h:number,rotation:number,tone:number,light:number)=>void){
    if(!this.group.visible||Math.abs(trackOffset(cx,cz))>25)return;
    const first=Math.floor((cx-23)/step),last=Math.floor((cx+23)/step);
    const stride=columns+1;
    for(let id=first;id<=last;id++){
      const attr=this.cache.get(id)?.geometry.getAttribute('position');
      if(!attr)continue;
      for(let k=0;k<rows;k++){
        const x=attr.getX(k*stride),z=attr.getZ(k*stride+columns/2);
        const groundRange=(x-cx)**2+(z-cz)**2;
        if(groundRange>25*25)continue;
        const bank=.5+.24*Math.sin(x*1.5)+.25*Math.cos(.84*x);
        let word=Math.imul(id*rows+k,0x56a8f67b);
        const rnd=()=>((word=Math.imul(word,1664525)+1013904223|0)>>>0)/4294967296;
        for(let j=5;j<columns-5;j++){
          const a=k*stride+j;
          const u=rnd(),v=rnd(),seed=rnd(),roll=rnd(),size=rnd(),tint=rnd();
          const d=(j+v-columns/2)*.1;
          const mark=wheelDistance(x,d);
          const lip=1-THREE.MathUtils.smoothstep(Math.abs(mark-.324),.105,.391);
          const scatter=(.028+lip*(.63+.25*bank))*(1-THREE.MathUtils.smoothstep(groundRange,9*9,23*23));
          if(seed>scatter)continue;
          // Mesh diagonal runs from (0,0) to (1,1) in each cell.
          const b=a+(u>v?stride:1),c=a+stride+1;
          const f=1-Math.max(u,v),g=Math.abs(u-v),h=Math.min(u,v);
          const px=f*attr.getX(a)+g*attr.getX(b)+h*attr.getX(c);
          const py=f*attr.getY(a)+g*attr.getY(b)+h*attr.getY(c);
          const pz=f*attr.getZ(a)+g*attr.getZ(b)+h*attr.getZ(c);
          const r=(.007+.023*size**3)*(.67+.49*lip);
          emit(px,py,pz,r,r*(.54+.52*seed),roll*Math.PI*2,.24+.57*tint,.96+3.96*tint*tint);
        }
      }
    }
  }
  private build(id:number):THREE.Mesh|undefined{
    const pos=[],colors=[],indices=[];
    for(let k=0;k<=rows;k++){
      const x=(id*rows+k)*step/rows;
      const z0=trackZ(x),width=stretch(x);
      for(let j=0;j<=columns;j++){
        const d=(j-columns*.5)*.1,z=z0+d*width;
        const base=this.ground.elevation(x,z);
        if(!Number.isFinite(base))return;
        const height=rutHeight(x,d);
        const shade=.881+.091*Math.sin(x*2.07+d*.7)*Math.cos(2.33*d-x*.42)+Math.min(.1,height);
        pos.push(x,base+height-.005,z);
        // Match the RGBA layout of the surrounding GLB and reuse its program.
        colors.push(shade,shade,shade,1);
        if(k===0||j===0)continue;
        const a=k*(columns+1)+j,b=a-columns-1;
        indices.push(b-1,b,a,a,a-1,b-1);
      }
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));
    geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere();
    const mesh=new THREE.Mesh(geo,this.soil);
    mesh.receiveShadow=true;
    mesh.layers.enable(1);mesh.layers.enable(2);
    return mesh;
  }
  dispose(){
    for(const mesh of this.cache.values())mesh.geometry.dispose();
    this.cache.clear();this.group.clear();
  }
}
