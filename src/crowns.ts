import { BufferGeometry, Float32BufferAttribute } from 'three';

/** Last level of the grove meshes. A few overlapping clusters use the same
 * bark and cutout atlas as the nearer branches. Fixed world orientations keep
 * silhouettes, shadows and water reflections stable when the camera turns. */
export function crown(kind:string,part:'wood'|'leaves',variant:number):BufferGeometry{
  const geo=new BufferGeometry(),p:number[]=[],n:number[]=[],uv:number[]=[],col:number[]=[],idx:number[]=[];
  const pine=kind==='pine',broad=kind==='broad'||kind==='thorn';
  const height=pine?[13.6,14.9,13.2][variant%3]:broad?10.45:10.73;
  if(part==='wood'){
    const h=broad?6.5:height*.72;
    for(let j=0;j<=4;j++){
      const a=j*Math.PI*.5,x=Math.cos(a),z=Math.sin(a);
      p.push(.34*x,-.31,.34*z,.143*x,h,.143*z);
      n.push(x,0,z,x,0,z);
      uv.push(j*.25,0,j*.25,2.2);
      col.push(.56,.5,.41,.39,.33,.28);
      const k=j*2;
      if(j<4)idx.push(k,k+1,k+2,k+2,k+1,k+3);
    }
  }else{
    const spray=(a:number,foot:number,y:number,h:number,w:number,drift:number,cell:number,tone:number)=>{
      const dx=Math.cos(a),dz=Math.sin(a),u=(cell%2)*.5,v=cell===2?0:.5;
      const start=p.length/3;
      for(const top of [0,1])for(const side of [-1,1]){
        const r=foot+top*drift;
        const c=tone*(top?1.13:.43);
        const breadth=w*side*(broad?.93:1.12-.53*top);
        p.push(dx*r-dz*breadth,y+top*h,dz*r+dx*breadth);
        n.push(dx*.46-dz*side*.53,top?.88:.21,dz*.46+dx*side*.53);
        uv.push(u+.25+side*.242,v+.006+top*.487);
        col.push(c*.68,c*.86,c*.74);
      }
      idx.push(start,start+1,start+2,start+1,start+3,start+2);
    };
    if(kind==='thorn'){
      // A low woody fan seen at grazing angles and from the Citadel.
      // Its roots and atlas cells coincide with the fuller folded sprays.
      for(let j=0;j<4;j++){
        const a=j*2.4+variant;
        spray(a,.06,-.13,1.67+.31*Math.cos(a*2.7),1.06,.78,j===0?2:0,.79);
      }
    }else if(broad){
      for(let j=0;j<6;j++){
        const a=j*2.39996+variant;
        spray(a,.69,2.74+.81*Math.cos(2.67*j),5.76+.89*Math.sin(3.98*j),2.96,
          2.29+.48*Math.sin(a*3.),j%3===0?0:2,.57+.13*Math.sin(a*3.87));
      }
      for(let j=0;j<3;j++)spray(2.094*j+variant,.14,5.4,5.59,3.1,.41,2,.77);
    }else{
      for(let j=0;j<7;j++){
        const a=j*2.39996+variant;
        const w=pine?3.92:1.4;
        const y=pine?[1.32,4.13,2.25][variant%3]:.9;
        const h=j<4?y:height*.42;
        spray(a,.19,h,(height-h)*(j<4?.81:1),w*(j<4?1:.62),j<4?w*.29:.073,1,.73+.13*j);
      }
    }
  }
  geo.setIndex(idx);
  for(const [key,array] of Object.entries({position:p,normal:n,uv,color:col}))
    geo.setAttribute(key,new Float32BufferAttribute(array,key==='uv'?2:3));
  geo.normalizeNormals();geo.computeBoundingSphere();
  return geo;
}
