import plan from '../../assets/source/geography.json';
import { eastRoadZ } from '../geography';

// The breaks, including the three partially submerged cores, are built
// by spans.py in this same local frame. One nearest support per pixel.
const {crossing,span}=plan.anduin;
const [west,east]=span.runs.map((n,i)=>(i?1:-1)*(span.end-n*span.pitch));
const gap=(east-west)/span.lost;
const f=(x:number)=>x.toFixed(6);
export const cutwaterAxes=[
  ...Array.from({length:span.runs[0]},(_,i)=>(i+1)*span.pitch-span.end),
  ...Array.from({length:span.lost-1},(_,i)=>west+(i+1)*gap),
  ...Array.from({length:span.runs[1]},(_,i)=>east+i*span.pitch)
];

export const cutwaterGLSL=`
const vec2 bridgeCentre=vec2(${f(crossing)},${f(eastRoadZ(crossing))});
// Return distance across the pier, longitudinal extent and nose radius.
vec3 abutment(vec2 p){
  const float west=${f(west)},east=${f(east)},gap=${f(gap)},pitch=${f(span.pitch)};
  float x=p.x;
  if(x>west&&x<east){
    x=west+gap*floor((x-west)/gap+.5);
  }else{
    float end=x<=west?west:east;
    x=end+pitch*floor((x-end)/pitch+.5);
  }
  float r=${f(span.noseRadius)};
  float z=${f(span.halfBody)};
  // Some cutwaters were widened to carry roadside buildings.
  float bank=sign(x);
  float side=sign(p.y);
  float bay=floor((${f(span.end)}-abs(x))/pitch-.5);
  ${span.bases.map((j,n)=>`if(bay==${f(j)}&&mod(bank+side+${f(2*n)},6.)!=0.){r=4.84;z=11.06;}`).join('\n  ')}
  return vec3(p.x-x,z,r);
}
`;
