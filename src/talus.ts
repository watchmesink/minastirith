import * as THREE from 'three';
import type { GroundIndex } from './ground';
import type { Quality } from './types';

// Loose angular debris on the ledges between the weathered cliffs and
// the close-up scans. The origin of each solid lies inside its buried
// half, directly on the triangle from which its normal was measured.
function fragment():THREE.BufferGeometry{
  const positions:number[]=[],values:number[]=[];
  type Point=[number,number,number,number];
  const toe:Point=[.02,-.48,-.06,.31],crown:Point=[.21,.57,-.15,1.09];
  const skirt:Point[]=[[.94,-.22,.13,.45],[.53,-.08,-.66,.58],[-.37,.12,-.785,.66],
    [-.82,-.21,-.19,.52],[-.71,-.17,.42,.45],[.28,.11,.77,.73]];
  const cap:Point[]=[[.77,.27,.07,.86],[.436,.394,-.62,1.],[-.27,.488,-.63,.96],
    [-.68,.23,-.155,.79],[-.56,.287,.318,.84],[.214,.344,.53,.94]];
  const face=(a:Point,b:Point,c:Point)=>{
    for(const [x,y,z,shade] of [a,b,c]){
      positions.push(x,y,z);values.push(shade,shade,shade);
    }
  };
  for(let i=0;i<skirt.length;i++){
    const k=(i+1)%skirt.length;
    face(toe,skirt[k],skirt[i]);face(skirt[i],skirt[k],cap[k]);
    face(skirt[i],cap[k],cap[i]);face(crown,cap[i],cap[k]);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(values,3));
  g.computeVertexNormals();
  return g;
}

const step=16,reach=136,seeds=78;
const east=-266,foot=17;
// The outcrops on the shoulder must be in the contact index before
// any tile near the Silent Street is cached.
export function nearShoulder(p:THREE.Vector3){
  return p.x<east+reach+step&&p.x>-486-reach-step&&
    Math.abs(p.z)<176+reach+step&&p.y<146+reach+step;
}
export function belowTombs(x:number,y:number,z:number){
  return x> -486&&x<east&&Math.abs(z)<176&&y>foot&&y<145;
}
// Bound the instance buffer even for a full disc without any exclusions.
// A tile can contain at most one block per seed.
const capacity=seeds*(1+Math.ceil(2*reach/step))**2;
const up=new THREE.Vector3(0,1,0);

export class Talus{
  readonly mesh:THREE.InstancedMesh;
  private tiles=new Map<number,Float32Array>();
  private here=new THREE.Vector3(Infinity,Infinity,Infinity);
  constructor(private ground:GroundIndex,material:THREE.Material){
    const m=this.mesh=new THREE.InstancedMesh(fragment(),material,capacity);
    m.setColorAt(0,new THREE.Color());
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.instanceColor!.setUsage(THREE.DynamicDrawUsage);
    m.name='Mindolluin · fallen scree';
    m.layers.enable(1);m.layers.enable(2);m.receiveShadow=true;
    m.frustumCulled=false;m.visible=false;m.count=0;
  }
  private survey(i:number,j:number){
    const data:number[]=[];
    const normal=new THREE.Vector3(),align=new THREE.Quaternion(),yaw=new THREE.Quaternion();
    const transform=new THREE.Matrix4(),scale=new THREE.Vector3();
    let word=Math.imul(i+19,0x42dbb139)^Math.imul(j-23,0x919e60a1);
    const rnd=()=>((word=Math.imul(word,1664525)+1013904223|0)>>>0)/4294967296;
    for(let k=0;k<seeds;k++){
      const x=(i+rnd())*step,z=(j+rnd())*step;
      if(x>east||x< -2320||z< -1710||z>1240)continue;
      const y=this.ground.elevation(x,z,normal);
      const shoulder=belowTombs(x,y,z);
      if(x> -486&&!shoulder)continue;
      if(!(y>(shoulder?foot:110)&&y<933)||normal.y<(shoulder?.512:.071)||
          this.ground.occupied(x,z,y,1.81))continue;
      // Blocks collect just under the lip. Groups follow the same
      // inclined bedding as the outcrops in the landscape material.
      const bed=.21*x+.53*z+y;
      const fold=.47+.19*Math.sin(.71*bed+.27*x)+.24*Math.cos(.42*x+.36*z)+.14*Math.sin(x*1.71-z*.67);
      const pool=THREE.MathUtils.smoothstep(fold,.17,.87);
      let catchment=1;
      if(shoulder){
        // A shelf at the foot of a chute collects debris. A narrow
        // convex crest sheds it. Look both up and down the same line.
        const reach=3.42/Math.max(.15,Math.hypot(normal.x,normal.z));
        const dx=reach*normal.x,dz=reach*normal.z;
        const drop=y-this.ground.elevation(x+dx,z+dz);
        const rise=this.ground.elevation(x-dx,z-dz)-y;
        catchment=THREE.MathUtils.smoothstep(rise-drop,-2.36,2.77);
        if(drop>6.1||catchment<.061)continue;
      }
      if(rnd()>(.24+.73*pool+.224*normal.y)*catchment)continue;
      const r=(.178+1.14*rnd()**2.52)*(.72+.59*pool)*(.42+.58*catchment);
      const thickness=r*(.354+.44*rnd());
      const angle=.54+.87*(rnd()-.5)+Math.PI*Math.floor(4*rnd())*.5;
      align.setFromUnitVectors(up,normal).multiply(yaw.setFromAxisAngle(up,angle));
      transform.makeRotationFromQuaternion(align).scale(scale.set(r,thickness,r*(.56+.61*rnd())));
      transform.setPosition(x,y,z);
      const colour=.594+.54*rnd(),oxide=rnd();
      data.push(...transform.elements,colour*(.86+.26*oxide),colour,colour*(1.07-.23*oxide));
    }
    return Float32Array.from(data);
  }
  update(p:THREE.Vector3,quality:Quality){
    const m=this.mesh;
    if(quality==='low'||p.x< -2320-reach||p.z< -1710-reach||p.z>1240+reach||
        p.y>933+reach||p.y<foot-reach||((p.x> -486+reach||p.y<110-reach)&&!nearShoulder(p))){
      m.visible=false;return;
    }
    if(this.here.distanceToSquared(p)<7*7){m.visible=m.count>0;return;}
    this.here.copy(p);
    const retained=new Map<number,Float32Array>();
    const matrices=m.instanceMatrix.array,colour=m.instanceColor!.array;
    let count=0;
    for(let i=Math.floor((p.x-reach)/step);i<=Math.floor((p.x+reach)/step);i++){
      for(let j=Math.floor((p.z-reach)/step);j<=Math.floor((p.z+reach)/step);j++){
        if(((i+.5)*step-p.x)**2+((j+.5)*step-p.z)**2>(reach+.71*step)**2)continue;
        const key=65536*j+i;
        const values=this.tiles.get(key)??this.survey(i,j);
        retained.set(key,values);
        for(let k=0;k<values.length;k+=19){
          const x=values[k+12]-p.x,y=values[k+13]-p.y,z=values[k+14]-p.z;
          if(x*x+y*y+z*z>reach*reach)continue;
          for(let a=0;a<16;a++)matrices[16*count+a]=values[k+a];
          for(let a=0;a<3;a++)colour[3*count+a]=values[k+16+a];
          count++;
        }
      }
    }
    this.tiles=retained;
    m.count=count;
    m.visible=count>0;
    if(count)for(const attr of [m.instanceMatrix,m.instanceColor!]){
      attr.clearUpdateRanges();attr.addUpdateRange(0,count*attr.itemSize);
      attr.needsUpdate=true;
    }
  }
  dispose(){
    this.mesh.removeFromParent();this.mesh.geometry.dispose();this.mesh.dispose();this.tiles.clear();
  }
}
