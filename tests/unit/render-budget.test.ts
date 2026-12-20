import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { CityRenderer, jitter, MotionBudget } from '../../src/renderer/city-renderer';
import { Atmosphere } from '../../src/atmosphere';
import { GroundIndex, trackOffset } from '../../src/ground';
import { course, streams, streamLevel, streamPlane } from '../../src/streams';
import { Groves } from '../../src/groves';
import { LifeSystem } from '../../src/life';
import { StreetOcclusion } from '../../src/occlusion';

import { CloudShade } from '../../src/renderer/clouds';
import { primeFlight } from '../../src/renderer/preflight';
import { surface } from '../../src/renderer/pass';
import { lightMaterial } from '../../src/renderer/lighting';
import { PlanarReflection, valleyAtlas, ValleyShadow, StreetShadow } from '../../src/renderer/secondary';
import { crownFrame } from '../../src/renderer/foliage';
import { Radiance } from '../../src/renderer/radiance';
import { figure } from '../../src/figures';

describe('preparing the first flight',()=>{
  it('keeps the WebGL material key stable while adding the stone finish',()=>{
    for(const [name,flag] of [['basalt','MT_DARK'],['hall_floor','MT_INLAY'],['marble','MT_DRESSED']]){
      const material=new THREE.MeshStandardMaterial();
      lightMaterial(material,name,new Radiance());
      const key=JSON.stringify(material.defines);
      const shader={defines:material.defines,uniforms:{},vertexShader:'',fragmentShader:''};
      material.onBeforeCompile(shader as THREE.WebGLProgramParametersWithUniforms,{} as THREE.WebGLRenderer);
      expect(JSON.stringify(material.defines)).toBe(key);
      expect(shader.defines).toHaveProperty(flag,1);
    }
  });
  it.each([false,true])('restores the eye and releases only temporary buffers, interrupted=%s',fail=>{
    const world=surface('Eye',THREE.HalfFloatType,true,THREE.FloatType);
    world.setSize(938,587);
    const fittings=new THREE.Group(),ground=new THREE.Group(),pass=new StreetShadow();
    const geometry=new THREE.PlaneGeometry(),material=new THREE.MeshStandardMaterial({map:new THREE.Texture()});
    const plants=new THREE.InstancedMesh(geometry,material,517);
    plants.layers.enable(4);plants.setColorAt(0,new THREE.Color());plants.count=0;ground.add(plants);
    fittings.add(new THREE.InstancedMesh(geometry,material,1));
    const owner=new THREE.Scene(),contact=new THREE.InstancedMesh(geometry,material,1);
    owner.add(new THREE.Group(),ground,new THREE.Group());
    ground.visible=false;plants.visible=false;
    const release=vi.fn(),temp=vi.fn(),image=vi.fn(),masks:number[]=[];
    for(const item of [material,geometry,plants,world])item.addEventListener('dispose',release);
    let active=world;
    const device={capabilities:{reversedDepthBuffer:true},
      getRenderTarget:()=>active,
      setRenderTarget:(target:THREE.WebGLRenderTarget)=>{
        active=target;
        if(target!==world)target.addEventListener('dispose',image);
      },
      render:(scene:THREE.Scene,camera:THREE.Camera)=>{
        expect(active).not.toBe(world);
        expect([active.width,active.height]).toEqual([8,8]);
        expect(camera.reversedDepth).toBe(true);
        if(!masks.length){
          const sample=scene.children.find(o=>o instanceof THREE.InstancedMesh);
          expect(sample).not.toBe(plants);
          sample!.addEventListener('dispose',temp);
        }
        masks.push(camera.layers.mask);
        if(fail&&camera.layers.isEnabled(4))throw Error('interrupted');
      },
    } as unknown as THREE.WebGLRenderer;
    const run=()=>primeFlight(device,world,fittings,ground,contact,undefined,pass,[]);
    if(fail)expect(run).toThrow('interrupted');else run();
    expect(masks).toContain(1<<1);
    expect(masks).toContain(1<<4);
    expect(fittings.parent).toBeNull();
    expect(active).toBe(world);
    expect(world.width).toBe(938);
    expect(owner.children[1]).toBe(ground);
    expect(ground.visible).toBe(false);
    expect(plants.visible).toBe(false);
    expect(plants.parent).toBe(ground);
    expect(plants.count).toBe(0);
    expect(temp).toHaveBeenCalledOnce();
    expect(image).toHaveBeenCalledOnce();
    expect(release).not.toHaveBeenCalled();
    pass.dispose();world.dispose();geometry.dispose();plants.dispose();contact.dispose();material.map!.dispose();material.dispose();
  });
});

describe('visibility and detail budgets',()=>{
  it('keeps the road and whole-valley projections registered in one texture',()=>{
    for(const limit of [2048,4096,8192])for(const quality of ['high','balanced'] as const){
      const [a,b]=valleyAtlas(quality,limit);
      expect(a+b).toBeLessThanOrEqual(limit);
      expect(a).toBeGreaterThanOrEqual(b);
      expect(9060/a).toBeGreaterThan(1776/b);
    }
    const air={light:new Radiance(),landscapeRevision:1} as unknown as Atmosphere;
    const light=air.light,pass=new ValleyShadow(),scene=new THREE.Scene();
    const sizes:number[][]=[],cameras:THREE.Camera[]=[];
    const device={capabilities:{maxTextureSize:8192},autoClear:true,
      setRenderTarget:(target:THREE.WebGLRenderTarget)=>sizes.push(target.viewport.toArray()),
      render:(_:THREE.Scene,c:THREE.Camera)=>cameras.push(c.clone())} as unknown as THREE.WebGLRenderer;
    for(const q of ['low','balanced','balanced'] as const)pass.render(device,scene,air,q);
    expect(sizes).toEqual([[0,0,2816,2816],[2816,0,2304,2304]]);
    expect(device.autoClear).toBe(true);
    for(const p of [[634,41,0],[980,2,-341],[275,91,226]]){
      const a=new THREE.Vector3(...p).applyMatrix4(light.valleyMatrix.value);
      const b=new THREE.Vector3(...p).project(cameras[1]);
      const m=light.innerValley.value;
      expect((a.x-m.x)*m.z*2).toBeCloseTo(b.x,8);
      expect((a.y-m.y)*m.z*2).toBeCloseTo(b.y,8);
      expect(a.z*2-1).toBeCloseTo(b.z,8);
    }
    pass.dispose();
  });

  it('projects both banks, the Causeway and the port into the spare strip in either depth convention',()=>{
    const region={osgiliath:[18740,-15440],causeway:[14882.91,-12679.25],harlond:[3166.53,4443.88]};
    for(const reversedDepthBuffer of [false,true])for(const limit of [2048,8192]){
      const air={light:new Radiance(),region,landscapeRevision:3} as unknown as Atmosphere;
      const light=air.light,pass=new ValleyShadow();
      light.sunDirection.value.set(-.451,.516,.72).normalize();
      const sizes:number[][]=[],cameras:THREE.Camera[]=[];
      const device={capabilities:{maxTextureSize:limit,reversedDepthBuffer},autoClear:true,
        setRenderTarget:(target:THREE.WebGLRenderTarget)=>sizes.push(target.viewport.toArray()),
        render:(_:THREE.Scene,c:THREE.Camera)=>cameras.push(c.clone())} as unknown as THREE.WebGLRenderer;
      for(const q of ['high','high'] as const)pass.render(device,new THREE.Scene(),air,q);
      expect(sizes).toHaveLength(5);
      const [a,b]=valleyAtlas('high',limit);
      let right=a;
      for(const [i,[x,z]] of Object.values(region).entries()){
        const [u,v,w,h]=sizes[i+2];
        expect(v).toBe(b);
        expect(u).toBe(right);
        right=u+w;
        expect(right).toBeLessThanOrEqual(a+b);
        expect(h+v).toBeLessThanOrEqual(a);
        expect(w/h).toBe(i?1:2);
        const p=new THREE.Vector3(x+47.63,37.82,z-83.72);
        const broad=p.clone().applyMatrix4(light.valleyMatrix.value);
        const q=p.clone().project(cameras[i+2]);
        const ref=light.outerValley.value[i];
        expect((broad.x-ref.x)*ref.w*2*h/w).toBeCloseTo(q.x,7);
        expect((broad.y-ref.y)*ref.w*2).toBeCloseTo(q.y,7);
        expect(broad.z-ref.z).toBeCloseTo(reversedDepthBuffer?1-q.z:.5+.5*q.z,7);
      }
      pass.dispose();
    }
  });

  it('measures scattered crown layers about the canopy, including leaning trees',()=>{
    const tree=new THREE.BufferGeometry();
    tree.setAttribute('position',new THREE.Float32BufferAttribute([-4,3,-2,2,11,8,-1,7,3],3));
    crownFrame(tree);
    const a=tree.getAttribute('crownPoint');
    expect(Array.from(a.array)).toEqual([-127,-127,-127,127,127,127,0,0,0]);
    expect(a.normalized).toBe(true);
    crownFrame(tree);
    expect(tree.getAttribute('crownPoint')).toBe(a);
  });

  it('clips the reflected view to the outer wall, then releases it inside the city',()=>{
    const light=new Radiance(),mirror=new PlanarReflection(THREE.HalfFloatType);
    const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(48,1.6,.2,48000);
    const air={light,revision:1} as unknown as Atmosphere;
    const draw=vi.fn((_:THREE.Scene,reflected:THREE.Camera)=>{
      expect(light.mirror.value).toBeNull();
      expect(light.reflectedView.value).toBe(true);
      return reflected.position.clone();
    });
    const device={setRenderTarget:vi.fn(),render:draw} as unknown as THREE.WebGLRenderer;
    const frame=(x:number,z:number,time:number,low=false)=>{
      camera.position.set(x,8,z);
      camera.lookAt(0,8,0);camera.updateMatrixWorld();
      mirror.render(device,scene,camera,air,low?'low':'balanced',false,time);
    };
    frame(393,22,0);
    expect(light.mirrorNormal.value.toArray()).toEqual([1,0,0]);
    expect(light.mirrorLevel.value).toBe(324);
    expect(draw.mock.results[0].value?.toArray()).toEqual([255,8,22]);
    const project=(x:number)=>new THREE.Vector3(x,8,11).applyMatrix4(light.mirrorMatrix.value).z;
    expect(project(328)).toBeGreaterThan(-1);
    expect(project(321)).toBeLessThan(-1);
    frame(393,22,32);
    expect(draw).toHaveBeenCalledTimes(1);
    frame(0,352,55);
    expect(light.mirrorNormal.value.toArray()).toEqual([0,0,1]);
    expect(draw.mock.results[1].value?.toArray()).toEqual([0,8,280]);
    frame(208,4,88);
    expect(light.mirrorLevel.value).toBeLessThan(-1000);
    frame(393,22,550,true);
    expect(draw).toHaveBeenCalledTimes(2);
    expect(light.reflectedView.value).toBe(false);
    mirror.dispose();
  });

  it('reflects the pail and roadside rail at the actual local water heights',()=>{
    const scene=new THREE.Scene(),pass=new PlanarReflection(THREE.HalfFloatType);
    const air={light:new Radiance(),revision:1} as unknown as Atmosphere;
    const eye=new THREE.PerspectiveCamera(53,1.6,.15,42000);
    const renderer={setRenderTarget:vi.fn(),render:vi.fn()} as unknown as THREE.WebGLRenderer;
    const water=(x:number,y:number,z:number)=>{
      eye.position.set(x+1,y+1.7,z-1.8);eye.lookAt(x,y,z);eye.updateMatrixWorld();
      pass.render(renderer,scene,eye,air,'balanced',false,1000);
      expect(air.light.mirrorLevel.value).toBeCloseTo(y,5);
      eye.position.y=y-.05;eye.updateMatrixWorld();
      pass.render(renderer,scene,eye,air,'balanced',false,1100);
      expect(air.light.mirrorLevel.value).toBeLessThan(-1e3);
    };
    water(202.8*Math.cos(.64),71.97,202.8*Math.sin(.64));
    water(1111,.766,-16.8);
    pass.dispose();
  });

  it('moves the shadows with the moon and restores the daylight projection and fill',()=>{
    const air=new Atmosphere(new THREE.Scene(),()=>new THREE.Texture());
    const light=air.light,clouds=new CloudShade(light);
    const draw=vi.fn(),device={setRenderTarget:vi.fn(),render:draw} as unknown as THREE.WebGLRenderer;
    light.skyMap.value!.image={width:1024,height:256};
    clouds.render(device,true);
    const day=light.sunDirection.value.clone(),intensity=air.sun.intensity;
    air.setPreset('evening');
    const revision=air.landscapeRevision;
    air.setPreset('night');
    clouds.render(device,true);
    expect(air.landscapeRevision).toBeGreaterThan(revision);
    expect(light.night.value).toBe(true);
    expect(light.dusk.value).toBe(0);
    expect(light.cloudStrength.value).toBe(0);
    expect(light.fillTint.value.b).toBeGreaterThan(light.fillTint.value.r);
    expect(air.sun.intensity).toBeLessThan(intensity);
    expect(light.sunDirection.value.equals(day)).toBe(false);
    const moon=air.sun.position.clone().sub(air.sun.target.position).normalize();
    expect(moon.distanceTo(light.sunDirection.value)).toBeLessThan(1e-6);
    air.setPreset('daylight');
    clouds.render(device,true);
    expect(light.night.value).toBe(false);
    expect(light.fillTint.value.toArray()).toEqual([1,1,1]);
    expect(light.sunDirection.value).toEqual(day);
    expect(light.cloudStrength.value).toBe(clouds.strength);
    expect(draw).toHaveBeenCalledOnce();
    clouds.dispose();air.dispose();
  });

  it('projects the loaded sky once and shares its footprint until the sky or light changes',()=>{
    const light=new Radiance(),clouds=new CloudShade(light);
    const draw=vi.fn();
    const renderer={setRenderTarget:vi.fn(),render:draw} as unknown as THREE.WebGLRenderer;
    const image=new THREE.Texture();
    light.skyMap.value=image;
    clouds.render(renderer,true);
    expect(draw).not.toHaveBeenCalled();
    image.image={width:1024,height:256};
    image.needsUpdate=true;
    clouds.render(renderer,true);clouds.render(renderer,true);
    expect(draw).toHaveBeenCalledTimes(1);
    const footprint=light.cloudMap.value;
    expect(footprint?.format).toBe(THREE.RGFormat);
    clouds.render(renderer,false);
    expect(light.cloudStrength.value).toBe(0);
    clouds.render(renderer,true);
    expect(draw).toHaveBeenCalledTimes(1);
    expect(light.cloudStrength.value).toBe(clouds.strength);
    light.sunDirection.value.set(1,2,3).normalize();
    clouds.render(renderer,true);
    image.needsUpdate=true;
    clouds.render(renderer,true);
    light.skyAngles.value.y+=.04;
    clouds.render(renderer,true);
    expect(draw).toHaveBeenCalledTimes(4);
    light.cumulusShade.value=new THREE.Texture();
    clouds.render(renderer,true);
    light.cumulusShade.value.needsUpdate=true;
    clouds.render(renderer,true);clouds.render(renderer,true);
    expect(draw).toHaveBeenCalledTimes(6);
    light.cumulusShade.value.dispose();
    expect(light.cloudMap.value).toBe(footprint);
    image.dispose();clouds.dispose();
  });

  it('keeps the four wain wheels on the same two tracks on both meshes',()=>{
    for(const close of [false,true]){
      const g=figure('wain',close),j=g.getAttribute('joint'),p=g.getAttribute('position');
      const track=new Map<string,number>();
      for(let i=0;i<j.count;i++){
        if(j.getW(i)!==4)continue;
        const wheel=[j.getX(i),j.getZ(i)].map(n=>n.toFixed(3)).join(',');
        track.set(wheel,Math.min(track.get(wheel)??Infinity,p.getY(i)));
        expect(j.getY(i)).toBeCloseTo(.55);
      }
      expect([...track.keys()].sort()).toEqual(['-0.941,-0.795','-0.941,-2.410','0.941,-0.795','0.941,-2.410']);
      for(const contact of track.values())expect(Math.abs(contact)).toBeLessThan(.026);
      g.dispose();
    }
  });

  it('culls per tree in world coordinates and restores all casters when the light changes',()=>{
    const root=new THREE.Group(),camera=new THREE.PerspectiveCamera(60,1,.1,500);
    root.position.x=100;
    const trees=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial(),20);
    const m=new THREE.Matrix4();
    for(let i=0;i<20;i++) trees.setMatrixAt(i,m.makeTranslation(i*20-200,0,-12));
    root.add(trees);
    const grove=new Groves(root,trees.material);
    grove.update(camera,false);
    expect(trees.count).toBe(1);
    trees.getMatrixAt(0,m);
    expect(m.elements[12]).toBe(-100);
    const revision=trees.instanceMatrix.version;
    grove.update(camera,false);
    expect(trees.instanceMatrix.version).toBe(revision);
    camera.position.x=60;
    grove.update(camera,false);
    trees.getMatrixAt(0,m);
    expect(m.elements[12]).toBe(-40);
    camera.rotation.y=Math.PI;
    grove.update(camera,false);
    expect(trees.visible).toBe(false);
    grove.update(camera,true);
    expect(trees.visible).toBe(true);
    expect(trees.count).toBe(20);
    for(let i=0;i<20;i++){
      trees.getMatrixAt(i,m);
      expect(m.elements[12]).toBe(i*20-200);
    }
    grove.update(camera,false);
    expect(trees.count).toBe(0);
  });

  it('preserves individual tree visibility after the world-space plot test',()=>{
    const root=new THREE.Group(),camera=new THREE.PerspectiveCamera(42,1.55,.15,48000);
    root.position.set(155,0,-828);
    root.rotation.y=-.33;
    const trees=new THREE.InstancedMesh(new THREE.BoxGeometry(6,13,6),new THREE.MeshBasicMaterial(),1250);
    const m=new THREE.Matrix4(),world=new THREE.Matrix4();
    const before=[];
    for(let i=0;i<1250;i++){
      m.makeTranslation(i%50*571-12560,35*Math.sin(i),Math.floor(i/50)*819-17044);
      trees.setMatrixAt(i,m);
      before.push(m.clone());
    }
    root.add(trees);
    const grove=new Groves(root,trees.material),volume=new THREE.Frustum(),sphere=new THREE.Sphere();
    for(const zoom of [1,9,.79])for(const yaw of [0,.7,-.64,2.43]){
      camera.zoom=zoom;
      camera.rotation.y=yaw;
      camera.updateProjectionMatrix();
      grove.update(camera,false);
      volume.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      const expected=before.filter(transform=>volume.intersectsSphere(
        sphere.copy(trees.geometry.boundingSphere!).applyMatrix4(world.multiplyMatrices(trees.matrixWorld,transform))));
      const xz=(a:THREE.Matrix4)=>[a.elements[12],a.elements[14]].join(',');
      const visible=Array.from({length:trees.count},(_,i)=>{trees.getMatrixAt(i,m);return xz(m);});
      expect(visible.sort()).toEqual(expected.map(xz).sort());
    }
  });

  it('draws the grove behind the eye in a gate reflection and refreshes on a zoom',()=>{
    const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(47,1.6,.15,48000);
    const pass=new PlanarReflection(THREE.HalfFloatType);
    const air={light:new Radiance(),revision:1} as unknown as Atmosphere;
    const device={setRenderTarget:vi.fn(),render:vi.fn()} as unknown as THREE.WebGLRenderer;
    const trees=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial(),30);
    const m=new THREE.Matrix4();
    for(let i=0;i<30;i++)trees.setMatrixAt(i,m.makeTranslation(i<10?155:554,8,i<20?i%10:780));
    scene.add(trees);
    const grove=new Groves(scene,trees.material);
    const include=vi.fn((c:THREE.Camera,i:number)=>grove.includeReflection(c,i));
    camera.position.set(393,8,0);camera.lookAt(0,8,0);
    const capture=(t:number)=>{
      grove.update(camera,false);
      pass.render(device,scene,camera,air,'balanced',false,t,include);
    };
    grove.update(camera,false);
    expect(trees.count).toBe(10);
    capture(0);
    expect(trees.count).toBe(20);
    const uploaded=trees.instanceMatrix.version;
    capture(24);capture(282);
    expect(include).toHaveBeenCalledTimes(2);
    expect(trees.instanceMatrix.version).toBe(uploaded);
    camera.fov=39;camera.updateProjectionMatrix();
    capture(294);
    expect(include).toHaveBeenCalledTimes(3);
    expect(trees.count).toBe(20);
    camera.position.set(374,8,0);
    grove.update(camera,false);
    expect(trees.count).toBe(10);
    pass.dispose();
  });

  it('culls small herds and refits offscreen instances when the portrait library arrives',()=>{
    const root=new THREE.Group(),camera=new THREE.PerspectiveCamera(60,1,.1,800);
    const herd=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial(),4);
    herd.name='pasture_bay_grazing';
    const m=new THREE.Matrix4();
    herd.setMatrixAt(0,m.makeTranslation(0,0,360));    // mirror only
    herd.setMatrixAt(1,m.makeTranslation(0,0,-220));   // visible
    herd.setMatrixAt(2,m.makeTranslation(0,0,38));     // near caster
    herd.setMatrixAt(3,m.makeTranslation(118,0,-200)); // near the right edge
    root.add(herd);
    const grove=new Groves(root,herd.material);
    grove.update(camera,false);
    expect(herd.count).toBe(2);
    herd.geometry=new THREE.BoxGeometry(6,2,2);
    grove.refitPastures();
    grove.update(camera,false);
    expect(herd.count).toBe(3);
    const reflected=camera.clone();
    reflected.rotation.y=Math.PI;
    reflected.updateMatrixWorld();
    grove.includeReflection(reflected,0);
    expect(herd.count).toBe(4);
    camera.position.y=1;
    grove.update(camera,false);
    expect(herd.count).toBe(3);
    grove.update(camera,true);
    expect(herd.count).toBe(4);
    const z=Array.from({length:4},(_,i)=>{herd.getMatrixAt(i,m);return m.elements[14];});
    expect(z.sort((a,b)=>a-b)).toEqual([-220,-200,38,360]);
  });

  it('keeps a planted hedge in a single level of detail at each range',()=>{
    const root=new THREE.Group(),camera=new THREE.PerspectiveCamera(65,1,.1,900);
    const material=new THREE.MeshBasicMaterial();
    material.name='MT_canopy';
    const hedge=new THREE.InstancedMesh(new THREE.BoxGeometry(),material,24);
    hedge.name='thorn_2';
    const m=new THREE.Matrix4();
    for(let j=0;j<24;j++)hedge.setMatrixAt(j,m.makeTranslation(j%4,0,j<12?-12:-688));
    root.add(hedge);
    const grove=new Groves(root,material);
    grove.update(camera,false);
    const low=root.getObjectByName('thorn_2_horizon') as THREE.InstancedMesh;
    expect(hedge.count).toBe(12);
    expect(low.count).toBe(12);
    expect(low.geometry.index?.count).toBeLessThanOrEqual(24);
    expect(low.geometry.boundingSphere!.radius).toBeLessThan(2.4);
  });

  it('retains the subpixel stems under distant crowns without changing the scan material',()=>{
    const root=new THREE.Group(),camera=new THREE.PerspectiveCamera(50,1,.15,16000);
    const stem=new THREE.MeshBasicMaterial(),bark=new THREE.MeshBasicMaterial();
    bark.name='MT_bark';
    const trees=new THREE.InstancedMesh(new THREE.BoxGeometry(),bark,20);
    trees.name='grove_pine_1';
    const m=new THREE.Matrix4();
    for(let i=0;i<20;i++)trees.setMatrixAt(i,m.makeTranslation(0,0,-3300-i));
    root.add(trees);
    const grove=new Groves(root,stem);
    grove.update(camera,false);
    const distant=root.getObjectByName('grove_pine_1_horizon') as THREE.InstancedMesh;
    expect(distant.count).toBe(20);
    expect(distant.material).toBe(stem);
    distant.getMatrixAt(0,m);
    expect(m.elements[14]).toBe(-3300);
    expect(trees.visible).toBe(false);
    camera.position.z=-3190;
    grove.update(camera,false);
    expect(distant.visible).toBe(false);
    expect(trees.material).toBe(bark);
    expect(trees.count).toBe(20);
  });

  it('uses the resolved depth texture and draws only a half-resolution quad for AO',()=>{
    const ao=new StreetOcclusion(new THREE.PerspectiveCamera());
    const sun=new THREE.DirectionalLight();
    const input=new THREE.WebGLRenderTarget(1279,719);
    input.depthTexture=new THREE.DepthTexture(input.width,input.height);
    const renderer={setRenderTarget:vi.fn(),render:vi.fn()};
    ao.configure('low',true);
    expect(ao.enabled).toBe(false);
    ao.configure('balanced',true);
    ao.setSize(input.width,input.height);
    ao.render(renderer as unknown as THREE.WebGLRenderer,input,sun,false,0);
    expect(renderer.render).toHaveBeenCalledTimes(1);
    const quad=renderer.render.mock.calls[0][0];
    expect(quad.material.uniforms.sceneDepth.value).toBe(input.depthTexture);
    expect(quad.material.uniforms.taps.value).toBe(10);
    const target=renderer.setRenderTarget.mock.calls[0][0];
    expect([target.width,target.height]).toEqual([640,360]);
    expect(ao.texture).toBe(target.texture);
    expect(ao.uniforms.fogSteps.value).toBe(0);
    sun.shadow.map=new THREE.WebGLRenderTarget(64,64);
    ao.render(renderer as unknown as THREE.WebGLRenderer,input,sun,false,.125);
    expect(ao.uniforms.sunDepth.value).toBe(sun.shadow.map.texture);
    expect(ao.uniforms.fogSteps.value).toBe(9);
    ao.render(renderer as unknown as THREE.WebGLRenderer,input,sun,true,0);
    expect(ao.uniforms.fogSteps.value).toBe(0);
    expect(ao.uniforms.taps.value).toBe(6);
    const sunlit=new Radiance();
    sunlit.valleyDepth.value=new THREE.DepthTexture(5120,2816);
    sunlit.valleyTexel.value=1/2816;
    const render=(moving:boolean)=>ao.render(renderer as unknown as THREE.WebGLRenderer,input,sun,moving,.23,sunlit);
    render(true);
    expect(ao.uniforms.valleyDepth.value).toBe(sunlit.valleyDepth.value);
    expect(ao.uniforms.farSize.value).toBe(2816);
    expect(ao.uniforms.fogSteps.value).toBe(5);
    render(false);
    expect(ao.uniforms.fogSteps.value).toBe(14);
    ao.configure('high',true);
    render(false);
    expect(ao.uniforms.fogSteps.value).toBe(24);
    expect(quad.material.uniforms.taps.value).toBe(16);
    sunlit.valleyDepth.value.dispose();
    ao.dispose();input.dispose();sun.dispose();
  });

  it('switches actor geometry by distance and excludes off-camera residents',()=>{
    const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(60,1,.1,5000);
    const paths=[-20,-75,-900,25].map(z=>({id:String(z),points:[[0,0,z]] as [number,number,number][],closed:false}));
    const agents=paths.map(p=>({kind:'citizen',path:p.id,offset:0,speed:0,scale:1,tint:[1,1,1] as [number,number,number]}));
    const life=new LifeSystem(scene,{version:1,agents,paths},'balanced',camera);
    const near=scene.getObjectByName('Population_citizen') as THREE.InstancedMesh;
    const far=scene.getObjectByName('Population_citizen_distant') as THREE.InstancedMesh;
    expect([near.count,far.count]).toEqual([1,1]);
    expect(near.geometry.index!.count).toBeGreaterThan(far.geometry.index!.count);
    life.setQuality('high');
    expect([near.count,far.count]).toEqual([2,1]);
    camera.rotation.y=Math.PI;
    life.update(.05);
    expect([near.count,far.count]).toEqual([1,0]);
    life.dispose();
  });
});


describe('photographic pipeline',()=>{
  it('waits for sustained pressure, recovers slowly and keeps still photos at native scale',()=>{
    const budget=new MotionBudget();
    let stamp=101;
    budget.update(stamp,true);
    const advance=(frames:number,dt:number)=>{for(let i=0;i<frames;i++)budget.update(stamp+=dt,true);};
    advance(1,111);advance(23,16.67);
    expect(budget.scale('balanced')).toBe(.76);
    advance(24,25);
    expect(budget.level).toBe(1);
    advance(48,33.33);
    expect(budget.level).toBe(2);
    expect(budget.scale('high')).toBeGreaterThan(.6);
    advance(119,16.67);
    expect(budget.level).toBe(2);
    advance(1,16.67);
    expect(budget.level).toBe(1);
    budget.update(stamp+=210,false);
    expect(budget.level).toBe(1);
    budget.update(stamp+=3250,false);
    expect(budget.level).toBe(0);
    expect(budget.scale('high')).toBe(.88);
  });
  it('preserves the city projection during a district dissolve and refreshes before settling',()=>{
    const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(38,2,.2,32000);
    camera.position.set(127,222,21);camera.lookAt(0,114,0);
    const air=new Atmosphere(scene,()=>new THREE.Texture());
    const device={extensions:{has:()=>true},capabilities:{maxTextureSize:8192},setRenderTarget:vi.fn(),render:vi.fn()};
    const renderer=new CityRenderer(device as unknown as THREE.WebGLRenderer,scene,camera,air,true);
    renderer.resize(1000,500);
    renderer.render(1);
    const first=air.revision;
    air.sun.shadow.needsUpdate=false;
    for(let i=0;i<10;i++){
      camera.position.z-=.45;
      air.districtChanged();
      renderer.render(17+16*i);
      expect(air.revision).toBe(first);
      expect(air.sun.shadow.needsUpdate).toBe(false);
    }
    renderer.render(340);
    expect(air.revision).toBe(first+1);
    expect(renderer.samples).toBe(1);
    expect(air.sun.shadow.needsUpdate).toBe(true);
    renderer.render(357);
    expect(air.revision).toBe(first+1);
    expect(renderer.samples).toBe(2);
    air.districtChanged();air.setPreset('morning');
    renderer.render(374);expect(air.revision).toBe(first+2);
    renderer.dispose();air.dispose();
  });


  it('restores the projection and discards history on motion, light and resize',()=>{
    const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(38,2,.2,32000);
    camera.position.set(817,222,732);camera.lookAt(0,114,0);
    const air=new Atmosphere(scene,()=>new THREE.Texture());
    const frames:number[]=[];
    const renders:string[]=[];
    const device={extensions:{has:()=>true},capabilities:{maxTextureSize:8192},setRenderTarget:vi.fn(),
      render:(s:THREE.Object3D,c:THREE.Camera)=>{
        if(c===camera)frames.push(c.projectionMatrix.elements[8]);
        if(s instanceof THREE.Mesh)renders.push(s.material.name);
      }};
    const renderer=new CityRenderer(device as unknown as THREE.WebGLRenderer,scene,camera,air,true);
    const stable=camera.projectionMatrix.clone();
    renderer.setQuality('balanced');
    renderer.resize(1000,500);
    renderer.render(1);
    expect(renderer.renderSize).toEqual([760,380]);
    expect(renderer.moving).toBe(true);
    renderer.render(152);renderer.render(169);
    expect(renderer.renderSize).toEqual([1000,500]);
    expect(renderer.samples).toBe(2);
    expect(camera.projectionMatrix.equals(stable)).toBe(true);
    expect(frames[2]).toBeCloseTo(jitter[1][0]*2/1000);
    expect(renders.filter(v=>v==='Visible solar disc')).toHaveLength(3);
    expect(renders.filter(v=>v==='Anamorphic bloom pyramid')).toHaveLength(12);
    air.setPreset('evening');
    expect(renderer.sampleCount).toBe(0);
    renderer.render(184);
    expect(renderer.samples).toBe(1);
    renderer.resize(1440,900);
    expect(renderer.samples).toBe(0);
    camera.position.z+=.5;
    renderer.adaptive=false;
    renderer.optics=false;
    renderer.render(201);
    expect(renderer.moving).toBe(true);expect(renderer.renderSize).toEqual([1440,900]);
    expect(renderer.samples).toBe(0);
    expect(renders.filter(v=>v==='Visible solar disc')).toHaveLength(4);
    expect(renders.at(-1)).toBe('Film print');
    renderer.dispose();air.dispose();
  });

  it('projects a clipped reflection across the river and releases it inland',()=>{
    const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(48,1.6,.2,22000);
    camera.position.set(17250,5,-13800);camera.lookAt(17410,10,-13750);
    const air=new Atmosphere(scene,()=>new THREE.Texture());
    const mirrors:THREE.PerspectiveCamera[]=[];
    const device={extensions:{has:()=>true},capabilities:{maxTextureSize:8192},setRenderTarget:vi.fn(),
      render:(_:THREE.Object3D,c:THREE.Camera)=>{
        if(c.layers.isEnabled(2)&&c instanceof THREE.PerspectiveCamera)mirrors.push(c.clone());
      }};
    const renderer=new CityRenderer(device as unknown as THREE.WebGLRenderer,scene,camera,air,true);
    renderer.setQuality('balanced');renderer.resize(800,500);
    renderer.render(12);
    expect(mirrors).toHaveLength(1);
    const reflected=mirrors[0];
    expect(reflected.position.y).toBeCloseTo(-14.4);
    expect(air.light.reflectedView.value).toBe(false);
    expect(air.light.mirrorLevel.value).toBe(-4.7);
    const fromWater=new THREE.Vector3(17360,4,-13762).project(reflected);
    const belowWater=new THREE.Vector3(17360,-7,-13762).project(reflected);
    expect(fromWater.z).toBeGreaterThan(-1);
    expect(belowWater.z).toBeLessThan(-1);
    camera.position.set(800,101,-600);renderer.render(48);
    expect(air.light.mirrorLevel.value).toBeLessThan(-1000);
    expect(mirrors).toHaveLength(1);
    camera.position.set(530,.53,-1192.44);camera.lookAt(518,1,-1193);
    renderer.render(96);
    expect(mirrors).toHaveLength(2);
    expect(air.light.mirrorLevel.value).toBeCloseTo(-.96);
    expect(mirrors[1].position.y).toBeCloseTo(-2.45);
    renderer.dispose();air.dispose();
  });

  it('matches the exported water levels and does not reflect below the surface',()=>{
    expect(streams.map(p=>p.end)).toEqual([10528,6036,4104]);
    for(const p of streams){
      for(const x of [p.start,p.foot,213,802,p.end-1000]){
        const y=streamLevel(p,x),z=course(p,x);
        expect(streamPlane({x,y:y+.8,z})).toBeCloseTo(y,1);
        expect(streamPlane({x,y:y-.2,z})).toBeNull();
        expect(streamPlane({x,y:y+1,z:z+132})).toBeNull();
      }
      expect(streamPlane({x:p.end,y:1,z:course(p,p.end)})).toBeNull();
    }
  });

  it('excludes planted roots under the water and in rotated farmyards',()=>{
    const ground=new GroundIndex([{position:[10,2,11],yaw:Math.PI/2,variant:1}]);
    expect(ground.occupied(23.8,11,1,.1)).toBe(false);
    expect(ground.occupied(10,24.8,1,.1)).toBe(true);
    expect(ground.occupied(23.8,11,1,2)).toBe(true);
    expect(ground.occupied(-392,0,150.29,.55)).toBe(true);
    expect(ground.occupied(-344,-13,150.29,.55)).toBe(true);
    expect(ground.occupied(-344,-24,132,.55)).toBe(false);
    const m=new THREE.MeshBasicMaterial({name:'MT_rill'});
    const g=new THREE.PlaneGeometry(10,10).rotateX(-Math.PI/2);
    const stream=new THREE.Mesh(g,m);
    stream.position.set(115,-1,-34);
    ground.add(stream);
    expect(ground.occupied(115,-31,-1.2,0)).toBe(true);
    expect(ground.occupied(115,-31,-.9,0)).toBe(false);
    expect(ground.occupied(116,-25,-1.2,0)).toBe(false);
    m.dispose();g.dispose();
  });

  it('samples sloped ground and selects the upper bank instead of buried terrain',()=>{
    const ground=new GroundIndex(),mat=new THREE.MeshBasicMaterial();mat.name='MT_terrain';
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute([0,1,0,0,3,8,8,5,0],3));
    const terrain=new THREE.Mesh(g,mat);terrain.position.set(-28,0,17);ground.add(terrain);
    expect(ground.elevation(-26,19)).toBeCloseTo(2.5);
    expect(ground.elevation(-21,23)).toBe(-Infinity);
    terrain.position.y+=7;ground.add(terrain);
    const n=new THREE.Vector3();
    expect(ground.elevation(-26,19,n)).toBeCloseTo(9.5);
    expect(n.distanceTo(new THREE.Vector3(-.5,1,-.25).normalize())).toBeLessThan(1e-6);
    // Insert a later, flatter layer underneath. It must not overwrite
    // the normal of the visible bank, even on reversed windings.
    terrain.position.y=0;
    terrain.scale.y=.1;
    g.setIndex([2,1,0]);
    ground.add(terrain);
    expect(ground.elevation(-26,19,n)).toBeCloseTo(9.5);
    expect(n.distanceTo(new THREE.Vector3(-.5,1,-.25).normalize())).toBeLessThan(1e-6);
    expect(trackOffset(856,314.66)).toBeCloseTo(0,2);
  });
});
