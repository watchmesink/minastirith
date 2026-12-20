import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { NodeIO } from '@gltf-transform/core';
import { Matrix4, Ray, Vector3 } from 'three';
import { octahedralRays } from '../../scripts/lamp-depth.mjs';

const fixture:number[][]=JSON.parse(readFileSync('assets/source/lanterns.json','utf8'));
const records=128*128*48,links=records+2048*3,shadows=links+131072,res=90;
const read=(name:string)=>sharp('public/textures/'+name+'.webp').raw().toBuffer({resolveWithObject:true});

describe('Baked light sent to the shader',()=>{
  it.each([['hall-light',1728,3160],['city-light',2560,2560]] as const)(
    'keeps three different sun directions in %s',async(name,width,height)=>{
      const {data,info}=await read(name);
      expect([info.width,info.height,info.channels]).toEqual([width,height,3]);
      const sums=[0,0,0];
      for(let i=0;i<data.length;i+=3){
        for(let c=0;c<3;c++)sums[c]+=data[i+c];
      }
      expect(new Set(sums).size).toBe(3);
      expect(Math.min(...sums)).toBeGreaterThan(width*height);
    });
  it('links every source to the cell containing it and preserves its position and ignition time',async()=>{
    const {data,info}=await read('lamplight');
    expect(fixture.length).toBeGreaterThan(600);
    expect(info.channels).toBe(3);
    expect(info.width).toBe(1024);
    expect(info.height).toBe(Math.ceil((shadows+fixture.length*res*res/3)/1024));
    const hit=new Set<number>();
    for(let cell=0;cell<records;cell++){
      const key=cell*3;
      const count=data[key+2]%16;
      if(!count)continue;
      const head=links+data.readUInt16LE(key)+65536*(data[key+2]>>4);
      if(count>12||head+count>shadows)throw Error('Invalid lamp list at cell '+cell);
      for(let i=head*3;i<(head+count)*3;i+=3){
        const id=data.readUInt16LE(i);
        const [x,y,z,r]=fixture[id];
        if(data[i+2]!==Number(r>0)*255)throw Error('Ignition mismatch for lamp '+id);
        const home=Math.floor((x+420)/6)+128*(Math.floor((z+336)/5.25)+128*Math.floor((y+6)/5.25));
        if(home===cell)hit.add(id);
      }
    }
    expect(hit.size).toBe(fixture.length);
    for(const [id,[x,y,z,r]] of fixture.entries()){
      const k=3*(records+3*id);
      for(const [j,p] of [x+420,y+6,z+336].entries()){
        const scale=j===0?84:96;
        const decoded=(data[k+j]+256*data[k+3+j])/scale;
        if(Math.abs(p-decoded)>.5001/scale)throw Error('Lamp position mismatch for '+id);
      }
      expect(data[k+6]).toBe(Math.round(Math.abs(r)*255));
      expect(data[k+8]).toBe(Math.round(Math.min(10.25,4.03+24*Math.abs(r))*20));
    }
  });
  it('casts through the real shop openings onto counters, shelves and vaulted ceilings',async()=>{
    const {data}=await read('lamplight');
    const rays=octahedralRays(res);
    const io=new NodeIO();
    // Independent reference. Trace directly against every close triangle
    // of two rendered districts without loading the light baker's BVH.
    for(const [file,level] of [['level-1-south-4',0],['level-5-north',4]] as const){
      const doc=await io.read('assets/source/exports/'+file+'-high.glb');
      const id=fixture.findIndex(([x,y,z])=>Math.abs(y-35.56*level-2.453)<.005 &&
        (level===0?z>0&&x< -108:z<0&&x>65));
      expect(id).toBeGreaterThanOrEqual(0);
      const [x,y,z,r]=fixture[id],origin=new Vector3(x,y,z);
      const close:Vector3[][]=[];
      for(const node of doc.getRoot().listNodes()){
        const matrix=new Matrix4().fromArray(node.getWorldMatrix());
        for(const primitive of node.getMesh()?.listPrimitives()??[]){
          const ids=primitive.getIndices()!.getArray()!,v=primitive.getAttribute('POSITION')!.getArray()!;
          const corners=[new Vector3(),new Vector3(),new Vector3()];
          for(let j=0;j<ids.length;j+=3){
            for(let k=0;k<3;k++)corners[k].fromArray(v,3*ids[j+k]).applyMatrix4(matrix);
            if(corners.some(p=>p.distanceToSquared(origin)<25))close.push(corners.map(p=>p.clone()));
          }
        }
      }
      const hit=new Vector3();
      let interior=0,overhead=0,counter=0;
      for(let j=0;j<rays.length;j+=47){
        const ray=new Ray(origin,new Vector3().fromArray(rays[j]));
        let d=3;
        for(const [a,b,c] of close)if(ray.intersectTriangle(a,b,c,false,hit)){
          const distance=hit.distanceTo(origin);
          if(distance>Math.abs(r)*1.6+.063)d=Math.min(d,distance);
        }
        if(d>=2.29)continue;
        const encoded=data[3*shadows+id*res*res+j];
        if(Math.abs(encoded-d*20)>.501)throw Error('Wrong shadow depth at '+id+' / '+j);
        if(ray.direction.y>.36)overhead++;
        if(ray.direction.y< -.63)counter++;
        interior++;
      }
      expect(interior).toBeGreaterThan(60);
      expect(overhead).toBeGreaterThan(20);
      expect(counter).toBeGreaterThan(2);
    }
  });
});
