import fields from '../assets/source/fields.json';
import plan from '../assets/source/geography.json';

// A single plan drives the mesh builder, the vegetation cutouts, the
// reflection camera and both water and land shaders. Coordinates in metres.
const {anduin,eastRoad,northRoad}=plan;
const smooth=(lo:number,hi:number,value:number)=>{
  const t=Math.max(0,Math.min(1,(value-lo)/(hi-lo)));
  return t*t*(3-2*t);
};
const offset=(t:number,turns:number[][])=>{
  let result=0;
  for(const [start,span,slope] of turns){
    const u=Math.max(0,t-start);
    result+=slope*(u>=span?u-.5*span:.5*u*u/span);
  }
  return result;
};
export function riverCentre(z:number):number{
  let x=anduin.crossing+anduin.northwardShift;
  for(const [start,stop,width] of anduin.bends)x+=width*smooth(start,stop,z);
  return x;
}

export const eastRoadZ=(x:number)=>offset(x,eastRoad.turns);
export const northRoadX=(z:number)=>northRoad.apronCentre+smooth(northRoad.approach[0],northRoad.approach[1],Math.abs(z))*
  (northRoad.centre-northRoad.apronCentre+130*Math.sin(z/2900))+offset(z,northRoad.turns);
export const ridingWidth=northRoad.ride;
export const southRoadEnd=northRoad.southGateZ;
export function riverScale(z:number):number{
  let slope=0;
  for(const [start,stop,dx] of anduin.bends){
    const t=(z-start)/(stop-start);
    if(t>0&&t<1)slope+=6*dx*t*(1-t)/(stop-start);
  }
  return Math.hypot(1,slope);
}
const westShore=(z:number)=>riverCentre(z)-anduin.halfWidth*riverScale(z);
const bankWall=(z:number)=>Math.min(riverCentre(z)-326,
  westShore(z)-anduin.harbourSetback*Math.hypot(1,westShore(z+.5)-westShore(z-.5)));
const portX=bankWall(anduin.harlondZ);
const startX=northRoadX(820);
const portSlope=(bankWall(anduin.harlondZ-1)-bankWall(anduin.harlondZ+1))*.5;
export function harbourRoadZ(x:number):number{
  if(x<startX-6||x>portX+anduin.quayOffset/Math.hypot(1,portSlope)+.001)return Infinity;
  if(x>portX)return anduin.harlondZ+portSlope*(x-portX);
  const t=Math.max(0,(x-startX)/(portX-startX));
  return 820+(anduin.harlondZ-820)*t+171*Math.sin(2*Math.PI*t);
}

const f=(value:number)=>value.toFixed(7);
export const riverGLSL=`
float riverCentre(float z){
  return ${f(anduin.crossing+anduin.northwardShift)}
   ${anduin.bends.map(([a,b,c])=>`+(${f(c)})*smoothstep(${f(a)},${f(b)},z)`).join('\n   ')};
}
float riverScale(float z){
  float slope=0.;
  ${anduin.bends.map(([a,b,c])=>`{
    float t=clamp((z-(${f(a)}))/${f(b-a)},0.,1.);
    slope+=${f(6*c/(b-a))}*t*(1.-t);
  }`).join('\n')}
  return sqrt(1.+slope*slope);
}
`;
const shear=(n:number,axis:string)=>fields.shears[n]
  .map(([amp,scale,offset])=>`${f(amp)}*sin(${axis}/${f(scale)}+(${f(offset)}))`).join('+');
export const roadsGLSL=`
// The trees, strips of worn ground and turning headlands all use the
// same planting frame. Resolve only the small plots by the first wall.
vec2 orchardPoint(vec2 p){
  ${fields.orchards.map(([x,z,a])=>`{
    vec2 q=p-vec2(${f(x)},${f(z)});
    if(dot(q,q)<7600.)return mat2(${f(Math.cos(a))},${f(-Math.sin(a))},
      ${f(Math.sin(a))},${f(Math.cos(a))})*q;
  }`).join('\n  ')}
  return vec2(128.);
}
vec2 orchardRows(){return vec2(${fields.spacing.map(f).join(',')});}
// Inverse transformation in assets/source/fields.py.
vec2 farmPlot(vec2 p,out vec2 size){
  vec2 q=mat2(${f(Math.cos(fields.angle))},-${f(Math.sin(fields.angle))},
              ${f(Math.sin(fields.angle))},${f(Math.cos(fields.angle))})*p;
  q.x+=${shear(0,'q.y')};
  q.y+=${shear(1,'q.x')};
  q.x+=${shear(2,'q.y')};
  float row=floor(q.y/${f(fields.depth)});
  size=vec2(${f(fields.width)}+${f(fields.rowVariation)}*sin(row*34.71),${f(fields.depth)});
  q.x+=523.*sin(row*13.765+.217);
  return q/size;
}
float bend(float u,float span){
  return u>=span?u-span*.5:max(0.,u)*max(0.,u)/max(.001,2.*span);
}
float northRoadX(float z){
  float firstTurn=smoothstep(${f(northRoad.approach[0])},${f(northRoad.approach[1])},abs(z));
  return ${f(northRoad.apronCentre)}+firstTurn*(${f(northRoad.centre-northRoad.apronCentre)}+130.*sin(z/2900.))
    ${northRoad.turns.map(([a,b,c])=>`+(${f(c)})*bend(z-${f(a)},${f(b)})`).join('\n   ')};
}
const float rideWidth=${f(northRoad.ride)};
const float southRoadEnd=${f(northRoad.southGateZ)};
float eastRoadZ(float x){
  return 0. ${eastRoad.turns.map(([a,b,c])=>`+(${f(c)})*bend(x-${f(a)},${f(b)})`).join('\n   ')};
}
`;
