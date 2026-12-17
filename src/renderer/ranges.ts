import * as THREE from 'three';
import { horizonGLSL } from './depth';
import { cloudSampling } from './clouds';
import relief from '../../assets/source/ephel-duath.json';
import heath from './heath.glsl?raw';
import atmosphere from './atmospheric-path.glsl?raw';
import type { Radiance } from './radiance';

/** Tolkien's c.1948 Rohan/Gondor/Mordor grid. 329 px = 100 map miles
 * on the 1569 px reference in docs/references. The strokes constrain
 * the spine. Heights, spurs and erosion patterns are reconstructed.
 * scripts/ephel.py generates the shared displacement and normal map.
 */
const metre=relief.metresPerSquare/relief.squarePixels;
const [mx,mz]=relief.originPixel;
export const shadowRange=relief.survey.map(([x,y,h])=>[(x-mx)*metre,(y-mz)*metre,h]);

const cells=128,columns=relief.size[0]/cells,rows=relief.size[1]/cells;
const capacity=columns*rows;
const width=relief.step[0]*cells,depth=relief.step[1]*cells;
export const rangeBounds=new THREE.Box3(
  new THREE.Vector3(relief.west,0,relief.north),
  new THREE.Vector3(relief.west+columns*width,4080,relief.north+rows*depth)
);
const steps=[8,4,2,1];
const domains=steps.map(step=>({step,first:0,count:6*(cells/step)**2}));
for(let i=1;i<domains.length;i++)domains[i].first=domains[i-1].first+domains[i-1].count;

/** One repeated tile, drawn on the depth of the sky. Every authorised
 * viewpoint is west of the whole range, so each row is drawn from east
 * to west. Four index spans use the very same grid and end vertices. */
export function rangeGeometry():THREE.InstancedBufferGeometry{
  const stride=cells+1;
  const positions=new Float32Array(stride*stride*3);
  for(let i=0;i<=cells;i++)for(let j=0;j<=cells;j++){
    const index=(i*stride+j)*3;
    positions[index]=(cells-j)*relief.step[0];
    positions[index+2]=i*relief.step[1];
  }
  const indices=new Uint16Array(domains.reduce((s,d)=>s+d.count,0));
  for(const {first,step} of domains){
    let k=first;
    for(let j=0;j<cells;j+=step)for(let i=0;i<cells;i+=step){
      const a=i*stride+j,b=a+stride*step;
      indices[k++]=a;indices[k++]=a+step;indices[k++]=b;
      indices[k++]=b;indices[k++]=a+step;indices[k++]=b+step;
    }
  }
  const g=new THREE.InstancedBufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(positions,3));
  g.setIndex(new THREE.BufferAttribute(indices,1));
  g.computeBoundingBox();
  return g;
}

// The near and far clip distances do not apply to the sky. Use the four
// side planes and a conservative curvature bound, also for oblique mirrors.
export class RangeSelector {
  readonly active=new Int32Array(capacity);
  private clip=new THREE.Matrix4();
  private frustum=new THREE.Frustum();

  update(camera:THREE.Camera,g:THREE.InstancedBufferGeometry):void{
    const eye=camera.matrixWorld.elements,ex=eye[12],ez=eye[14];
    const farEnd=Math.floor((ez-relief.north)/depth);
    this.clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    const side=this.frustum.setFromProjectionMatrix(this.clip,camera.coordinateSystem,camera.reversedDepth).planes;
    let n=0;
    const add=(i:number,j:number)=>{
      const x=relief.west+i*width,z=relief.north+j*depth;
      const dx=ex-x-width/2,dz=ez-z-depth/2;
      const r=Math.hypot(dx,dz),delta=6170;
      if(r>149000+delta)return;
      const low=-((r+delta)**2)/12742000;
      const high=4080-Math.max(0,r-delta)**2/12742000;
      for(let k=0;k<4;k++){
        const p=side[k],v=p.normal;
        if((v.x>=0?x+width:x)*v.x+(v.y>=0?high:low)*v.y+
           (v.z>=0?z+depth:z)*v.z+p.constant<0)return;
      }
      this.active[n++]=i*rows+j;
    };
    for(let i=columns-1;i>=0;i--){
      for(let j=0;j<Math.min(rows,farEnd);j++)add(i,j);
      for(let j=rows-1;j>=Math.max(0,farEnd);j--)add(i,j);
    }
    const f=Math.abs(camera.projectionMatrix.elements[5])*(ex>23500?2.76:ex>15200?1.75:1.);
    const {first,count}=domains[f<2.37?0:f<5.42?1:f<13.6?2:3];
    g.setDrawRange(first,count);
    g.instanceCount=n;
  }
}

const common=`
uniform sampler2D heightField;
const vec2 origin=vec2(${relief.west}.,${relief.north}.);
const vec2 extent=vec2(${width*columns}.,${depth*rows}.);
float levelAt(vec2 st){
  float t=textureLod(heightField,st,0.).r;
  return 4080.*t*t;
}
`;

const vertex=`
${common}
uniform ivec4 activeTiles[${capacity/4}];
varying vec3 line;
varying vec2 st;
void main(){
  int tile=activeTiles[gl_InstanceID/4][gl_InstanceID%4];
  vec2 base=vec2(float(tile/${rows}),float(tile%${rows}))*vec2(${width}.,${depth}.);
  st=(base+position.xz)/extent;
  vec2 p=origin+extent*st;
  // A short underlap with the east edge prevents a daylight slit
  // between the streamed world and this more distant representation.
  float seam=1.-smoothstep(0.,216.,st.x*extent.x);
  line=vec3(p.x-348.*seam,levelAt(st)-196.*seam,p.y)-cameraPosition;
  line.y-=dot(line.xz,line.xz)/12742000.;
  vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*line,1.);
  gl_Position=clip;
  ${horizonGLSL}
}`;

const fragment=`
${common}
${atmosphere}
${heath}
uniform sampler2D meadow,gravel;
${cloudSampling}
varying vec3 line;
varying vec2 st;
uniform vec3 sunDirection,sunTint,horizon;
uniform float dusk;
void main(){
  vec3 look=normalize(line);
  float d=length(line);
  float solar=max(0.,dot(look,sunDirection));
  float band=clamp(log2(max(56.,length(dFdx(look))*d)/83.),0.,2.43);
  vec3 sampleField=textureLod(heightField,st,band).rgb;
  vec2 slope=sampleField.gb*2.-1.;
  vec3 up=vec3(slope.x,sqrt(max(.02,1.-dot(slope,slope))),slope.y);
  float ndl=dot(up,sunDirection);
  float elevation=levelAt(st);
  float ground=line.y+cameraPosition.y;
  float light=1.;
  // Six samples along the solar ray cast relief into its own gullies.
  if(ndl>0.&&d<113000.){
    float stride=123.;
    for(int i=0;i<6;i++){
      float rise=levelAt(st+sunDirection.xz*stride/extent)-elevation;
      light=min(light,smoothstep(-.095,.048,sunDirection.y-rise/stride));
      stride*=1.97;
    }
  }
  vec3 farAir;
  vec3 air=pathRadiance(d,solar,dusk,sunTint,horizon,farAir);
  float woods=(1.-smoothstep(480.,1310.,elevation))*(1.-smoothstep(.28,.8,length(slope)));
  vec3 rock=mix(vec3(.037,.059,.098),vec3(.093,.091,.117),dusk);
  vec3 land=mix(rock,vec3(.036,.059,.046),woods);
  vec3 direct=mix(vec3(.268,.273,.315),vec3(.184,.211,.123),woods);
  light*=sunThroughCloud(line+cameraPosition,sunDirection);
  vec3 mountain=land*(.32+.48*up.y+.18*ndl)+sunTint*direct*max(ndl,0.)*light;
  float join=1.-smoothstep(35370.,50100.,line.x+cameraPosition.x);
  vec2 point=origin+extent*st;
  vec2 dx=dFdx(point),dy=dFdy(point);
  if(join>0.){
    vec3 pasture=hillPasture(point,elevation,meadow,gravel,dx,dy);
    float sunny=max(0.,ndl)*light;
    vec3 hemi=mix(vec3(.215,.275,.389),vec3(.277,.245,.307),dusk);
    float intensity=mix(mix(2.096,1.703,1.-smoothstep(.22,.47,sunDirection.y)),1.646,dusk);
    vec3 local=pasture*(hemi+sunTint*intensity*sunny);
    mountain=mix(mountain,local,join);
  }
  float weight=mix(1.,smoothstep(-540.,1060.,ground),smoothstep(19300.,72400.,d));
  weight*=1.-smoothstep(113000.,149000.,d);
  weight*=1.-smoothstep(102000.,132000.,abs(line.z+cameraPosition.z));
  vec3 transmission=valleyAir(cameraPosition,line,d,sunDirection.y,dusk);
  vec3 terrain=mix(air,mountain,transmission*(1.-.22*pow(solar,15.)));
  gl_FragColor=vec4(mix(farAir,terrain,weight),1.);
}`;

export function easternRange(l:Radiance,field:THREE.Texture,meadow:THREE.Texture,gravel:THREE.Texture){
  field.flipY=false;field.anisotropy=1;
  field.wrapS=field.wrapT=THREE.ClampToEdgeWrapping;
  const selection=new RangeSelector();
  const material=new THREE.ShaderMaterial({
    name:'Ephel Duath · atmospheric horizon',vertexShader:vertex,fragmentShader:fragment,
    uniforms:{cloudMap:l.cloudMap,cloudStrength:l.cloudStrength,
      sunDirection:l.sunDirection,sunTint:l.sunTint,horizon:l.horizon,dusk:l.dusk,
      heightField:{value:field},meadow:{value:meadow},gravel:{value:gravel},activeTiles:{value:selection.active}},
    depthWrite:false,side:THREE.DoubleSide
  });
  const geometry=rangeGeometry();
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name='Ephel Duath beyond Ithilien';
  mesh.renderOrder=10001;
  mesh.frustumCulled=false;
  mesh.layers.enable(2);
  mesh.onBeforeRender=(_r,_s,camera)=>selection.update(camera,geometry);
  return mesh;
}
