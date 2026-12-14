import { BufferGeometry, Float32BufferAttribute, MathUtils } from 'three';

/** Sheltered seams between exposed slabs. The same catchment mask appears
 * in the distant material. Both are stable in metres during a fly-by. */
export function fellShelter(x:number,y:number,z:number,up:number):number{
  const bank=.47+.223*Math.sin(x*.697+z*.521+.89*Math.sin(z*1.12))+
    .237*Math.cos(y*.813-z*.72+x*.27)+.137*Math.sin(z*3.17-x*1.99+y*1.27);
  return MathUtils.smoothstep(bank,.173,.72)*MathUtils.smoothstep(up,.215,.759)*
    MathUtils.smoothstep(y,89,201)*(1-MathUtils.smoothstep(y,726,954));
}

/** Short, wind-combed fescue under last season's taller seed stems.
 * Each plant has its own root, so the tips can cross the edge of a
 * fracture without a floating horizontal mat spanning the air gap. */
export function winterGrass():BufferGeometry {
  const p:number[]=[],c:number[]=[],tri:number[]=[];
  let state=90531;
  const rnd=()=>((state=Math.imul(state,1664525)+1013904223|0)>>>0)/4294967296;
  for(let j=0;j<81;j++){
    const a=j*2.39996+.41*rnd(),u=Math.cos(a),v=Math.sin(a),age=rnd();
    const bend=.067+.174*age+.075*rnd();
    const h=.142+.141*rnd()-.051*age;
    const lean=.097+.139*rnd();
    const w=.0019+.0033*rnd();
    const reach=.021+.137*rnd();
    const twist=1.25*rnd()-.68;
    const stem=j%11===0;
    const r=stem?.137:.32+.265*rnd(),g=stem?.157:.174+.168*rnd(),b=stem?.046:.047+.079*rnd();
    const k=p.length/3;
    for(const t of [0,.36,.75,1]){
      const f=reach+bend*t*(.21+.79*t);
      const x=u*f+lean*t*t,z=v*f+.053*t*t;
      const y=-.087+(h+.087)*t-age*h*.86*t*t*t*t;
      const width=w*(1.-.972*t*t);
      const light=.054+1.334*t*t;
      for(const s of [-width,width]){
        p.push(x-s*(v-t*twist*u),y+t*twist*s,z+s*(u+t*twist*v));
        c.push(r*light,g*light,b*light);
      }
    }
    for(let i=k;i<k+6;i+=2)tri.push(i,i+1,i+2,i+2,i+1,i+3);
  }
  const geo=new BufferGeometry();
  geo.setIndex(tri);
  geo.setAttribute('position',new Float32BufferAttribute(p,3));
  geo.setAttribute('color',new Float32BufferAttribute(c,3));
  geo.computeVertexNormals();
  return geo;
}

/** Tufts with woody, weathered centres. Each carries a few pale buds,
 * mixed with darker dry inflorescences. There is a continuous, shaded
 * core under the leaf clusters, so a close silhouette never looks hollow. */
export function fellCushion():BufferGeometry {
  const p:number[]=[],c:number[]=[],indices:number[]=[];
  let state=18313;
  const rnd=()=>((state=Math.imul(state,1664525)+1013904223|0)>>>0)/4294967296;
  const add=(x:number,y:number,z:number,l:number,red=.227,green=.186,blue=.061)=>{
    p.push(x,y,z);c.push(red*l,green*l,blue*l);
    return p.length/3-1;
  };
  const stem=add(0,-.092,0,.11);
  const top=add(0,.247,0,.4);
  const batches=23;
  for(let i=0;i<batches;i++){
    const a=i*(Math.PI*2/batches);
    const r=.211+.046*rnd(),x=r*Math.cos(a),z=r*Math.sin(a)*.816;
    const k=add(x,.076+.083*rnd(),z,.21+.29*rnd());
    add(x*.661,-.08,z*.661,.09);
    const next=i===batches-1?2:k+2;
    indices.push(stem,k+1,next+1,k+1,k,next,k+1,next,next+1,k,top,next);
  }
  for(let i=0;i<97;i++){
    const a=i*2.39996;
    const x=Math.sin(a),z=Math.cos(a);
    const reach=.298*Math.sqrt((i+.5)/97)*(.81+rnd()*.265);
    const h=.119+.129*Math.sqrt(1.-i/97)+.061*rnd();
    const gain=.36+.92*rnd();
    const branch=add(x*reach*.39,-.021,z*reach*.39,.118);
    const xo=x*reach+.023*gain,zo=z*reach*.849;
    for(let j=0;j<4;j++){
      const b=a+2.39996*j;
      const dx=Math.cos(b),dz=Math.sin(b),span=.018+.024*rnd();
      const leafy=j>0||rnd()<.38;
      const y=leafy?h-.027-.061*rnd():h+.023+.026*rnd();
      const tx=xo+dx*span,tz=zo+dz*span;
      const w=.008+.024*rnd();
      const k=add(tx-w*dz,y-w,tz+w*dx,gain*.43);
      add(tx+w*dz,y-w,tz-w*dx,gain*.76);
      if(leafy)add(tx+dx*w,y+.009,tz+dz*w,gain*1.63,.218,.195,.071);
      else add(tx+dx*w,y+.013,tz+dz*w,gain,.795,.657,.389);
      indices.push(branch,k,k+1,k,k+2,k+1);
      if(!leafy){
        add(tx-dx*w,y+.004,tz-dz*w,gain,.611,.459,.22);
        indices.push(k,k+2,k+3,k+3,k+2,k+1);
      }
    }
  }
  const geo=new BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position',new Float32BufferAttribute(p,3));
  geo.setAttribute('color',new Float32BufferAttribute(c,3));
  geo.computeVertexNormals();
  return geo;
}
