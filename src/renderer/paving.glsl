float radius=length(worldPoint.xz);
float highCourt=(1.-smoothstep(.025,.10,abs(worldPoint.y-213.61)))*(1.-smoothstep(81.,82.,radius));
float wear=smoothstep(.285,.49,patchTone);
float grime=texture2D(weatherMap,worldPoint.zx*.137+worldPoint.y*.11).g;
float broken=texture2D(weatherMap,worldPoint.xz*.61).g;
float dirt=1.-smoothstep(.286,.47,.46*patchTone+.38*grime+.16*broken);
float stones=.71*grime+.29*broken;
float edgeDirt=0.;
float rut=0.,borderStone=0.,hoofDust=0.,splashDirt=0.;
vec2 edging=vec2(0.);
vec3 coping=vec3(0.);
vec2 roadDx=dFdx(worldPoint.xz),roadDy=dFdy(worldPoint.xz);
float outside=step(326.,radius)*(1.-smoothstep(36.,90.,worldPoint.y));
// Beyond the square the surface is made of dusty setts. Once individual
// faces no longer resolve, the relief and dried mud still scatter light.
// Keep the integration tied to a pixel's footprint at every focal length.
float apron=smoothstep(371.,457.,radius);
float roadDust=0.;
float stoneFilter=outside*smoothstep(.094,.782,length(abs(roadDx)+abs(roadDy)));
if(outside>.0){
  const mat2 trace=mat2(.019,.007,-.009,.013);
  vec2 ground=textureGrad(weatherMap,worldPoint.xz*trace,roadDx*trace,roadDy*trace).rg;
  roadDust=apron*clamp(.431+.73*ground.x+.49*(ground.y-.5)-.36*stones,.203,.939);
  // Lay out the pairs of tracks on the smoothed paths of the wains.
  // Read distance perpendicular to the road on both of its bends.
  float z=worldPoint.z;
  float grade=.5*(northRoadX(z+1.)-northRoadX(z-1.));
  float x=abs(worldPoint.x-northRoadX(z))*inversesqrt(1.+grade*grade);
  float lateral=abs(x-2.42);
  float gate=smoothstep(21.,40.,abs(z));
  float wheel=abs(lateral-MT_HALF_GAUGE+.17*(grime-.4));
  rut=(1.-smoothstep(.059,.29,wheel))*gate;
  float along=worldPoint.x;
  float slope=.5*(eastRoadZ(along+1.)-eastRoadZ(along-1.));
  float tilt=inversesqrt(1.+slope*slope);
  vec2 longitudinal=vec2(1.,slope)*tilt;
  vec2 across=vec2(-longitudinal.y,longitudinal.x);
  float side=z-eastRoadZ(along);
  float east=abs(side);
  float drift=.104*sin(.196*along+.23*side)+.041*sin(.496*along-2.14*sign(side));
  float centre=1.472+.98*smoothstep(319.,369.,along);
  float cart=abs(abs(east*tilt-centre+drift)-MT_HALF_GAUGE);
  float run=smoothstep(303.,322.,along)*(1.-smoothstep(6.43,7.16,east));
  float broad=run*(1.-smoothstep(.092,.436+.224*grime,cart));
  float polished=run*(1.-smoothstep(.018,.131+.175*broken,cart));
  float footprint=max(.00001,length(abs(roadDx)+abs(roadDy)));
  float resolved=1.-smoothstep(.17,.91,footprint);
  float tracks=mix(.59*broad,.37*broad+.63*polished,resolved);
  rut=max(rut,tracks*(.313+.61*wear+.23*stones));
  float scuff=1.-smoothstep(.16,1.08,abs(east*tilt-centre+.31*drift));
  hoofDust=run*scuff*(1.-.682*tracks)*(.202+.342*broken+.56*dirt);
  edgeDirt=gate*smoothstep(3.37,5.12,x)*(1.-smoothstep(5.12,5.3,x));
  edgeDirt=max(edgeDirt,smoothstep(366.,412.,along)*smoothstep(3.81,5.9,east));
  edgeDirt*=1.-smoothstep(6.5,8.,min(x,east));
  // An edge course of longer coping stones restrains the small setts.
  // Filter the joints before a stone shrinks below a single pixel.
  float verge=abs(east-6.744);
  borderStone=smoothstep(369.,374.,along)*step(along,22700.)*
    (1.-smoothstep(.207,.23+.24*footprint,verge))*(1.-smoothstep(.14,.83,footprint));
  if(borderStone>.001){
    vec2 bedUV=worldPoint.xz;
    float flake=textureGrad(weatherMap,bedUV*.349,roadDx*.349,roadDy*.349).g;
    float sand=textureGrad(weatherMap,bedUV*1.57,roadDx*1.57,roadDy*1.57).r;
    float chain=4.*vMapUv.x/1.186+step(0.,side)*.593+.029*(flake-.43);
    float cuts=abs(fract(chain)-.5);
    float sideGap=.236-verge-.027*(.44-sand);
    float endGap=.5-cuts;
    float joint=min(sideGap,1.186*endGap)-max(.0,.44-flake)*.121;
    float grain=fract(37.19*fract((floor(chain)+17.)*.737623));
    float contact=(1.-smoothstep(.005,.014+footprint*.63,joint))*min(1.,.026/footprint);
    float tint=.26+.76*grain+.31*wear+.54*grime;
    float mottling=clamp(1.+2.65*(flake-.39)+1.137*(sand-.418),.28,1.86);
    coping=vec3(.175,.152,.111)*tint*mottling*(1.-contact*.78);
    coping*=1.-.33*(1.-smoothstep(.018,.064,joint));
    edging=across*sign(side)*sign(east-6.744)*(1.-smoothstep(.004,.033+footprint,sideGap));
    edging+=longitudinal*sign(fract(chain)-.5)*(1.-smoothstep(.006,.026+footprint,endGap));
    edging*=min(1.,.052/footprint);
    edging+=vec2(.427*(sand-flake),.38*(flake-.39));
  }
  // A damp foot follows the edge posts where the paving meets the steps.
  if(along>332.&&along<371.&&abs(worldPoint.y-.035)<.065){
    float end=min(abs(abs(z)-6.8),min(abs(abs(z)-12.),abs(abs(z)-25.54)));
    float separation=min(abs(along-334.),min(abs(along-344.65),abs(along-367.2)));
    float base=min(length(vec2(along-368.54,end))-.386,length(vec2(separation,abs(z)-25.51))-.337);
    splashDirt=1.-smoothstep(.015,.38+.39*grime,base);
    splashDirt=max(splashDirt,(1.-smoothstep(.08,.82,abs(abs(z)-25.94)))*.59);
  }
}else if(radius<319.&&worldPoint.y<201.){
  // Radius and half-width of the paved ways in circles.street_radius.
  float k=clamp(floor((worldPoint.y+.2)/35.56),0.,5.);
  vec2 lane=k<.5?vec2(262.4,6.2):k<1.5?vec2(227.,4.8):k<2.5?vec2(197.,3.8):
            k<3.5?vec2(170.5,3.3):k<4.5?vec2(146.,2.8):vec2(110.,5.);
  if(k<.5&&radius>280.1)lane=vec2(297.8,5.);
  if(k>4.5&&worldPoint.x>95.){
    float z=110.*worldPoint.z/max(1.,radius);
    lane.x+=2.76*smoothstep(6.,30.,z)*(1.-smoothstep(32.,44.2,z));
  }
  // Water collects on the road side of the kerb. The raised edge
  // shields the dry market apron from the wheel track and the gutter.
  float gutter=abs(radius-lane.x)-lane.y+.58;
  edgeDirt=(1.-smoothstep(.077,.423+.654*dirt,abs(gutter)))*(1.-smoothstep(.032,.216,gutter));
  edgeDirt*=1.-smoothstep(.17,.35,abs(worldPoint.y-k*35.56));
}
float splash=highCourt*(1.-smoothstep(3.76,5.38,length(worldPoint.xz-vec2(42.,0.))));
float bucket=length(worldPoint.xz-vec2(162.665,121.111));
splash+=(1.-smoothstep(1.32,1.93+.86*dirt,bucket))*(1.-smoothstep(.018,.16,abs(worldPoint.y-71.104)));
float moisture=(1.-highCourt)*smoothstep(.54,.965,dirt+.256*edgeDirt)*(.19+.579*edgeDirt);
float dampSetts=min(1.,splash+moisture+.423*rut+.211*splashDirt);
dampSetts*=1.-.68*borderStone;
vec3 wornWay=mix(vec3(.68,.626,.535),vec3(1.13,1.117,1.10),wear);
wornWay*=mix(vec3(1.),vec3(.464,.405,.31),(.37*dirt+.59*edgeDirt)*(.69+.48*stones));
wornWay*=1.+rut*(.36+stones*.18);
diffuseColor.rgb*=mix(wornWay,vec3(1.42,1.55,1.77)*(.92+.11*wear),highCourt);
diffuseColor.rgb*=1.-dampSetts*.18;
diffuseColor.rgb*=mix(vec3(1.),vec3(.729,.628,.481),hoofDust);
diffuseColor.rgb*=1.-.52*splashDirt;
diffuseColor.rgb*=mix(vec3(1.),vec3(.69,.626,.556),roadDust*(.5+.64*edgeDirt));
diffuseColor.rgb=mix(diffuseColor.rgb,coping,borderStone);

// Large, well-kept flags in the Court of the Fountain. The joints on
// the battlement are more exposed and chipped. Work in metres so the
// scale is unchanged across the seams of the different paving meshes.
float crown=step(81.92,worldPoint.x)*(1.-smoothstep(.023,.081,abs(worldPoint.y-213.43)));
float walk=(1.-smoothstep(.02,.065,abs(worldPoint.y-228.244)))*step(82.,worldPoint.x)*
  step(worldPoint.x,99.)*step(abs(worldPoint.z),14.5);
crown=max(crown,walk);
float flagstone=max(highCourt,crown);
vec2 eased=vec2(0.);
// Derivatives must be valid even in a quad that crosses the entrance
// from the pier into the court. Reuse the gradients of the street.
float sward=length((worldPoint.xz-vec2(38.5,0.))/vec2(11.42,8.39));
float stroke=max(.0001,fwidth(sward)*9.2);
if(flagstone>.001){
  vec2 plan=worldPoint.xz;
  vec2 pixel=max(abs(roadDx)+abs(roadDy),vec2(.0001));
  vec2 slab=mix(vec2(1.843,1.297),vec2(1.513,1.029),crown);
  vec2 st=plan/slab+vec2(.28,.50);
  st.x+=.5*mod(floor(st.y),2.);
  vec2 cell=floor(st);
  vec2 id=fract(cell*vec2(.75487767,.56984029)+.139);
  id+=dot(id,id.yx+24.19);
  float shade=fract(id.x*id.y);
  vec2 q=fract(st)-.5;
  float nick=(.43-broken)*.021+max(.0,.32-stones)*.081;
  vec2 edge=(.5-abs(q))*slab-nick;
  vec2 seam=(1.-smoothstep(vec2(.0033),.006+pixel*.74,edge))*min(vec2(1.),.015/pixel);
  float joint=max(seam.x,seam.y);
  eased=sign(q)*(1.-smoothstep(vec2(.004),.024+pixel,edge))*min(vec2(1.),.024/pixel);
  // Slightly different cuts from one bed. Keep the white field continuous
  // under the arches, with a darker edging around the single lawn.
  const mat2 bed=mat2(.235,.443,-.376,.193);
  vec3 inclusion=textureGrad(weatherMap,plan*bed+.70*id,roadDx*bed,roadDy*bed).rgb;
  float calcite=inclusion.r*.39+grime*.23+broken*.18+patchTone*.2;
  calcite*=1.-.28*smoothstep(.54,.73,grime+.44*(inclusion.g-patchTone));
  float occlusion=1.-joint*(.61+.151*crown);
  float patina=(.594+.327*calcite+.129*shade+.12*wear+.071*inclusion.g);
  vec3 flag=vec3(.703,.681,.625)*patina*occlusion;
  flag*=mix(vec3(.961,.983,1.015),vec3(1.028,1.,.956),shade);
  flag*=1.-(.063+.13*dirt)*crown;
  vec2 garden=(plan-vec2(38.5,0.))/vec2(1.063,.926);
  float distanceToTree=length(garden);
  vec2 ds=vec2(abs(sward-1.239)*9.2,abs(sward-1.451)*9.2);
  vec2 dots=(1.-smoothstep(vec2(.076,.117),vec2(.114,.169)+stroke,ds));
  dots*=min(vec2(1.),vec2(.21,.31)/stroke);
  float border=clamp(dots.x+dots.y,0.,1.);
  float band=1.-smoothstep(.668,.781+stroke,abs(sward-1.345)*9.2);
  float lobes=atan(garden.y,garden.x)*32.;
  float scroll=abs(sward-1.345)*9.2;
  float curl=abs(scroll-.57*abs(sin(lobes))*(.89+.11*cos(lobes*2.)));
  float loop=(1.-smoothstep(.047,.084+stroke,curl))*min(1.,.117/stroke);
  float rim=1.-smoothstep(.112,.157+stroke,abs(distanceToTree-19.28));
  const float halfWay=5.22;
  float sides=abs(abs(plan.y)-halfWay);
  float way=1.-smoothstep(.116,.161+pixel.y,sides);
  way*=(1.-walk)*step(0.,plan.x)*smoothstep(19.18,19.42,distanceToTree)*min(1.,.33/pixel.y);
  float outline=max(border,rim*min(1.,.31/stroke)*.67);
  float line=clamp(max(outline,way)+.326*band,0.,1.);
  // The postern path joins the south edge of the axial walk. Lay one
  // course of dark stone where its bands meet the existing inlay.
  vec3 inlay=mix(vec3(1.),vec3(.31,.408,.454),line);
  if(plan.y>=halfWay)inlay=min(inlay,vColor.rgb);
  flag*=inlay;
  flag=mix(flag,vec3(.162,.18,.191)*occlusion,loop*band*.78);
  diffuseColor.rgb=mix(diffuseColor.rgb,flag,flagstone);
}

// World-space sections cut from the rendered buildings. Do not project
// a street onto a sill, a bridge or the roof of the great stone pier.
float level=clamp(floor((worldPoint.y+.6)/35.56),0.,6.);
float grade=worldPoint.y-level*35.56-.25*step(5.5,level);
float floorWeight=(1.-smoothstep(.123,.376,abs(grade)))*(1.-smoothstep(317.,321.,radius))*(1.-crown);
vec2 walkUv=.5+vec2(worldPoint.x,-worldPoint.z)/665.6;
vec3 contact=texture2D(streets,walkUv).rgb*floorWeight;
float grit=smoothstep(.23,.68,.57*broken+.43*stones);
float track=contact.b*(.71+.38*grit)*(1.-.53*highCourt);
float plinth=contact.r*(.74+.36*dirt+.24*(1.-grit));
float mud=contact.g*(.49+.32*dirt+.29*(1.-grit))*(1.-track*.68);
mud*=1.-.49*highCourt;
diffuseColor.rgb*=mix(vec3(1.),vec3(.643,.647,.513),mud);
diffuseColor.rgb*=1.-.534*plinth;
diffuseColor.rgb*=1.+track*vec3(.228,.171,.136);
dampSetts=clamp(dampSetts+.115*track+.267*mud+.176*plinth,0.,1.);
