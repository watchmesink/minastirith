import { expect,it } from 'vitest';
import { Box3, BoxGeometry, Group, Mesh, MeshBasicMaterial, PerspectiveCamera, Vector3 } from 'three';
import { Hill, StreetVisibility } from '../../src/renderer/hill';
import type { SceneManifest, Vec3 } from '../../src/types';
import manifest from '../../public/scene-manifest.json';

const tiers=manifest.levels as SceneManifest['levels'];
const box=(point:Vec3,r=.6)=>new Box3().setFromCenterAndSize(new Vector3(...point),new Vector3(r*2,r*2,r*2));

it('only hides complete blocks, with no assumption that a gateway is closed',()=>{
  const hill=new Hill(tiers);
  hill.update(new Vector3(344,11,0));
  expect(hill.hidden(box([266,9,0]))).toBe(false);
  expect(hill.hidden(box([-280,12,0]))).toBe(true);
  expect(hill.hidden(box([198,191,0]))).toBe(false);
  expect(hill.hidden(box([210,22,0],21))).toBe(false);
  expect(hill.hidden(box([185,44,0]))).toBe(true);
  hill.update(new Vector3(210,5,0));
  expect(hill.hidden(box([-245,8,2]))).toBe(false);
  hill.update(new Vector3(0,442,0));
  expect(hill.hidden(box([70,117,0]))).toBe(true);
  expect(hill.hidden(box([-76,61,0]))).toBe(false);
  expect(hill.hidden(box([7,179,0]))).toBe(false);
});

it('bounds each side of the rear cut and the swept volume of every corner',()=>{
  const hill=new Hill(tiers);
  let seed=60719;
  const random=(range:number)=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296-.5)*range;
  let rejected=0;
  const p=new Vector3(),q=new Vector3();
  for(let i=0;i<3200;i++){
    const eye=new Vector3(random(950),179+random(346),random(950));
    hill.update(eye);
    const cell=box([random(810),105+random(188),random(810)],1+Math.abs(random(61)));
    if(!hill.hidden(cell))continue;
    rejected++;
    for(let j=0;j<13;j++){
      // Eight corners, followed by interior points not used by the culler.
      const unit=(bit:number)=>j<8?Number(!!(j&bit)):.5+random(1);
      q.set(unit(1),unit(2),unit(4)).multiply(p.subVectors(cell.max,cell.min)).add(cell.min);
      let inside=false;
      for(let k=1;k<=256&&!inside;k++){
        p.lerpVectors(eye,q,k/256);
        if(p.y<=0||p.y>=tiers[5].height-.08||Math.abs(Math.atan2(p.z,p.x))>2.28)continue;
        const level=tiers.find(l=>l.height-.08>=p.y)!;
        inside=p.x*p.x+p.z*p.z<(level.radius-1.6)**2;
      }
      expect(inside,[...eye,...q].join(',')).toBe(true);
    }
  }
  expect(rejected).toBeGreaterThan(300);
});

it('restores hidden layers exactly and never hides the children of a rejected mesh',()=>{
  const camera=new PerspectiveCamera(65,1.5,.1,5000);
  camera.position.set(346,9,0);camera.lookAt(0,9,0);camera.updateMatrixWorld();
  const geometry=new BoxGeometry(4,4,4),material=new MeshBasicMaterial({name:'MT_stone'});
  geometry.computeBoundingBox();
  const visible=new Mesh(geometry,material),behind=new Mesh(geometry,material);
  const initial=new Group();
  initial.add(behind);behind.position.set(-310,10,0);behind.layers.enable(2);
  behind.add(visible);visible.position.set(602,0,0);
  const side=new Mesh(geometry,material);side.position.set(352,9,47);initial.add(side);
  const off=new Mesh(geometry,material);off.layers.set(4);initial.add(off);
  const clipping=new StreetVisibility();
  clipping.index([initial],tiers);
  clipping.begin(camera);
  expect([behind,visible,side,off].map(m=>m.layers.mask)).toEqual([4,1,0,16]);
  clipping.end();
  expect([behind,visible,side,off].map(m=>m.layers.mask)).toEqual([5,1,1,16]);
  geometry.dispose();material.dispose();
});
