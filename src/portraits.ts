import { BufferAttribute, BufferGeometry, Color, Float32BufferAttribute, InstancedMesh, Mesh, Object3D } from 'three';
import { isStudy, speakingHead, studies, type Study } from './speech';

export type Portrait=Study|'horse'|'goat'|'cow'|'dog'|'herd';

/** Static source buffers in metres. Garments are built around these at runtime.
 * Colour lives in 8-bit sRGB in the file, linear RGB in the shading buffers. */
export class Portraits {
  private readonly parts=new Map<Portrait,BufferGeometry>();
  constructor(library:Object3D){
    for(const name of [...studies,'horse','goat','cow','dog','herd'] as const){
      const part=library.getObjectByName(name);
      if(!(part instanceof Mesh)||!part.geometry.index||!part.geometry.getAttribute('color'))
        throw Error('Missing figure study '+name);
      this.parts.set(name,isStudy(name)?speakingHead(part.geometry,name):part.geometry);
    }
  }
  get(name:Portrait):BufferGeometry{return this.parts.get(name)!;}

  /** Keep each pasture instance, collision shape and orientation. Only the
   * common prototype changes. The grazing neck bends down over the forelegs. */
  pastures(vegetation:Object3D):void{
    const source=this.get('herd');
    const p=source.getAttribute('position'),c=source.getAttribute('color');
    const scratch=new Color();
    vegetation.traverse(mesh=>{
      if(!(mesh instanceof InstancedMesh)||mesh.userData.refined)return;
      const match=/^pasture_(bay|black|chestnut|grey)_(standing|grazing)/.exec(mesh.name);
      if(!match)return;
      const coat=match[1],grazing=match[2]==='grazing';
      const colour=new Float32Array(p.count*3),positions=new Float32Array(p.count*3);
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
        const flex=grazing?Math.max(0,Math.min(1,(z+.55*y-1.17)/.68)):0;
        const t=flex*flex*(3-2*flex),angle=1.568*t;
        const sn=Math.sin(angle),cs=Math.cos(angle);
        // The original farm kit faces east. The articulated horse faces +Z.
        positions[3*i]=.46+(z-.46)*cs+(y-1.21)*sn+.52*t;
        positions[3*i+1]=1.21+(y-1.21)*cs-(z-.46)*sn-.08*t;
        positions[3*i+2]=-x;
        scratch.setRGB(c.getX(i),c.getY(i),c.getZ(i)).convertSRGBToLinear();
        const pigment=Math.max(0,Math.min(1,(scratch.r-.023)*10));
        if(coat==='grey'){
          const m=.032+.38*pigment+.56*scratch.r;
          scratch.setRGB(m,m*.976,m*.952);
        }else if(coat==='black')scratch.setRGB(.009+.071*scratch.r,.008+.143*scratch.g,.008+.21*scratch.b);
        else if(coat==='chestnut')scratch.setRGB(scratch.r*1.29,scratch.g*1.28,scratch.b*.87);
        scratch.toArray(colour,i*3);
      }
      const geo=source.clone();
      geo.setAttribute('position',new BufferAttribute(positions,3));
      geo.setAttribute('color',new Float32BufferAttribute(colour,3));
      geo.computeVertexNormals();
      geo.computeBoundingBox();geo.computeBoundingSphere();
      mesh.geometry.dispose();
      mesh.geometry=geo;
      mesh.userData.refined=true;
      mesh.computeBoundingSphere();
    });
  }
}
