import * as THREE from 'three';
import { softenEdges } from '../../src/renderer/arris';

// Render the production shader patch at precisely 1 mm per pixel. The
// three diagnostic channels show lime fraction and two normal components.
export function section(corners:number[],wash:number[]){
  const width=256,height=96;
  const renderer=new THREE.WebGLRenderer();
  renderer.setSize(width,height);
  const scene=new THREE.Scene();
  const camera=new THREE.OrthographicCamera(-.128,.128,.048,-.048,.01,4);
  camera.position.z=1;
  const material=new THREE.ShaderMaterial({
    vertexColors:true,
    vertexShader:`
      #include <color_pars_vertex>
      varying vec3 vViewPosition;
      void main(){
        #include <color_vertex>
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        vViewPosition=-p.xyz;
      }`,
    fragmentShader:`
      #include <color_pars_fragment>
      uniform bool swatches;
      varying vec3 vViewPosition;
      void main(){
        float roughnessFactor=.5;
        vec3 nonPerturbedNormal=vec3(0.,0.,1.);
        vec3 normal=nonPerturbedNormal;
        #include <lights_physical_fragment>
        float pattern=dot(mtEdges,vec4(1.,2.,4.,8.));
        gl_FragColor=vec4(vColor.a,.5+normal.xy*.5,1.);
        if(swatches)gl_FragColor.g=pattern/255.;
      }`,
    uniforms:{eyeTexel:{value:.001},swatches:{value:false}}
  });
  material.onBeforeCompile=shader=>{
    softenEdges(shader,'stone');
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_physical_fragment>','');
  };
  const geometry=new THREE.PlaneGeometry(.256,.096);
  const quad=new THREE.Mesh(geometry,material);
  scene.add(quad);
  const target=new THREE.WebGLRenderTarget(width,height);
  renderer.setRenderTarget(target);
  const data=new Uint8Array(width*4);
  function stripe(row:number){
    renderer.readRenderTargetPixels(target,0,row,width,1,data);
    return Array.from(data);
  }
  function ink(mesh:THREE.BufferGeometry,alpha:number[]){
    mesh.setAttribute('color',new THREE.Uint8BufferAttribute(
      alpha.flatMap(v=>[255,255,255,v]),4,true));
  }
  const ramp=new THREE.PlaneGeometry(.256,.096,width).toNonIndexed();
  try{
    // PlaneGeometry enumerates the top pair first, then the bottom pair.
    ink(geometry,corners);
    renderer.render(scene,camera);
    const top=stripe(height-3),middle=stripe(height/2),bottom=stripe(2);
    // Keep the right-hand edge in place. Move the opposite edge away.
    quad.scale.x=1.75;
    quad.position.x=-.096;
    renderer.render(scene,camera);
    const scaled=stripe(height/2);
    quad.scale.x=1;
    quad.position.x=0;
    quad.geometry=ramp;
    material.uniforms.swatches.value=true;
    ink(ramp,wash.flatMap(v=>Array(6).fill(v)));
    renderer.render(scene,camera);
    return {top,middle,bottom,scaled,ramp:stripe(height/2),error:renderer.getContext().getError()};
  }finally{
    geometry.dispose();ramp.dispose();material.dispose();target.dispose();renderer.dispose();
  }
}
