import { it, expect } from 'vitest';
import { BufferGeometry, Float32BufferAttribute, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { GroundIndex } from '../../src/ground';
import { axleHalf, CartTrack, rutHeight, trackOffset } from '../../src/track';
import { nearShoulder, Talus } from '../../src/talus';

function plane(x:number,y:number,z:number){
  const p=[-260,-260, -260,260, 260,260, 260,-260];
  const geometry=new BufferGeometry(),vertices=[];
  for(let k=0;k<p.length;k+=2)vertices.push(x+p[k],y+p[k]*.0625+p[k+1]*.03125,z+p[k+1]);
  geometry.setAttribute('position',new Float32BufferAttribute(vertices,3));
  geometry.setIndex([0,1,2,0,2,3]);
  const material=new MeshBasicMaterial({name:'MT_terrain'});
  const ground=new GroundIndex();
  ground.add(new Mesh(geometry,material));
  geometry.dispose();material.dispose();
  return ground;
}

it('keeps the centres of the wain wheels in the furrows through each bend',()=>{
  let margin=1;
  for(let x=430;x<1320;x+=.1875){
    const crown=rutHeight(x,0);
    for(const sign of [-1,1]){
      const trough=rutHeight(x,sign*axleHalf);
      margin=Math.min(margin,crown-trough,rutHeight(x,sign*(axleHalf+.33))-trough);
    }
  }
  expect(margin).toBeGreaterThan(.016);
  expect(rutHeight(440,-2.6)).toBe(0);
  expect(rutHeight(1500,0)).toBe(0);
});

it('seats gravel on the angled triangles and repeats the same scatter after an eviction',()=>{
  const ground=plane(856,12,315),material=new MeshBasicMaterial({name:'MT_terrain'});
  const track=new CartTrack(ground,material);
  const eye=new Vector3(856,14,315);
  function collect(){
    const stones:number[][]=[];
    track.gravel(eye.x,eye.z,(...values)=>stones.push(values));
    return stones;
  }
  track.update(eye,'high');
  const stones=collect();
  expect(stones.length).toBeGreaterThan(1250);
  const road=new GroundIndex();
  road.add(track.group);
  let error=0,edge=0;
  for(const [x,y,z] of stones){
    error=Math.max(error,Math.abs(y-road.elevation(x,z)));
    edge=Math.max(edge,Math.abs(trackOffset(x,z)));
  }
  expect(edge).toBeLessThan(2.12);
  expect(error).toBeLessThan(.0001);
  track.update(new Vector3(470,12,88),'balanced');
  track.update(eye,'high');
  expect(collect()).toEqual(stones);
  track.update(eye,'low');
  expect(collect()).toEqual([]);
  track.dispose();material.dispose();
});

it('continues the scree onto the lower shoulder but leaves the burial courts clear',()=>{
  const ground=plane(-341,77,64),material=new MeshBasicMaterial();
  const talus=new Talus(ground,material),eye=new Vector3(-341,110,64);
  expect(nearShoulder(eye)).toBe(true);
  talus.update(eye,'high');
  const {count,instanceMatrix}=talus.mesh;
  expect(count).toBeGreaterThan(900);
  for(let i=0;i<count;i++){
    const [x,y,z]=instanceMatrix.array.slice(i*16+12,i*16+15);
    if(Math.abs(y-ground.elevation(x,z))>.000017||x> -266||Math.abs(z)>176)
      throw Error('Unsupported fragment on the shoulder');
  }
  const street=new Talus(plane(-350,165,0),material);
  street.update(eye.set(-350,161,0),'high');
  expect(street.mesh.count).toBe(0);
  talus.dispose();street.dispose();material.dispose();
});

it('attaches fell fragments to the measured surface, keeping their transforms across tile boundaries',()=>{
  const ground=plane(-715,415,-217),material=new MeshBasicMaterial();
  const talus=new Talus(ground,material),eye=new Vector3(-715,465,-217);
  function poses(){
    const poses=new Map<string,string>(),data=talus.mesh.instanceMatrix.array;
    let error=0;
    for(let k=0;k<talus.mesh.count;k++){
      const m=k*16,x=data[m+12],y=data[m+13],z=data[m+14];
      error=Math.max(error,Math.abs(ground.elevation(x,z)-y));
      if((x+715)**2+(z+217)**2<80*80)poses.set(x+','+z,data.slice(m,m+16).join(','));
    }
    expect(error).toBeLessThan(.00004);
    return poses;
  }
  talus.update(eye,'high');
  const initial=poses();
  expect(initial.size).toBeGreaterThan(1800);
  talus.update(eye.clone().add(new Vector3(26,5,8)),'balanced');
  expect(poses()).toEqual(initial);
  talus.update(eye.clone().add(new Vector3(-400,1,0)),'high');
  talus.update(eye,'balanced');
  expect(poses()).toEqual(initial);
  talus.update(eye,'low');
  expect(talus.mesh.visible).toBe(false);
  talus.dispose();material.dispose();
});
