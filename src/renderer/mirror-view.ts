import * as THREE from 'three';
import { projectionDepth } from './depth';

/** Reflect the actual eye, including roll and focal length, in n.p = h.
 * The near plane keeps only the visible side. A bounded receiver can use
 * a sub-frustum, in reflected NDC, before the oblique depth row is set.
 */
export class MirrorView extends THREE.PerspectiveCamera {
  private plane=new THREE.Plane();
  private clip=new THREE.Vector4();
  private corner=new THREE.Vector4();
  private look=new THREE.Vector3();
  aim(eye:THREE.PerspectiveCamera,axis:THREE.Vector3,h:number,rect?:THREE.Box2):boolean {
    this.position.copy(eye.position).addScaledVector(axis,2*(h-eye.position.dot(axis)));
    eye.getWorldDirection(this.look).reflect(axis);
    this.up.set(0,1,0).applyQuaternion(eye.quaternion).reflect(axis);
    this.lookAt(this.look.add(this.position));
    this.near=eye.near;this.far=eye.far;this.fov=eye.fov;this.aspect=eye.aspect;
    this.updateMatrixWorld();
    const reverse=eye.reversedDepth;
    projectionDepth(this,reverse);
    this.projectionMatrix.copy(eye.projectionMatrix);
    const m=this.projectionMatrix.elements;
    if(rect){
      const x=2/(rect.max.x-rect.min.x),y=2/(rect.max.y-rect.min.y);
      m[0]*=x;m[5]*=y;
      m[8]=x*(m[8]+.5*(rect.min.x+rect.max.x));
      m[9]=y*(m[9]+.5*(rect.min.y+rect.max.y));
    }
    // Lengyel's oblique near plane in reflected camera space.
    this.plane.normal.copy(axis);this.plane.constant=-h-.015;
    this.plane.applyMatrix4(this.matrixWorldInverse);
    const n=this.plane.normal;
    const clip=this.clip.set(n.x,n.y,n.z,this.plane.constant);
    this.corner.set((Math.sign(clip.x)+m[8])/m[0],(Math.sign(clip.y)+m[9])/m[5],-1,((reverse?0:1)+m[10])/m[14]);
    const alignment=clip.dot(this.corner);
    if(alignment<.00001)return false;
    // Forward near plane is -w. Reversed is +w with the far corner at 0.
    clip.multiplyScalar((reverse?-1:2)/alignment);
    m[2]=clip.x;m[6]=clip.y;m[10]=clip.z+(reverse?-1:1);m[14]=clip.w;
    this.projectionMatrixInverse.copy(this.projectionMatrix).invert();
    return true;
  }
}
