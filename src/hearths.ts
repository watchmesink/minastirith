import * as THREE from 'three';
import type { Vec3 } from './types';

/** A single draw of curved, camera-facing ribbons. Each fire starts at an
 * exported chimney pot. Faster air above the roofs bends the cooling plume. */
export function hearths(mouths: Vec3[], clock: THREE.IUniform<number>, fillTint:THREE.IUniform<THREE.Color>={value:new THREE.Color()}) {
  const shape=new THREE.PlaneGeometry(1,1,1,10);
  const material=new THREE.ShaderMaterial({
    uniforms:{clock,fillTint},side:THREE.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float clock;
      varying vec2 plume;
      varying float opacity;
      varying float seed;
      void main(){
        vec3 mouth=instanceMatrix[3].xyz;
        seed=fract(dot(mouth,vec3(.513,.021,.347)));
        float age=uv.y;
        float height=age*(11.+9.*seed);
        float drift=height*age;
        vec3 p=mouth+vec3(drift*.47,height,drift*.29);
        vec4 view=viewMatrix*vec4(p,1.);
        view.x+=position.x*(.54+height*.56)+age*sin(height*.65-clock*.78+seed*79.);
        float d=distance(mouth,cameraPosition);
        opacity=smoothstep(3.,16.,d)*(1.-smoothstep(1450.,2220.,d));
        plume=vec2(uv.x*2.-1.,age);
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`
      uniform float clock;
      uniform vec3 fillTint;
      varying vec2 plume;
      varying float opacity;
      varying float seed;
      float hash(vec2 p){
        vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));
        v+=dot(v,v.yzx+33.33);
        return fract((v.x+v.y)*v.z);
      }
      float noise(vec2 p) {
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
                   mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec2 uv=plume*vec2(1.7,5.4)+vec2(seed*150.,-.54*clock);
        float mass=noise(uv)*.68+noise(uv*2.7)*.32;
        float x=plume.x+(mass-.5)*.49;
        float edge=1.-smoothstep(.0,.82,abs(x));
        float a=edge*opacity*(1.-plume.y)*(1.-plume.y)*(.08+.27*mass);
        gl_FragColor=vec4(mix(vec3(.29,.26,.23),vec3(.68,.68,.66),plume.y)*fillTint,a);
      }`
  });
  const mesh=new THREE.InstancedMesh(shape,material,mouths.length);
  const matrix=new THREE.Matrix4();
  mouths.forEach((point,i)=>mesh.setMatrixAt(i,matrix.makeTranslation(...point)));
  mesh.name='Hearth smoke';
  mesh.computeBoundingSphere();
  mesh.boundingSphere!.radius+=27;
  mesh.renderOrder=2;
  return mesh;
}
