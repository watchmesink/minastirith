import { readdirSync } from 'node:fs';
import { NodeIO, type Mesh, type Node } from '@gltf-transform/core';
import { ALL_EXTENSIONS, type InstancedMesh } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { Box3, Matrix4, Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

// Compare the actual frames after Meshopt quantization and GPU instancing
// against all the independent doorway nodes in the source files. A dropped
// transform can leave a convincing empty reveal at the right address.
function bounds(mesh:Mesh,material:string):Box3{
  const part=mesh.listPrimitives().find(p=>p.getMaterial()?.getName()===material);
  if(!part)throw Error('Missing '+material+' on '+mesh.getName());
  const p=part.getAttribute('POSITION')!;
  return new Box3(new Vector3().fromArray(p.getMinNormalized([])),new Vector3().fromArray(p.getMaxNormalized([])));
}

function* frames(n:Node,material='MT_wood'){
  const parent=new Matrix4().fromArray(n.getWorldMatrix());
  const batch=n.getExtension<InstancedMesh>('EXT_mesh_gpu_instancing');
  const {min,max}=bounds(n.getMesh()!,material);
  const T=batch?.getAttribute('TRANSLATION'), R=batch?.getAttribute('ROTATION'), S=batch?.getAttribute('SCALE');
  for(let j=0;j<(T?.getCount()??1);j++){
    const matrix=batch?parent.clone().multiply(new Matrix4().compose(
      new Vector3().fromArray(T?.getElement(j,[])??[0,0,0]),
      new Quaternion().fromArray(R?.getElement(j,[])??[0,0,0,1]),
      new Vector3().fromArray(S?.getElement(j,[])??[1,1,1]))):parent;
    yield [min.clone(),new Vector3(max.x,min.y,min.z),max.clone()].map(p=>p.applyMatrix4(matrix));
  }
}

function marketMaterial(n:Node){
  const primitives=n.getMesh()!.listPrimitives();
  if(primitives.length===1){
    const material=primitives[0].getMaterial()?.getName();
    if(material==='MT_glaze'||material==='MT_produce')return material;
  }
  return null;
}

describe('street doors and market goods',()=>{
  it('preserves double doors, upstairs entries, market trays and jars after streaming compression',async()=>{
    await MeshoptDecoder.ready;
    const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
    const root='assets/source/exports/';
    const files=readdirSync(root).filter(k=>k.endsWith('-high.glb'));
    let front=0,upper=0,batched=0,trays=0,jars=0;
    for(const name of files){
      const source=await io.read(root+name);
      const original=source.getRoot().listNodes().filter(m=>m.getName().startsWith('Oak door '));
      const apertures=original.flatMap(n=>[...frames(n)]);
      const market=source.getRoot().listNodes().filter(n=>n.getName().startsWith('Market · '));
      const placements=market.filter(n=>marketMaterial(n)==='MT_produce').flatMap(n=>[...frames(n,'MT_produce')]);
      const vessels=market.filter(n=>marketMaterial(n)==='MT_glaze').flatMap(n=>[...frames(n,'MT_glaze')]);
      expect(placements.length+vessels.length,name).toBe(market.length);
      for(const [a,b] of apertures){
        if(a.distanceTo(b)>1.14)front++;
        else upper++;
      }
      const packed=await io.read('public/assets/'+name);
      for(const n of packed.getRoot().listNodes()){
        const batch=n.getExtension('EXT_mesh_gpu_instancing');
        // Instancing drops names. Compare each material with its own source transforms.
        if(!batch&&!/^(Oak door |Market · )/.test(n.getName()))continue;
        const material=marketMaterial(n);
        const remaining=material==='MT_produce'?placements:material==='MT_glaze'?vessels:apertures;
        for(const frame of frames(n,material??'MT_wood')){
          if(material==='MT_produce')trays++;
          else if(material==='MT_glaze')jars++;
          else if(batch)batched++;
          const k=remaining.findIndex(points=>frame.every((p,i)=>p.distanceTo(points[i])<.001));
          if(k<0)throw Error('Displaced '+(material??'door')+' in '+name+' near '+frame[0].toArray());
          remaining.splice(k,1);
        }
      }
      expect(apertures,name).toHaveLength(0);
      expect(placements,name).toHaveLength(0);
      expect(vessels,name).toHaveLength(0);
    }
    expect(trays).toBe(18);
    expect(jars).toBe(2);
    expect(front).toBe(792);
    expect(upper).toBe(143+46);
    expect(batched).toBeGreaterThan(.85*(front+upper));
  },30000);
});
