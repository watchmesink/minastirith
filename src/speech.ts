import { BufferGeometry, Float32BufferAttribute, MathUtils } from 'three';

type Triple=[number,number,number];

// Order follows the three banks in scripts/portraits.mjs. The two
// pupil centres and their common row are pixels in a cylindrical strip.
// Lip centre, half-width and rise at the corners are in metres.
export const likenesses={
  clean:    {eyes:[340,420,170],  lips:[-.0008,1.5428,.029,-.0017]},
  bearded:  {eyes:[340,424,183],  lips:[.0006,1.5179,.028,.0027]},
  braided:  {eyes:[352,432,205],  lips:[.006,1.5235,.026,.002]},
  parted:   {eyes:[343,425,190],  lips:[.0001,1.5323,.025,.0001]},
  silver:   {eyes:[346,420,191],  lips:[-.0009,1.5295,.028,.0016]},
  youth:    {eyes:[344,424,198],  lips:[.0005,1.5227,.026,.001]},
  elder:    {eyes:[346,424,180],  lips:[.0004,1.536,.029,-.0016]},
  moustache:{eyes:[344,425,183],  lips:[.0003,1.532,.031,.0006]},
  trimmed:  {eyes:[347,424,177],  lips:[.0011,1.5395,.028,-.0013]},
} as const;
export type Study=keyof typeof likenesses;
export const studies=Object.keys(likenesses) as Study[];
export function isStudy(name:string):name is Study{return Object.hasOwn(likenesses,name);}
export const pigmentOf=(key:Study)=>6+studies.indexOf(key)/32;
export const portraitGLSLTable=`
  int studyIndex(float pigmentTag){return int(floor(.5+32.*(pigmentTag-6.)));}
  const vec4 features[${studies.length}]=vec4[${studies.length}](
    ${studies.map(k=>'vec4('+[...likenesses[k].eyes,likenesses[k].lips[0]].map(v=>v.toFixed(5)).join(',')+')').join(',\n    ')}
  );
`;

/** Cut the closed scan at the lip line once per head. Two different jaw
 * weights meet at exactly the same point in the resting pose. A short
 * return into the mouth, hidden at rest, joins them as they part. */
export function speakingHead(source:BufferGeometry,study:Study){
  const [centre,height,radius,rise]=likenesses[study].lips;
  const positions:number[]=[],colors:number[]=[],normals:number[]=[],lips:number[]=[],indices:number[]=[];
  const on=source.getAttribute('position'),tint=source.getAttribute('color'),axis=source.getAttribute('normal');
  const triangles=source.index!;
  const distance=new Float32Array(on.count);
  const smooth=MathUtils.smoothstep;
  function vertex(p:Triple,n:Triple,c:Triple,weight:number,depth:number){
    const i=positions.length/3;
    positions.push(...p);
    normals.push(...n);
    colors.push(...c);
    lips.push(weight,depth);
    return i;
  }
  function opening(u:number){
    return 1-smooth(Math.abs(u),.075,1);
  }
  for(let i=0;i<on.count;i++){
    const x=on.getX(i),y=on.getY(i),z=on.getZ(i);
    const u=(x-centre)/radius;
    const h=y-height-rise*Math.min(u*u,1);
    distance[i]=h;
    const front=smooth(z,.047,.104)*(1-smooth(Math.abs(u),.83,2.4));
    const drop=h<0?-smooth(y,1.429,1.485)*(.77+.23*opening(u)):0;
    const lip=h<0?-opening(u):.174*opening(u)*(1-smooth(h,.0,.013));
    const weight=MathUtils.lerp(lip,drop,smooth(-h,.003,.022))*front;
    vertex([x,y,z],[axis.getX(i),axis.getY(i),axis.getZ(i)],
      [tint.getX(i),tint.getY(i),tint.getZ(i)],weight,0);
  }

  type Cut={x:number;section:number[]};
  const edges=new Map<number,Cut>();
  function split(i:number,j:number):Cut{
    const a=Math.min(i,j),b=Math.max(i,j),key=a*on.count+b;
    const found=edges.get(key);
    if(found)return found;
    const t=distance[a]/(distance[a]-distance[b]);
    const sample=(field:number[]):Triple=>[0,1,2].map(k=>MathUtils.lerp(field[a*3+k],field[b*3+k],t)) as Triple;
    const [x,y,z]=sample(positions),c=sample(colors),n=sample(normals);
    const u=(x-centre)/radius,v=opening(u);
    const section:number[]=[];
    // The inside of each lip rolls back to a narrow strip in shadow.
    // The upper teeth catch a little light behind the top lip. Fade
    // them into shadow before the corners meet.
    const enamel=.8+.2*(1-smooth(Math.abs(u),.4,.777));
    if(v===0){
      section.push(vertex([x,y,z],n,c,0,0));
    }else{
      for(const [dz,w,depth] of [[0,.174,0],[.0014,.086,.34],[.0028,-.012,.8],
                                [.0034,-.038,enamel],[.0036,-.246,enamel],[.0042,-.293,.8],
                                [.0036,-.76,.8],[.0017,-.931,.37],[0,-1,0]]){
        section.push(vertex([x,y,z-dz*v],n,c,v*w,depth));
      }
    }
    const cut={x,section};
    edges.set(key,cut);
    return cut;
  }

  for(let j=0;j<triangles.count;j+=3){
    const a=triangles.getX(j),b=triangles.getX(j+1),c=triangles.getX(j+2);
    const top=distance[a]>=0;
    if((distance[b]>=0)===top&&(distance[c]>=0)===top){
      indices.push(a,b,c);
      continue;
    }
    const tri=[a,b,c];
    if(!tri.some(i=>on.getZ(i)>.08&&Math.abs(on.getX(i)-centre)<radius+.009)){
      indices.push(a,b,c);
      continue;
    }
    const upper:number[]=[],lower:number[]=[],across:Cut[]=[];
    for(let k=0;k<3;k++){
      const i=tri[k],next=tri[(k+1)%3];
      const above=distance[i]>=0;
      (above?upper:lower).push(i);
      if(above===(distance[next]>=0))continue;
      const cut=split(i,next);
      across.push(cut);
      upper.push(cut.section[0]);
      lower.push(cut.section.at(-1)!);
    }
    for(const face of [upper,lower])for(let i=2;i<face.length;i++)indices.push(face[0],face[i-1],face[i]);
    // The centre seam runs left to right with the face pointing along +Z.
    const [left,right]=across.sort((p,q)=>p.x-q.x).map(cut=>cut.section);
    for(let k=1;k<Math.max(left.length,right.length);k++){
      if(left.length>1)indices.push(left[k-1],left[k],right[k-1]??right[0]);
      if(right.length>1)indices.push(right[k-1],left[k]??left[0],right[k]);
    }
  }
  const face=new BufferGeometry();
  face.setIndex(indices);
  face.setAttribute('position',new Float32BufferAttribute(positions,3));
  face.setAttribute('color',new Float32BufferAttribute(colors,3));
  face.setAttribute('normal',new Float32BufferAttribute(normals,3));
  face.setAttribute('lips',new Float32BufferAttribute(lips,2));
  return face;
}
