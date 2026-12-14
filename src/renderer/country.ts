import * as THREE from 'three';
import { horizonGLSL } from './depth';
import survey from '../../assets/source/outerlands.json';
import grid from '../../assets/source/ephel-duath.json';
import region from '../../assets/source/geography.json';
import { riverCentre } from '../geography';
import { skyGLSL, type Radiance } from './radiance';
import { bankHorizon } from './river';
import { cloudSampling } from './clouds';
import atmosphere from './atmospheric-path.glsl?raw';
import heath from './heath.glsl?raw';

// Three expanding strips follow the remaining survey boundaries. Their
// corner vertices coincide at every step. Draw far rows first, behind
// the playable mountains but in front of the more distant eastern sky.
const across=256,rows=240,steps=[4,2,1];
const [west,east,north,south]=region.bounds;
const ranges=steps.map(step=>({first:0,count:6*(across/step)*(rows/step)}));
for(let i=1;i<ranges.length;i++)ranges[i].first=ranges[i-1].first+ranges[i-1].count;
export function countryGeometry():THREE.InstancedBufferGeometry{
  const geometry=new THREE.InstancedBufferGeometry();
  const position=new Float32Array((rows+1)*(across+1)*3);
  let n=0;
  for(let j=0;j<=rows;j++){
    const t=j/rows;
    const distance=survey.reach*(.095*t+.905*t*t);
    for(let i=0;i<=across;i++){
      position[n++]=i/across;position[n++]=t;position[n++]=distance;
    }
  }
  const index=new Uint16Array(ranges.reduce((n,r)=>n+r.count,0));
  for(const [i,stride] of steps.entries()){
    n=ranges[i].first;
    for(let j=rows;j>0;j-=stride){
      for(let k=0;k<across;k+=stride){
        const a=j*(across+1)+k,b=a-stride*(across+1);
        index[n++]=a;index[n++]=b;index[n++]=a+stride;
        index[n++]=b;index[n++]=b+stride;index[n++]=a+stride;
      }
    }
  }
  geometry.setAttribute('position',new THREE.BufferAttribute(position,3));
  geometry.setIndex(new THREE.BufferAttribute(index,1));
  geometry.instanceCount=3;
  return geometry;
}

const maxTiles=192;
const depthAt=(t:number)=>survey.reach*(.095*t+.905*t*t);

/** Split the three skirt grids only when looking through a long lens.
 * Every tile reuses the same vertices. Patch boundaries have equal
 * spacing on adjacent faces, including the two diagonal joins.
 * Like the eastern mountains the skirt lies beyond the camera far plane.
 */
export class CountrySelector {
  readonly active=new Int32Array(maxTiles);
  private screen=new THREE.Matrix4();
  private frustum=new THREE.Frustum();
  private box=new THREE.Box3();
  divisions=1;
  detail=0;
  update(camera:THREE.Camera,g:THREE.InstancedBufferGeometry):void{
    const f=Math.abs(camera.projectionMatrix.elements[5]);
    this.detail=Math.log2(Math.max(1,f/3.25));
    let tiles=f<3.85?1:f<7.7?4:f<18?8:f<42?16:32;
    this.screen.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    const sides=this.frustum.setFromProjectionMatrix(this.screen,camera.coordinateSystem,camera.reversedDepth).planes;
    const eye=camera.matrixWorld.elements,x=eye[12],z=eye[14];
    const {min,max}=this.box;
    const visible=()=>{
      const dx=Math.max(Math.abs(x-min.x),Math.abs(x-max.x));
      const dz=Math.max(Math.abs(z-min.z),Math.abs(z-max.z));
      min.y=-331-(dx*dx+dz*dz)/12742000;
      max.y=4270;
      for(let i=0;i<4;i++){
        const {normal:v,constant}=sides[i];
        if((v.x>=0?max.x:min.x)*v.x+(v.y>=0?max.y:min.y)*v.y+
           (v.z>=0?max.z:min.z)*v.z+constant<0)return false;
      }
      return true;
    };
    // With unusual projection matrices (for example a narrow crop in
    // an oblique mirror), retry the whole grid at a coarser resolution.
    let count;
    do {
      count=0;
      for(let j=tiles-1;j>=0&&count<=maxTiles;j--){
        const a=depthAt(j/tiles),b=depthAt((j+1)/tiles);
        for(let face=0;face<3;face++)for(let i=0;i<tiles;i++){
          const lo=i/tiles,hi=(i+1)/tiles;
          if(!face){
            min.x=west-b;max.x=west-a+85;
            min.z=north+(south-north)*lo+(2*lo-1)*(lo<.5?b:a);
            max.z=north+(south-north)*hi+(2*hi-1)*(hi<.5?a:b);
          }else{
            min.x=west-b+(east+64-west+b)*lo;
            max.x=west-a+(east+64-west+a)*hi;
            min.z=face===1?north-b:south+a-85;
            max.z=face===1?north-a+85:south+b;
          }
          if(tiles===1||visible()){
            if(count<maxTiles)this.active[count]=(j*3+face)*tiles+i;
            count++;
          }
        }
      }
      if(count>maxTiles)tiles/=2;
    }while(count>maxTiles);
    this.divisions=tiles;
    const {first,count:indices}=ranges[tiles>1?1:f<1.14?0:f<2.65?1:2];
    g.setDrawRange(first,indices);
    g.instanceCount=count;
  }
}

const unit=grid.metresPerSquare/grid.squarePixels;
const mapPoint=([x,z]:number[])=>[(x-grid.originPixel[0])*unit,(z-grid.originPixel[1])*unit];
export const outerCourse=[
  ...survey.riverNorth.map(mapPoint),[riverCentre(north),north],
  [riverCentre(south),south],...survey.riverSouth.map(mapPoint),
];
const f=(n:number)=>n.toFixed(5);
// Monotone cubic slopes. The authored channel has a zero tangent
// where it leaves the survey on either side of the city.
const tangent=outerCourse.map(([x,z],i)=>{
  if(i===0||i===outerCourse.length-1||z===north||z===south)return 0;
  const a=(x-outerCourse[i-1][0])/(z-outerCourse[i-1][1]);
  const b=(outerCourse[i+1][0]-x)/(outerCourse[i+1][1]-z);
  return a*b>0?2*a*b/(a+b):0;
});
export function riverBeyond(z:number):[number,number]{
  const index=outerCourse.findIndex(p=>p[1]>=z);
  if(index<0)return [outerCourse.at(-1)![0],0];
  if(index===0)return [outerCourse[0][0],0];
  const [x0,z0]=outerCourse[index-1],[x1,z1]=outerCourse[index];
  const span=z1-z0,t=(z-z0)/span,m=tangent[index-1],n=tangent[index];
  const x=x0+(x1-x0)*t*t*(3-2*t)+span*t*(t-1)*((t-1)*m+t*n);
  const slope=(x1-x0)*6*t*(1-t)/span+(t-1)*(3*t-1)*m+t*(3*t-2)*n;
  return [x,slope];
}
const watercourse=`vec2 riverBeyond(float z){
  vec2 p=vec2(${f(outerCourse[0][0])},0.);
  ${outerCourse.slice(1).map(([x,z],i)=>{
    const [px,pz]=outerCourse[i],m=tangent[i],n=tangent[i+1];
    return `{
      float t=clamp((z-(${f(pz)}))/${f(z-pz)},0.,1.);
      p.x+=(${f(x-px)})*t*t*(3.-2.*t)+t*(t-1.)*((t-1.)*(${f(m*(z-pz))})+t*(${f(n*(z-pz))}));
      p.y+=(${f(6*(x-px)/(z-pz))})*t*(1.-t);
      p.y+=step(${f(pz)},z)*(1.-step(${f(z)},z))*((t-1.)*(3.*t-1.)*(${f(m)})+t*(3.*t-2.)*(${f(n)}));
    }`;
  }).join('')}
  return p;
}`;
const common=`
uniform sampler2D country;
varying vec3 line;
varying vec2 coord;
const vec2 origin=vec2(${survey.west}.,${survey.north}.);
const vec2 extent=vec2(${survey.size[0]*survey.step[0]}.,${survey.size[1]*survey.step[1]}.);
float altitude(vec2 uv){
  float h=textureLod(country,uv,0.).r;
  return h*h*4080.;
}
`;
const contour=/* glsl */`
uniform float countryDetail;
// Value noise with its analytic gradient. The same reconstructed
// outcrops give the skyline its profile and the slope its light.
vec3 stoneField(vec2 p){
  vec2 a=floor(p),b=fract(p);
  vec2 t=b*b*(3.-2.*b),dt=6.*b*(1.-b);
  float i=hashField(a),j=hashField(a+vec2(1.,0.));
  float k=hashField(a+vec2(0.,1.)),l=hashField(a+1.);
  return vec3(mix(mix(i,j,t.x),mix(k,l,t.x),t.y)-.5,
              dt*vec2(mix(j-i,l-k,t.y),mix(k-i,l-j,t.x)));
}
vec3 contour(vec2 p,float h){
  float join=smoothstep(70.,239.,h)*smoothstep(180.,710.,${east}.-p.x);
  if(countryDetail<=0.||join<=0.)return vec3(0.);
  vec3 a=stoneField(p/137.+7.13);
  vec3 b=stoneField(p/64.3+6.2);
  vec3 c=stoneField(p/25.7);
  vec3 d=stoneField(p/11.9+3.67);
  return join*(
    smoothstep(.0,1.8,countryDetail)*a*vec3(19.,.139,.139)
   +smoothstep(.9,2.8,countryDetail)*b*vec3(12.6,.196,.196)
   +smoothstep(1.7,3.52,countryDetail)*c*vec3(5.7,.222,.222)
   +smoothstep(2.6,4.57,countryDetail)*d*vec3(2.89,.243,.243));
}`;
const vertex=`
${common}
${heath}
${contour}
uniform ivec4 tileList[${maxTiles/4}];
uniform int tiles;
void main(){
  int tile=tileList[gl_InstanceID/4][gl_InstanceID%4];
  int face=(tile/tiles)%3;
  float q=(float(tile/(3*tiles))+position.y)/float(tiles);
  float d=tiles==1?position.z:${survey.reach}.*q*(.095+.905*q);
  float remaining=1.-smoothstep(0.,241.,d);
  float t=(float(tile%tiles)+position.x)/float(tiles);
  vec2 p=face==0?
    vec2(${west}.-d,mix(${north}.-d,${south}.+d,t)):
    vec2(mix(${west}.-d,${east}.+64.,t),face==1?${north}.-d:${south}.+d);
  coord=(p-origin)/extent;
  float h=altitude(coord);
  h+=contour(p,h).x;
  // Underlap the contact line. The first normal is sampled on the
  // exported surface. Its elevation can differ by a few texels.
  if(face==0)p.x+=84.*remaining;
  else p.y+=(face==1?84.:-84.)*remaining;
  line=vec3(p.x,h-257.*remaining,p.y)-cameraPosition;
  line.y-=dot(line.xz,line.xz)/12742000.;
  vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*line,1.);
  gl_Position=clip;
  ${horizonGLSL}
}
`;


const fragment=`
${common}
${atmosphere}
${heath}
${contour}
${watercourse}
uniform sampler2D meadow,gravel;
${skyGLSL}
${cloudSampling}
${bankHorizon}
uniform float flowTime;
void main(){
  float d=max(.01,length(line));
  vec2 p=origin+coord*extent;
  vec3 look=line/d;
  float facing=clamp(dot(look,sunDirection),0.,1.);
  float lod=clamp(log2(max(1.,d*length(dFdx(look))/143.)),0.,2.1);
  vec3 sampleField=textureLod(country,coord,lod).rgb;
  vec2 slope=sampleField.gb*2.-1.;
  vec3 up=vec3(slope.x,sqrt(max(.01,1.-dot(slope,slope))),slope.y);
  float h=4080.*sampleField.r*sampleField.r;
  vec3 outcrop=contour(p,h);
  h+=outcrop.x;
  up=normalize(up-vec3(outcrop.y,0.,outcrop.z)*up.y);
  float light=max(0.,dot(up,sunDirection));
  if(light>0.){
    float span=181.;
    for(int i=0;i<6;i++){
      float rise=altitude(coord+sunDirection.xz*span/extent)-h;
      light*=smoothstep(-.057,.035,sunDirection.y-rise/span);
      span*=1.88;
    }
  }
  vec3 land=outerHills(p,h,length(slope),meadow,gravel,dFdx(p),dFdy(p));
  vec3 sky=mix(vec3(.215,.275,.389),vec3(.277,.245,.307),dusk)*(.6+.43*up.y);
  float intensity=mix(mix(2.096,1.703,1.-smoothstep(.22,.47,sunDirection.y)),1.646,dusk);
  light*=sunThroughCloud(vec3(p.x,h,p.y),sunDirection);
  vec3 colour=land*(sky+sunTint*light*intensity);
  vec2 course=riverBeyond(p.y);
  float river=abs(p.x-course.x)*inversesqrt(1.+course.y*course.y);
  float width=max(33.,min(315.,fwidth(river)));
  float surface=(1.-smoothstep(187.-width,192.+width,river))*(1.-smoothstep(24.,42.,h));
  if(river<617.){
    float lateral=(p.x-course.x)*inversesqrt(1.+course.y*course.y);
    float gloss,flash;
    vec3 reflected=riverSky(vec3(p.x,-4.7,p.y),look,lateral,flowTime,1.,gloss,flash);
    vec3 water=mix(vec3(.024,.069,.079),reflected,gloss);
    water+=sunTint*flash*(.8+6.8*pow(max(0.,1.+look.y),5.));
    colour=mix(colour,water,surface);
  }
  vec3 farAir;
  vec3 air=pathRadiance(d,facing,dusk,sunTint,horizon,farAir);
  vec3 transmission=valleyAir(cameraPosition,line,d,sunDirection.y,dusk);
  vec3 terrain=mix(air,colour,transmission*(1.-.16*pow(facing,15.)));
  float periphery=max(${west}.-p.x,max(${north}.-p.y,p.y-${south}.));
  float end=smoothstep(61000.,${survey.reach}.,periphery);
  gl_FragColor=vec4(mix(terrain,farAir,end),1.);
}
`;

export function outerCountry(l:Radiance,field:THREE.Texture,meadow:THREE.Texture,gravel:THREE.Texture){
  field.flipY=false;field.anisotropy=1;
  field.wrapS=field.wrapT=THREE.ClampToEdgeWrapping;
  const selector=new CountrySelector();
  const material=new THREE.ShaderMaterial({
    name:'Anórien and the vales of Gondor',vertexShader:vertex,fragmentShader:fragment,
    uniforms:{tiles:{value:1},tileList:{value:selector.active},countryDetail:{value:0},
      sunDirection:l.sunDirection,sunTint:l.sunTint,horizon:l.horizon,dusk:l.dusk,
      cloudMap:l.cloudMap,cloudStrength:l.cloudStrength,
      riverLight:l.riverLight,flowTime:l.time,skyMap:l.skyMap,skyAngles:l.skyAngles,cumulusMap:l.cumulusMap,
      country:{value:field},meadow:{value:meadow},gravel:{value:gravel}},
    depthWrite:false,side:THREE.DoubleSide,
  });
  const geometry=countryGeometry();
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name='The outer ridges, Anduin and Emyn Arnen';
  mesh.renderOrder=10002;
  mesh.frustumCulled=false;
  mesh.layers.enable(2);
  mesh.onBeforeRender=(_r,_s,camera)=>{
    selector.update(camera,geometry);
    material.uniforms.tiles.value=selector.divisions;
    material.uniforms.countryDetail.value=selector.detail;
  };
  return mesh;
}
