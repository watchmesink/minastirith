// The vein structure comes from a cut through the same slab as the
// sculpture. Shift the cut between slabs and between individual columns.
vec2 stoneUV=vec2(mtPoint.x+.63*mtPoint.z,mtPoint.y-.41*mtPoint.z);
// Cuts move the pattern from one slab to the next. Filter using the
// uncut material and a continuous footprint across the corner.
vec2 offcut=vec2(0.);
#ifdef MT_DRESSED
  // On the smooth flanks of the Seventh Gate, veins stop at the
  // inconspicuous joints between the large dressed slabs.
  float alongX=min(abs(mtPoint.x-82.),abs(mtPoint.x-99.));
  float alongZ=abs(abs(mtPoint.z)-14.5);
  vec3 panelWidth=fwidth(mtPoint);
  // The two broad landings continue into the burial houses. Cut each
  // slab separately, keeping seams under the door and the flanking inlay.
  if(mtPoint.x< -372.&&abs(mtPoint.y-151.677)<.012&&abs(mtPoint.z)<26.){
    vec2 span=vec2(1.17333,1.005);
    vec2 plan=(mtPoint.xz+vec2(mtPoint.z<0.?392.:393.,-11.))/span+vec2(.5,0.);
    vec2 slab=floor(plan);
    vec2 joint=.5-abs(fract(plan)-.5);
    vec2 reach=max(panelWidth.xz/span,vec2(.0001));
    vec2 line=(1.-smoothstep(vec2(.0016),.0016+reach,joint))*min(vec2(1.),.004/reach);
    float tone=fract(dot(slab,vec2(.4527,.8926)));
    offcut=slab*1.781;
    diffuseColor.rgb*=(.861+.147*tone)*(1.-.56*max(line.x,line.y));
  }
  if(min(alongX,alongZ)<.024&&mtPoint.x>81.94&&mtPoint.x<99.05&&
     abs(mtPoint.z)<14.53&&mtPoint.y>213.65&&mtPoint.y<227.67){
    vec2 panel=vec2(alongX<alongZ?mtPoint.z:mtPoint.x-90.5,mtPoint.y-218.6);
    panel/=vec2(3.02,1.401);
    panel.x+=.5*mod(floor(panel.y),2.);
    vec2 cut=floor(panel);
    vec2 edge=.5-abs(fract(panel)-.5);
    vec2 blur=max((alongX<alongZ?panelWidth.zy:panelWidth.xy)/vec2(3.02,1.401),vec2(.0001));
    vec2 line=(1.-smoothstep(vec2(.0006),.0006+blur,edge))*min(vec2(1.),.0029/blur);
    float join=max(line.x,line.y);
    offcut=cut*.951;
    float tone=fract(dot(cut,vec2(.3169,.4653)));
    diffuseColor.rgb*=(.888+.091*tone)*(1.-.37*join);
  }
#endif
#ifdef MT_INLAY
  vec2 slab=mtPoint.xz/vec2(1.575,1.26)+vec2(.4,.5);
  vec2 index=floor(slab);
  float variation=fract(dot(index,vec2(.37967,.79231)));
  stoneUV=mtPoint.xz;offcut=index*2.17;
  vec2 seam=.5-abs(fract(slab)-.5);
  vec2 blur=max(fwidth(slab),vec2(.0001));
  vec2 line=(1.-smoothstep(vec2(.0011),.0011+blur,seam))*min(vec2(1.),.003/blur);
  float joint=max(line.x,line.y);
  // Align the winding stems with the bays between successive monoliths.
  vec2 flower=vec2(mtPoint.z,mtPoint.x+21.10);
  vec2 mosaic=flower;
  mosaic.x-=sign(flower.x)*12.6*step(8.3,abs(flower.x));
  vec3 inlay=texture2D(tracery,mosaic/6.30+.5).rgb;
  float figure=1.-smoothstep(3.128,3.148,abs(mosaic.x));
  float role=mix(1.,.76,step(8.3,abs(flower.x)));
  vec3 pattern=mix(vec3(1.),inlay*.89+.11,figure*role);
  diffuseColor.rgb*=pattern*(.973+.057*variation)*(1.-joint*.34);
#endif
#ifdef MT_DARK
  bool onTable=mtPoint.y>290.19&&mtPoint.y<291.01&&distance(mtPoint.xz,vec2(-11.,0.))<.575;
  if(onTable){
    vec3 q=mtPoint-vec3(-11.,290.24,0.);
    // Cut the top and the edge out of the same block.
    stoneUV=vec2(q.x-.32*q.z+.41*q.y,q.z+.32*q.x-.69*q.y)*2.98+vec2(1.32,3.11);
  }
#endif
vec2 grainDx=dFdx(stoneUV),grainDy=dFdy(stoneUV);
stoneUV+=offcut;
float seamTone=textureGrad(calcite,stoneUV*.238,grainDx*.238,grainDy*.238).r;
const vec2 cutAxis=vec2(.773,-.773);
float chip=textureGrad(calcite,stoneUV.yx*cutAxis,grainDx.yx*cutAxis,grainDy.yx*cutAxis).r;
float mineral=mix(seamTone,chip,.26);
float flaw=1.-smoothstep(.20,.59,seamTone);
#ifdef MT_DARK
  diffuseColor.rgb*=.65+.77*chip;
  diffuseColor.rgb+=vec3(.056,.052,.049)*flaw*flaw;
  if(onTable){
    float vein=1.-smoothstep(.17,.562,seamTone);
    diffuseColor.rgb+=vec3(.273,.25,.229)*vein*vein;
    diffuseColor.rgb+=vec3(.016,.015,.021)*chip;
  }
#elif defined MT_VAULT
  diffuseColor.rgb*=.66+.46*mineral;
#else
  diffuseColor.rgb*=vec3(.71,.69,.68)+.41*mineral-.156*flaw;
#endif
