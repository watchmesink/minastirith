import { readFile } from 'node:fs/promises';
import { InstancedMesh, Matrix4, Mesh, Ray, Vector3, Sphere } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { it,expect } from 'vitest';
import { riverCentre } from '../../src/geography';

type Triangle=[Vector3,Vector3,Vector3];

/** Inspect render surfaces, independently of the simplified collision index.
 * A merlon or a coping omitted from that index can hide the entire river. */
async function surfaces(file:string,region:'view'|'walk'|'bend'='view',material?:string){
  const data=await readFile('public/assets/'+file+'.glb');
  const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
  scene.updateMatrixWorld(true);
  const result:Triangle[]=[];
  const matrix=new Matrix4(),a=new Vector3(),b=new Vector3(),c=new Vector3();
  scene.traverse(m=>{
    if(!(m instanceof Mesh))return;
    if(material&&m.material.name!==material)return;
    const g=m.geometry,p=g.getAttribute('position'),idx=g.index!;
    matrix.copy(m.matrixWorld);
    const read=(i:number,v:Vector3)=>v.fromBufferAttribute(p,idx.getX(i)).applyMatrix4(matrix);
    for(let i=0;i<idx.count;i+=3){
      read(i,a);read(i+1,b);read(i+2,c);
      if(region==='view'){
        if(Math.min(a.y,b.y,c.y)>225||Math.max(a.y,b.y,c.y)<221||
           Math.min(a.z,b.z,c.z)>-70||Math.max(a.z,b.z,c.z)<-92||
           Math.min(a.x,b.x,c.x)>10||Math.max(a.x,b.x,c.x)<-23)continue;
      }else if(region==='bend'){
        // A loose angular bound keeps the test off the opposite bank
        // and off the millions of triangles well south of the bend.
        if(Math.max(a.y,b.y,c.y)<-4.75||Math.min(a.y,b.y,c.y)>225||
           Math.max(a.x,b.x,c.x)< -25||Math.min(a.x,b.x,c.x)>17800||
           Math.min(a.z,b.z,c.z)>-70||Math.max(a.z,b.z,c.z)<-21020||
           Math.min(a.x,b.x,c.x)>180-.91*Math.min(a.z,b.z,c.z)||
           Math.max(a.x,b.x,c.x)<-180-.78*Math.max(a.z,b.z,c.z))continue;
      }else if(Math.min(a.y,b.y,c.y)>222.41||Math.max(a.y,b.y,c.y)<221.24||
        Math.max(a.x*a.x+a.z*a.z,b.x*b.x+b.z*b.z,c.x*c.x+c.z*c.z)<79*79)continue;
      result.push([a.clone(),b.clone(),c.clone()]);
    }
    g.dispose();
  });
  return result;
}

it('sees the upper Anduin over the rendered seventh wall through each north window',async()=>{
  const manifest=JSON.parse(await readFile('public/scene-manifest.json','utf8'));
  const {northChamberFloor:floor,northWindows}=manifest.citadel.royalPrecinct;
  const wall=await surfaces('structure'),house=await surfaces('landmarks');
  const spires=await surfaces('defences','bend');
  for(const group of [wall,house])expect(group.length).toBeGreaterThan(100);
  const shore=await surfaces('landscape-low','bend','MT_terrain');
  const water=await surfaces('landscape-low','bend','MT_water');
  expect(shore.length).toBeGreaterThan(1000);
  expect(water.length).toBeGreaterThan(30);
  const eye=new Vector3(),hit=new Vector3(),ray=new Ray();
  const blocked=(tris:Triangle[])=>tris.some(([a,b,c])=>ray.intersectTriangle(a,b,c,false,hit));
  for(const [x,z] of northWindows)for(const along of [-21000,-20900,-20800]){
    for(const across of [-120,0,140]){
      const river=new Vector3(riverCentre(along)+across,-4.69,along);
      eye.set(x-1.068,floor+.94,z+1.911);
      const look=()=>ray.set(eye,river.clone().sub(eye).normalize());
      look();
      expect(blocked(house),'below the sill').toBeTruthy();
      eye.y+=.547;look();
      expect(blocked(house),'above the sill').toBeFalsy();
      expect(blocked(wall),'parapet at '+x).toBeFalsy();
      expect(blocked(spires),'watch towers and spires at '+x).toBeFalsy();
      const range=eye.distanceTo(river);
      const before=(limit:number)=>([a,b,c]:Triangle)=>
        ray.intersectTriangle(a,b,c,false,hit)&&hit.distanceTo(eye)<limit;
      expect(water.some(before(range+4)),'rendered river').toBeTruthy();
      expect(shore.some(before(range+4)),`bank at ${along} +${across} from ${x}`).toBeFalsy();
      eye.y-=1.6;look();
      expect(blocked(wall),'continuous wall below the sightline').toBeTruthy();
    }
  }
},30000);

it('clears the delivered canopy of the outlying fields on all northern sightlines',async()=>{
  const load=async(file:string)=>{
    const bytes=await readFile('public/assets/'+file+'.glb');
    const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
      .parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
    scene.updateMatrixWorld(true);
    return scene;
  };
  const manifest=JSON.parse(await readFile('public/scene-manifest.json','utf8'));
  const {northChamberFloor:floor,northWindows}=manifest.citadel.royalPrecinct;
  const limits:{ray:Ray,range:number}[]=[];
  for(const [x,z] of northWindows)for(const along of [-21000,-20900,-20800])for(const dx of [-120,0,140]){
    const river=new Vector3(riverCentre(along)+dx,-4.69,along);
    const eye=new Vector3(x-1.068,floor+1.487,z+1.911);
    limits.push({range:eye.distanceTo(river),ray:new Ray(eye,river.sub(eye).normalize())});
  }
  const plots=await load('farms-and-orchards'),library=await load('woodland');
  const matrix=new Matrix4(),bounds=new Sphere(),hit=new Vector3();
  let count=0;
  plots.traverse(m=>{
    if(!(m instanceof InstancedMesh)||m.material.name!=='MT_bark')return;
    const key=/^grove_(broad|pine|cypress)_(\d)/.exec(m.name);
    if(!key)return;
    const name=key[1]==='broad'?'broad':key[1]+'_'+key[2];
    const crown=library.getObjectByName(name+'_far') as Mesh;
    crown.geometry.computeBoundingSphere();
    for(let i=0;i<m.count;i++){
      m.getMatrixAt(i,matrix);
      matrix.premultiply(m.matrixWorld);
      if(matrix.elements[14]> -5200||matrix.elements[12]<0)continue;
      bounds.copy(crown.geometry.boundingSphere!).applyMatrix4(matrix);
      count++;
      for(const {ray,range} of limits){
        if(ray.intersectSphere(bounds,hit)&&ray.origin.distanceTo(hit)<range)
          throw Error('Obstruction over the northern fields at '+bounds.center.toArray());
      }
    }
  });
  expect(limits).toHaveLength(27);
  expect(count).toBeGreaterThan(7000);
},30000);

it('puts both oak doors of every wall tower within a step of the rendered curtain walk',async()=>{
  const m=JSON.parse(await readFile('public/scene-manifest.json','utf8'));
  const wall=await surfaces('structure','walk','MT_trim');
  const oak=await surfaces('landmarks','walk','MT_wood');
  expect(m.citadel.towers).toHaveLength(7);
  const ray=new Ray(),hit=new Vector3();
  function cast(tris:Triangle[],origin:Vector3,dir:Vector3){
    ray.set(origin,dir);
    let distance=Infinity;
    for(const [a,b,c] of tris)if(ray.intersectTriangle(a,b,c,false,hit))
      distance=Math.min(distance,origin.distanceTo(hit));
    return distance;
  }
  for(const {angle,position:[x,,z]} of m.citadel.towers)for(const side of [-1,1]){
    const t=angle+side*1.12,dx=Math.cos(t),dz=Math.sin(t);
    const origin=new Vector3(x+dx*6.566,221.883,z+dz*6.566);
    const d=cast(wall,origin,new Vector3(0,-1,0));
    expect(d).toBeGreaterThan(.53);
    expect(d).toBeLessThan(.60);
    for(const lateral of [-.294,.294])for(const height of [.173,.703]){
      const p=new Vector3(origin.x+dz*lateral,origin.y-d+height,origin.z-dx*lateral);
      const back=cast(oak,p,new Vector3(-dx,0,-dz));
      expect(back).toBeGreaterThan(1.52);
      expect(back).toBeLessThan(1.88);
    }
  }
},30000);
