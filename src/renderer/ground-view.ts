import { Color, DynamicDrawUsage, Frustum, InstancedMesh, Matrix4, Sphere, type Camera } from 'three';

/** A 4 m tile rebuild can populate meadow detail in every direction.
 * Keep that full list on the reflection and shadow layers. Only the eye
 * uses a compact prefix, in the same order and with the same colours.
 * Ground transforms are world-space and have no shear. */
export class GroundView {
  readonly visible:InstancedMesh;
  private from=new Matrix4();
  private order:Int32Array;
  private bounds:Float32Array;
  private version=-1;
  private sphere=new Sphere();
  private reach:number;
  private margin:number;

  constructor(private source:InstancedMesh) {
    const {geometry,material,instanceMatrix}=source;
    if(!source.instanceColor)throw Error('Expected tinted ground cover');
    if(!geometry.boundingSphere)geometry.computeBoundingSphere();
    const shape=geometry.boundingSphere!;
    // Bound the animation about the root. In the distance the vertex
    // shader lowers a blade by 0.12 local units, and wind can move its
    // tip laterally by 0.09 times its unscaled height in world space.
    this.reach=shape.radius+shape.center.length()+.12;
    this.margin=.11*this.reach+.12;
    const capacity=instanceMatrix.count;
    this.order=new Int32Array(capacity);
    this.bounds=new Float32Array(capacity);
    source.layers.disable(0);
    const mesh=this.visible=new InstancedMesh(geometry,material,capacity);
    mesh.name=source.name+' · camera';
    mesh.receiveShadow=source.receiveShadow;
    mesh.frustumCulled=false;
    mesh.setColorAt(0,new Color());
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.instanceColor!.setUsage(DynamicDrawUsage);
    mesh.count=0;
    mesh.visible=false;
  }
  update(frustum:Frustum):void {
    const {source,visible,order,bounds,sphere}=this;
    const matrices=source.instanceMatrix;
    const src=matrices.array,dst=visible.instanceMatrix.array;
    const colour=source.instanceColor!.array,tints=visible.instanceColor!.array;
    if(this.version!==matrices.version){
      this.version=matrices.version;
      order.fill(-1);
      for(let i=0;i<source.count;i++){
        this.from.fromArray(src,i*16);
        bounds[i]=this.reach*this.from.getMaxScaleOnAxis()+this.margin;
      }
    }
    let count=0,first=Infinity,last=-1;
    for(let i=0;i<source.count;i++){
      const m=i*16;
      sphere.center.set(src[m+12],src[m+13],src[m+14]);
      sphere.radius=bounds[i];
      if(!frustum.intersectsSphere(sphere))continue;
      const j=count++;
      if(order[j]===i)continue;
      order[j]=i;
      first=Math.min(j,first);
      last=j;
      for(let k=0;k<16;k++)dst[16*j+k]=src[m+k];
      for(let k=0;k<3;k++)tints[3*j+k]=colour[3*i+k];
    }
    visible.count=count;
    visible.visible=count>0;
    if(last>=0)for(const attr of [visible.instanceMatrix,visible.instanceColor!]){
      // Three consumes and clears ranges on the next actual upload.
      // Include any unsubmitted dirty entries if the group was hidden.
      attr.addUpdateRange(first*attr.itemSize,(last+1-first)*attr.itemSize);
      attr.needsUpdate=true;
    }
  }
  dispose():void {
    this.visible.removeFromParent();
    this.visible.dispose();
    this.source.layers.enable(0);
  }
}

/** Only use per-instance tests on the heavier near meshes. The far
 * atlas billboards cost fewer cycles than a per-root CPU test. */
export class GroundFrustum {
  private layers:GroundView[]=[];
  private matrix=new Matrix4();
  private frustum=new Frustum();
  private previous=new Matrix4();
  private refreshed=false;
  add(mesh:InstancedMesh):void {
    const eye=new GroundView(mesh);
    mesh.parent!.add(eye.visible);
    this.layers.push(eye);
    this.refreshed=false;
  }
  update(camera:Camera,rebuilt:boolean):void {
    camera.updateMatrixWorld();
    this.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    if(!rebuilt&&this.refreshed&&this.previous.equals(this.matrix))return;
    this.previous.copy(this.matrix);
    this.refreshed=true;
    this.frustum.setFromProjectionMatrix(this.matrix,camera.coordinateSystem,camera.reversedDepth);
    for(const eye of this.layers)eye.update(this.frustum);
  }
  dispose():void {for(const eye of this.layers)eye.dispose();this.layers.length=0;}
}
