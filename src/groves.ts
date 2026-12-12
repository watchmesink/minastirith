import { DynamicDrawUsage, Frustum, InstancedMesh, Matrix4, Sphere } from 'three';
import type { Camera, Object3D } from 'three';

interface Grove {
  mesh: InstancedMesh;
  original: Float32Array;
  bounds: Sphere[];
  order: Int32Array;
}

/** A single tree kit can span kilometres. Compact visible instances into
 * the same draw instead of submitting every orchard whenever one is visible. */
export class Groves {
  private batches:Grove[]=[];
  private previous=new Matrix4();
  private view=new Matrix4();
  private frustum=new Frustum();
  private lastShadow=false;

  constructor(root:Object3D) {
    root.updateWorldMatrix(true,true);
    const local=new Matrix4();
    root.traverse(mesh=>{
      if(!(mesh instanceof InstancedMesh)||mesh.instanceColor||mesh.count<15)return;
      const bounds:Sphere[]=[];
      mesh.geometry.computeBoundingSphere();
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,local);
        bounds.push(mesh.geometry.boundingSphere!.clone().applyMatrix4(local.premultiply(mesh.matrixWorld)));
      }
      mesh.frustumCulled=false;
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      const original=new Float32Array(mesh.instanceMatrix.array);
      this.batches.push({mesh,original,bounds,order:new Int32Array(mesh.count).fill(-1)});
    });
  }

  update(camera:Camera,refreshShadow:boolean):void {
    camera.updateMatrixWorld();
    this.view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    if(this.lastShadow===refreshShadow&&this.previous.equals(this.view))return;
    this.previous.copy(this.view);
    this.lastShadow=refreshShadow;
    this.frustum.setFromProjectionMatrix(this.view);
    for(const {mesh,original,bounds,order} of this.batches){
      let count=0,dirty=false;
      const matrices=mesh.instanceMatrix;
      for(let i=0;i<bounds.length;i++){
        // Keep all possible offscreen casters for the cached shadow pass.
        if(!refreshShadow&&!this.frustum.intersectsSphere(bounds[i]))continue;
        if(order[count]!==i){
          order[count]=i;
          for(let j=0;j<16;j++)matrices.array[count*16+j]=original[i*16+j];
          dirty=true;
        }
        count++;
      }
      mesh.count=count;
      mesh.visible=count>0;
      if(dirty){
        matrices.clearUpdateRanges();
        matrices.addUpdateRange(0,count*16);
        matrices.needsUpdate=true;
      }
    }
  }
}
