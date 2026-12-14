import { Box3, type BufferGeometry, type InstancedMesh, Matrix4, Vector3 } from 'three';

type Profile = {box:Box3; elevation(x:number,z:number,h:number):number};
type Outcrop = {profile:Profile; box:Box3; inverse:Matrix4};

/** Reject plants which would have to grow through a loose boulder.
 * Keep one triangle index per scan. A separate inverse for each instance
 * also handles a tilted and non-uniformly scaled block on a steep slope. */
export class StoneContact {
  private scans=new WeakMap<BufferGeometry,Profile>();
  private rocks:Outcrop[]=[];
  private grid=new Map<number,Outcrop[]>();
  private pose=new Matrix4();
  private root=new Vector3();
  private tip=new Vector3();
  private local=new Vector3();
  private count=0;
  constructor(private index:(g:BufferGeometry)=>Profile){}

  clear(){
    this.count=0;
    this.grid.clear();
  }
  include(mesh:InstancedMesh){
    if(!mesh.count)return;
    const {geometry}=mesh;
    let profile=this.scans.get(geometry);
    if(!profile)this.scans.set(geometry,profile=this.index(geometry));
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,this.pose);
      const rock=this.rocks[this.count++]??{profile,box:new Box3(),inverse:new Matrix4()};
      this.rocks[this.count-1]=rock;
      rock.profile=profile;
      rock.inverse.copy(this.pose).invert();
      // Index the base of a leaning shoot as well as the contact point.
      const {min,max}=rock.box.copy(profile.box).applyMatrix4(this.pose).expandByScalar(.68);
      for(let x=Math.floor(min.x/4);x<=Math.floor(max.x/4);x++)
      for(let z=Math.floor(min.z/4);z<=Math.floor(max.z/4);z++){
        const key=65536*z+x;
        let list=this.grid.get(key);
        if(!list)this.grid.set(key,list=[]);
        list.push(rock);
      }
    }
  }
  private blocked(m:Matrix4,height:number,lean:number){
    const p=this.root.setFromMatrixPosition(m);
    const list=this.grid.get(Math.floor(p.x/4)+65536*Math.floor(p.z/4));
    if(!list)return false;
    const tip=this.tip.set(lean,height,lean*.35).applyMatrix4(m);
    for(const {box,inverse,profile} of list){
      if(!box.containsPoint(p))continue;
      for(let i=0;i<3;i++){
        const t=this.local.lerpVectors(p,tip,.5*i).applyMatrix4(inverse);
        if(t.y<profile.elevation(t.x,t.z,-Infinity)+.011)return true;
      }
    }
    return false;
  }
  /** Remove from the source before the eye/shadow/reflection split. */
  prune(mesh:InstancedMesh,height:number,lean:number){
    const m=mesh.instanceMatrix.array,c=mesh.instanceColor?.array;
    let n=0;
    for(let i=0;i<mesh.count;i++){
      if(this.blocked(this.pose.fromArray(m,16*i),height,lean))continue;
      if(n!==i){
        m.copyWithin(16*n,16*i,16*i+16);
        c?.copyWithin(3*n,3*i,3*i+3);
      }
      n++;
    }
    mesh.count=n;
  }
}
