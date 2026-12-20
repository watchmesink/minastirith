import { expect,test } from '@playwright/test';
import { readFile,writeFile } from 'node:fs/promises';
import { Box3, Ray, Triangle, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { figure,Part } from '../../src/figures';
import { Portraits } from '../../src/portraits';
import { likenesses, type Study } from '../../src/speech';
import { hatBlock } from '../../src/headwear';
import { stature } from '../../src/stature';
import { poseBuffer } from './pose-buffer';

async function loadPortraits(){
  const data=await readFile('public/assets/figures.glb');
  const library=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
  return new Portraits(library.scene);
}

// A section through the band can miss a tuft above it. Cast from the
// centre of the fitted head to every point under the closed top of the
// cloth. A turned hem can have several layers on one ray.
function crownGap(points:number[][],edges:number[],cloth:number[],hair:number[]){
  const vertices=points.map(p=>new Vector3().fromArray(p));
  const cover=new Set(cloth),triangles:Triangle[]=[];
  for(let i=0;i<edges.length;i+=3){
    if(!cover.has(edges[i]))continue;
    triangles.push(new Triangle(vertices[edges[i]],vertices[edges[i+1]],vertices[edges[i+2]]));
  }
  const ray=new Ray(new Vector3(0,0,.01)),hit=new Vector3();
  let gap=Infinity;
  for(const k of hair){
    const v=vertices[k];
    ray.direction.subVectors(v,ray.origin).normalize();
    let outer=0;
    for(const {a,b,c} of triangles){
      if(ray.intersectTriangle(a,b,c,false,hit))outer=Math.max(outer,hit.distanceTo(ray.origin));
    }
    gap=Math.min(gap,outer-v.distanceTo(ray.origin));
  }
  return gap;
}

test('fits the brow, temples and crown while a wearer turns and bows',async({page})=>{
  const portraits=await loadPortraits();
  const measurements=[];
  const mm=(m:number)=>Math.round(m*100000)/100;
  for(const kind of ['guard','citadel','citizen','merchant','farmer','seated','cart','child','basket']){
    const child=kind==='child',separate=kind!=='seated'&&kind!=='cart';
    const heads:Study[]=child?['braided','youth']:kind==='basket'?['parted','silver']:
      separate?['bearded','clean']:['bearded'];
    for(const head of heads){
      const block=hatBlock(head);
      const label=kind+' '+head;
      const unit=child?stature.child:1,eye=1.784-.001*likenesses[head].eyes[2]-stature.neck;
      const part=kind==='cart'||kind==='seated'?Part.DriverHead:Part.Head;
      const neck=stature.neck*unit+(kind==='cart'?.562:kind==='seated'?-.249:0);
      const z=kind==='cart'?-.646:0;
      const probes:number[]=[],tags:number[]=[],faces:number[]=[],cloth:number[]=[],edges:number[]=[];
      const hair:number[]=[];
      // A local ruler at eye height follows exactly the same neck pivot.
      for(const [x,y,d] of [[0,0,0],[.1,0,0],[0,.1,0],[0,0,.1]]){
        probes.push(x*unit,neck+unit*(eye+y),z+d*unit,0,neck,z,part);
        tags.push(2);
      }
      const parts=[figure(kind,true,portraits,separate)];
      if(separate)parts.push(figure('face-'+head,true,portraits));
      for(const g of parts){
        const p=g.getAttribute('position'),j=g.getAttribute('joint'),c=g.getAttribute('pigment');
        const map=new Map<number,number>();
        for(let i=0;i<p.count;i++){
          if(j.getW(i)!==part||c.getW(i)===2||(p.getY(i)-neck)/unit<.144)continue;
          const face=c.getW(i)>=6&&c.getW(i)<=6.25;
          if(face&&(child||kind==='basket')){
            const level=stature.neck+(p.getY(i)-neck-.115*(p.getZ(i)-z))/unit;
            if(level>(child?1.615:1.646))hair.push(tags.length);
          }
          (face?faces:cloth).push(tags.length);
          map.set(i,tags.length);
          probes.push(p.getX(i),p.getY(i),p.getZ(i),j.getX(i),j.getY(i),j.getZ(i),part);
          tags.push(c.getW(i));
        }
        const index=g.index!.array;
        for(let i=0;i<index.length;i+=3){
          const a=map.get(index[i]),b=map.get(index[i+1]),c=map.get(index[i+2]);
          // Measure the metal skull independently of the Citadel wings.
          if(a!==undefined&&b!==undefined&&c!==undefined&&tags[a]!==10)edges.push(a,b,c);
        }
        g.dispose();
      }
      const buffer=await poseBuffer(page,probes,tags);
      const result=await buffer.evaluate((pose,{faces,cloth,edges,block,child,kind})=>{
        const skin=new Set(faces);
        let slip=0,clearance=1,overhang=0,peak=0,brow=1;
        let turned:number[][]=[];
        for(let i=0;i<4;i++){
          const fitted=(yaw:number,pitch:number)=>{
            const out=pose(i*.713,.071+i*.685,0,0,kind==='cart'?-2:kind==='seated'?6:0,0,
              child?.81:1,[yaw,pitch,0,-1],undefined,block);
            const delta=(i:number)=>[out[i*3]-out[0],out[i*3+1]-out[1],out[i*3+2]-out[2]];
            const basis=[1,2,3].map(i=>{const v=delta(i),size=Math.hypot(...v);return v.map(x=>x/size);});
            return Array.from({length:out.length/3},(_,k)=>{
              const [x,y,z]=delta(k);
              return basis.map(([a,b,c])=>a*x+b*y+c*z);
            });
          };
          const p=fitted(0,0),turn=fitted(i%2?.87:-.71,i>1?.419:-.24);
          if(i===2&&(child||kind==='basket'))turned=turn;
          for(const k of cloth){
            const [x,y,z]=p[k];
            if(y>.064)for(let j=0;j<3;j++)slip=Math.max(slip,Math.abs(p[k][j]-turn[k][j]));
            if(Math.abs(x)<.012&&z>.078&&z<.144&&y>0)brow=Math.min(brow,y);
          }
          peak=Math.max(peak,Math.max(...cloth.map(k=>p[k][1]))-Math.max(...faces.map(k=>p[k][1])));
          // Intersect both meshes with the same inclined plane just above
          // the band. Sample the whole perimeter, including behind the ears.
          const level=p.map(([,y,z])=>y-.115*z-.051);
          const slices=[[],[]] as number[][][];
          for(let k=0;k<edges.length;k+=3)for(let j=0;j<3;j++){
            const a=edges[k+j],b=edges[k+(j+1)%3];
            if(level[a]*level[b]>0||level[a]===level[b])continue;
            const t=level[a]/(level[a]-level[b]);
            slices[Number(skin.has(a))].push([0,2].map(d=>p[a][d]+(p[b][d]-p[a][d])*t));
          }
          for(let j=0;j<32;j++){
            const a=j*Math.PI/16;
            const [outer,inner]=slices.map(s=>Math.max(...s.map(([x,z])=>x*Math.sin(a)+z*Math.cos(a))));
            clearance=Math.min(clearance,outer-inner);
            overhang=Math.max(overhang,outer-inner);
          }
        }
        return {slip,clearance,overhang,peak,brow,turned};
      },{faces,cloth,edges,block,child,kind});
      await buffer.dispose();
      expect.soft(result.slip,label).toBeLessThan(.0001);
      expect.soft(result.clearance,label).toBeGreaterThan(0);
      expect.soft(result.overhang,label).toBeLessThan(kind==='citadel'?.065:.04);
      expect.soft(result.brow,label).toBeGreaterThan(.018);
      expect.soft(result.brow,label).toBeLessThan(.065);
      expect.soft(result.peak,label).toBeGreaterThan(.003);
      expect.soft(result.peak,label).toBeLessThan(kind==='citadel'?.22:kind==='guard'?.065:.036);
      let minimumHairCover;
      if(child||kind==='basket'){
        expect(hair.length,label).toBeGreaterThan(child?1000:500);
        const gap=crownGap(result.turned,edges,cloth,hair);
        expect.soft(gap,label).toBeGreaterThan(.001);
        expect.soft(gap,label).toBeLessThan(child?.008:.018);
        minimumHairCover=mm(gap);
      }
      measurements.push({kind,head,block,aboveEyes:mm(result.brow),aboveCrown:mm(result.peak),
        bandProjection:[mm(result.clearance),mm(result.overhang)],motion:mm(result.slip),
        hairVertices:hair.length||undefined,minimumHairCover});
    }
  }
  if(process.env.MINAS_HEADWEAR_REPORT){
    const report={unit:'mm',directions:32,phases:4,measurements};
    await writeFile(process.env.MINAS_HEADWEAR_REPORT,JSON.stringify(report,null,2)+'\n');
  }
});

// A fold can cut across several strands while the hairline stays
// entirely covered. Check the actual triangles, down to shoulder height.
function firstIntersection(points:Float32Array,linen:number[],head:number[]){
  const vertices=Array.from({length:points.length/3},(_,i)=>new Vector3().fromArray(points,3*i));
  const triangle=(ix:number[],i:number)=>new Triangle(vertices[ix[i]],vertices[ix[i+1]],vertices[ix[i+2]]);
  const ray=new Ray(),hit=new Vector3();
  function cuts(a:Vector3,b:Vector3,t:Triangle){
    ray.origin.copy(a);
    ray.direction.subVectors(b,a).normalize();
    return ray.intersectTriangle(t.a,t.b,t.c,false,hit)&&hit.distanceToSquared(a)<=b.distanceToSquared(a);
  }
  function crosses(a:Triangle,b:Triangle){
    return cuts(a.a,a.b,b)||cuts(a.b,a.c,b)||cuts(a.c,a.a,b);
  }
  // Twenty-millimetre bins along the width and height of the cloth.
  const box=new Box3();
  function bin(t:Triangle,apply:(key:number)=>void){
    box.setFromPoints([t.a,t.b,t.c]);
    for(let i=Math.floor(box.min.x*50);i<=box.max.x*50;i++){
      for(let j=Math.floor(box.min.y*50);j<=box.max.y*50;j++)apply(j*100+i);
    }
  }
  const grid=new Map<number,Triangle[]>();
  for(let i=0;i<linen.length;i+=3){
    const t=triangle(linen,i);
    bin(t,key=>{
      const list=grid.get(key);
      if(list)list.push(t);
      else grid.set(key,[t]);
    });
  }
  let found:Vector3|undefined;
  for(let i=0;i<head.length;i+=3){
    const t=triangle(head,i);
    bin(t,key=>{
      for(const other of grid.get(key)??[]){
        if(!box.intersectsTriangle(other))continue;
        if(crosses(t,other)||crosses(other,t))found=hit.clone();
      }
    });
    if(found)return found.toArray();
  }
}

test('the open sides of both veils clear the wearer when she looks down and sideways',async({page})=>{
  const portraits=await loadPortraits();
  for(const name of ['parted','silver'] as const){
    const probes:number[]=[],tags:number[]=[],head:number[]=[],linen:number[]=[];
    for(const geometry of [figure('basket',true,portraits,true),figure('face-'+name,true,portraits)]){
      const p=geometry.getAttribute('position'),j=geometry.getAttribute('joint'),c=geometry.getAttribute('pigment');
      const map=new Map<number,number>();
      for(let i=0;i<p.count;i++){
        if(j.getW(i)!==Part.Head)continue;
        map.set(i,tags.length);
        tags.push(c.getW(i));
        probes.push(p.getX(i),p.getY(i),p.getZ(i),j.getX(i),j.getY(i),j.getZ(i),Part.Head);
      }
      const indices=geometry.index!.array;
      for(let i=0;i<indices.length;i+=3){
        const a=map.get(indices[i]),b=map.get(indices[i+1]),c=map.get(indices[i+2]);
        if(a===undefined||b===undefined||c===undefined)continue;
        // The small inner band is sewn into the hairline. Keep the
        // open curtain below it. The separate crown test covers the top.
        if(tags[a]===1.75&&Math.min(probes[a*7+1],probes[b*7+1],probes[c*7+1])>1.62)continue;
        (tags[a]===1.75?linen:head).push(a,b,c);
      }
      geometry.dispose();
    }
    const block=hatBlock(name);
    const buffer=await poseBuffer(page,probes,tags);
    expect(linen.length).toBeGreaterThan(3000);
    expect(head.length).toBeGreaterThan(5000);
    for(const [yaw,pitch,phase,t] of [
      // The oblique portrait and a deeper bow on the same turn.
      [.51569,.2432,2.94655,4.093],[.48615,.39691,2.94655,4.443],
      ...Array.from({length:15},(_,i)=>(i-7)*.15).flatMap((yaw,i)=>
        [-.5,-.4,-.23,-.1,.05,.22,.33,.41,.5,.57].map((pitch,k)=>[yaw,pitch,i*.873+k*.343,k*1.169+i*.117])),
    ]){
      const data=await buffer.evaluate((pose,{yaw,pitch,phase,t,block})=>{
        const out=pose(t,phase,0,0,11,0,1,[yaw,pitch,0,-1],undefined,block);
        // Transfer the packed GPU floats without serialising millions of individual numbers.
        const bytes=new Uint8Array(out.buffer);
        let s='';
        for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));
        return btoa(s);
      },{yaw,pitch,phase,t,block});
      const bytes=Buffer.from(data,'base64');
      const points=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/4);
      expect(firstIntersection(points,linen,head),name+' at '+yaw+', '+pitch).toBeUndefined();
    }
    await buffer.dispose();
  }
});
