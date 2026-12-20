// The same metre-space projection crosses the stitched terrain meshes,
// the rock keel and the slopes below Rath Dínen.
varying vec3 vLandPosition;
varying vec3 vLandNormal;
uniform sampler2D cragMap, cragNormal, shelfMap, shelfNormal, screeMap, screeNormal;
uniform sampler2D slopeLight;
float glenSky=1., escarpment=0.;
vec3 woodLight=vec3(1.);
float northWood=0.;

// A 2×2 derivative group may straddle meadow and rock. Define the
// texture footprint before that choice, then skip the expensive sampling
// on meadow fragments. Implicit texture gradients inside the branch can
// give a different mip on successive frames of the same camera.
struct RockUV {vec3 st;vec3 dx;vec3 dy;};
vec3 crossGrain(vec3 p){
  return vec3(.8*p.x-.6*p.z,p.y*.92,.6*p.x+.8*p.z)*.417;
}
// In metres, the same plane used for the broken beds in the mountain
// survey and for the rock under the Silent Street.
const vec2 dip=vec2(.21,.53);
vec3 wornBed(vec3 p){
  return vec3(p.x,(p.y+dot(p.xz,dip)),p.z)/vec3(7.1,6.9,7.9);
}
vec2 fallen(vec2 p){
  return mat2(.53,.848,-.848,.53)*p/119.;
}
vec3 triplanar(sampler2D tex,RockUV p,vec3 w) {
  return textureGrad(tex,p.st.zy,p.dx.zy,p.dy.zy).rgb*w.x
        +textureGrad(tex,p.st.xz,p.dx.xz,p.dy.xz).rgb*w.y
        +textureGrad(tex,p.st.xy,p.dx.xy,p.dy.xy).rgb*w.z;
}
vec3 gradient(sampler2D tex,RockUV p,vec3 w){
  vec2 x=textureGrad(tex,p.st.zy,p.dx.zy,p.dy.zy).xy*2.-1.;
  vec2 y=textureGrad(tex,p.st.xz,p.dx.xz,p.dy.xz).xy*2.-1.;
  vec2 z=textureGrad(tex,p.st.xy,p.dx.xy,p.dy.xy).xy*2.-1.;
  return vec3(0.,x.y,x.x)*w.x+vec3(y.x,0.,y.y)*w.y+vec3(z,0.)*w.z;
}

#ifndef MT_ROCK_ONLY
uniform sampler2D grassMap, grassNormal, trailMap, trailNormal, woodsMap;
vec3 agriculture(vec3 p,float range,float variation,float riverLip,out vec3 perturb) {
  vec2 point=p.xz;
  vec2 bend=vec2(undulation(point/491.),undulation(point.yx/358.+1.6));
  vec2 dimensions;
  vec2 block=farmPlot(point,dimensions);
  vec2 tile=floor(block), uv=fract(block);
  float seed=hashField(tile);
  vec2 margins=min(uv,1.-uv)*dimensions;
  float hedgerow=min(margins.x,margins.y);
  float scrub=undulation(point/15.)+.5*undulation(point/2.71);
  float edge=1.-smoothstep(.19,1.1+3.9*scrub,hedgerow);
  float trackway=(1.-smoothstep(.22,1.74,abs(hedgerow-4.34)))*smoothstep(.35,.5,seed);
  float plow=(seed<.24?block.x*168.:block.y*68.);
  float cut=sin(plow)*.085*(1.-smoothstep(.2,2.4,fwidth(plow)));
  vec3 wheat=mix(vec3(.33,.295,.126),vec3(.235,.171,.077),seed);
  vec3 crop=mix(vec3(.045,.091,.028),vec3(.204,.252,.087),seed);
  crop=mix(crop,wheat,smoothstep(.56,.76,seed));
  crop=mix(crop,vec3(.178,.115,.066),smoothstep(.91,.94,seed));
  crop*=.87+cut+.21*undulation(point/124.);
  float soilVariation=.43*undulation(point/64.)+.37*undulation(point/23.)+.2*undulation(point/5.);
  float swale=smoothstep(.2,.87,soilVariation+.17*(variation-.4));
  // Broken rows of winter cereal and fallow grass. A second oblique
  // sample holds detail when the individual stems are subpixel.
  vec2 strip=mat2(.891,-.454,.454,.891)*point+4.6*bend;
  vec3 stubble=texture2D(grassMap,strip/59.+.005*point).rgb;
  float grain=dot(stubble,vec3(.29,.48,.23));
  float striping=(seed<.27?strip.y:strip.x)*.278+1.31*bend.x;
  float row=.5+.5*sin(striping);
  row=mix(row,.5,smoothstep(.65,2.4,fwidth(striping)));
  crop*=mix(.59,1.28,swale)*(.664+.16*row+clamp(grain*1.61,.039,.48));
  crop=mix(crop,vec3(.028,.054,.018),smoothstep(.70,.94,scrub+.14*soilVariation)*.47);
  // Crop strips run along an edge of their own allotment. Leave room
  // for a turning headland and interrupt the furrows at the field gate.
  float lightSeed=hashField(tile+vec2(71.,-22.));
  float crosswise=step(.724,lightSeed);
  vec2 beds=mix(uv.yx*dimensions.yx,uv*dimensions,crosswise);
  vec2 plotSize=mix(dimensions.yx,dimensions,crosswise);
  float stripe=beds.x+2.1*(bend.x-.44)+1.8*(soilVariation-.5);
  float span=mix(15.31,28.32,hashField(tile-73.3));
  float course=stripe/span+seed;
  float bed=floor(course);
  float bedTint=hashField(tile-vec2(9.,51.)*bed);
  float footprint=max(length(dFdx(point)),length(dFdy(point)));
  float headland=smoothstep(4.,13.,hedgerow+2.13*soilVariation);
  float clarity=1.-smoothstep(.29,.84,fwidth(course));
  float strips=headland*clarity*(1.-smoothstep(.47,.77,lightSeed));
  float channel=(.5-abs(fract(course)-.5))*span;
  float width=.26+.31*swale;
  float trench=(1.-smoothstep(.17,width+footprint*.58,channel))*min(1.,1.36/max(.1,footprint));
  float seedling=course*6.28318*(seed>.71?8.:6.);
  float ribs=sin(seedling)*(1.-smoothstep(.76,3.64,fwidth(seedling)));
  float straw=1.-.17*trench+.061*ribs;
  crop*=mix(1.,straw*(.674+.617*bedTint),strips);
  // Adjacent strips lie fallow in a few of the larger plots.
  float rest=step(.782,bedTint)*step(.312,seed)*step(seed,.94);
  vec3 clay=vec3(.126,.089,.051)*(.57+swale*.72+.87*grain);
  crop=mix(crop,clay,.81*strips*rest);

  // Surface moisture was routed over a survey of the same hills. Fade
  // the outer 350 m of the chart. Each texel covers a 5 m square.
  vec2 land=vec2(point.x+2816.,4864.-point.y)/10240.;
  float within=1.-smoothstep(.466,.491,max(abs(land.x-.5),abs(land.y-.5)));
  vec2 rootUV=vec2(.5,0.)+clamp(land,.006,.994)*vec2(.5,1.);
  vec3 survey=texture2D(woodsMap,rootUV,-.28).rgb;
  float moist=mix(.375,survey.b,within);
  float hollow=smoothstep(.29,.83,moist+.28*(soilVariation-.5));
  float crest=1.-smoothstep(.053,.342,moist);
  crop=mix(crop,crop*vec3(.374,.657,.489),.91*hollow);
  crop*=1.+.326*crest;

  // A chalky cart track follows a subset of the cultivated edges.
  float drive=mix(beds.x,beds.y,step(.472,hashField(tile-337.47)));
  float lane=abs(drive-4.85-.72*(swale-.5));
  float carts=(1.-smoothstep(.684,2.054+.651*footprint,lane))*
               min(1.,3.89/max(footprint,.25))*step(.739,hashField(tile+83.32));
  float rutting=(1.-smoothstep(.13,.54+footprint*.5,abs(lane-.87)))*min(1.,.67/max(footprint,.25));
  crop=mix(crop,vec3(.316,.252,.168)*(.81+.52*swale+.27*rutting),carts*.742);
  float edgeGap=smoothstep(3.,11.,abs(beds.y-plotSize.y*(.17+.61*seed)));
  float fieldRim=(1.-smoothstep(.4,3.44+2.4*soilVariation+footprint*.53,hedgerow))*min(1.,5.1/max(.25,footprint));
  float hedgeDepth=mix(.29,.927,edgeGap)*(.79+.21*scrub);
  crop=mix(crop,vec3(.024,.048,.013)*(.41+scrub),min(1.,max(fieldRim,.89*edge)*hedgeDepth*1.21));
  crop=mix(crop,vec3(.214,.176,.088),trackway*.29);

  // Low thorn and grass banks throw a short shadow across the verge.
  // The field boundary remains in register with fields.plot_point.
  float bShadow=(1.-smoothstep(1.117,5.773,hedgerow))*(.57+.71*scrub);
  crop*=1.-.166*bShadow*edgeGap;
  vec2 lanes=sin(vec2(3.14159,6.28318)*channel/span);
  crop*=1.+(.084*lanes.x+.047*lanes.y)*strips;
  float centre=riverCentre(point.y);
  float nearFields=smoothstep(361.,436.,length(point)+23.*(soilVariation-.4));
  float regional=max(smoothstep(436.,858.,point.x),
    nearFields*smoothstep(-328.,-84.,point.x)*(1.-smoothstep(730.,1050.,abs(point.y))));
  float region=regional*smoothstep(370.,1640.,centre-point.x);
  region*=(1.-smoothstep(4670.,5420.,point.y))*smoothstep(-15700.,-12700.,point.y);
  region*=1.-smoothstep(24.,126.,p.y);
  vec2 meadowWarp=12.*vec2(undulation(point/61.),undulation(point.yx/73.+1.46));
  float fleck=texture2D(screeMap,(point+meadowWarp+19.*bend)/112.).r;
  fleck+=.59*texture2D(screeMap,mat2(.67,-.742,.742,.67)*(point+meadowWarp)/41.).g-.059;
  float growth=variation*.5+undulation(point/46.)*.22+undulation(point/8.5)*.12+fleck*.42;
  vec3 grass=mix(vec3(.044,.071,.028),vec3(.267,.243,.086),smoothstep(.17,.82,growth));
  grass*=.72+clamp(grain*1.8,.04,.53);
  grass*=1.-.338*within*hollow;
  grass=mix(grass,crop,region);
  grass*=mix(.59,1.16,smoothstep(.018,.39,fleck+.15*soilVariation));
  grass*=mix(.74,1.09,smoothstep(.21,.73,scrub));
  float close=1.-smoothstep(145.,684.,range);
  // At grazing angles the visible surface becomes the tops of the
  // grasses. Match the distant sward to the last ring of geometry.
  float swath=undulation(point*.136)*.5+.5*undulation(point*.63);
  vec3 velvet=mix(vec3(.067,.113,.031),vec3(.305,.271,.121),smoothstep(.16,.87,swath));
  float skim=1.-smoothstep(.084,.35,abs(cameraPosition.y-p.y)/max(.1,range));
  float distantTufts=skim*(1.-smoothstep(208.,642.,range));
  float carpet=mix(1.-smoothstep(67.,248.,range),1.-smoothstep(94.,449.,range),skim);
  grass=mix(grass,velvet,carpet*.74);
  // Drier clumps and exposed earth on the trampled meadow below the
  // first wall. Break up the middle scale in the uphill direction and
  // leave finer stems under the near blades.
  float radius=length(point);
  float apron=smoothstep(306.,326.,radius)*(1.-smoothstep(421.,654.,radius))*(1.-region*.889);
  vec2 windrow=mat2(.68,.733,-.733,.68)*(point+meadowWarp*2.31)+6.47*bend;
  vec2 harvest=windrow/vec2(42.,21.);
  float ripples=undulation(harvest)*.46+undulation(harvest*1.94+14.)*.31+.23*swath;
  float mottled=texture2D(grassMap,harvest,-.79).g;
  float scuffs=texture2D(screeMap,(windrow+11.*meadowWarp)/89.,-.72).r;
  float stook=.39*ripples+.49*soilVariation+.19*fleck+.34*scuffs;
  vec3 dryMeadow=mix(vec3(.038,.068,.019),vec3(.225,.204,.073),smoothstep(.269,.758,stook));
  dryMeadow*=clamp(.107+3.68*mottled+1.07*grain+.74*scuffs,.43,1.87);
  grass=mix(grass,dryMeadow,apron*(.324+.376*(1.-carpet)));
  float stripCut=(.58+.83*swath)*(.786+.241*smoothstep(.18,.68,ripples));
  grass*=mix(1.,stripCut,apron);
  // Leave a grassy headland and worn steps between the rows of fruit
  // trees. Fade subpixel detail before it starts to shimmer in motion.
  if(radius<632.){
    vec2 g=orchardPoint(point);
    vec2 spacing=orchardRows();
    vec2 margin=abs(g)-vec2(4.,3.)*spacing;
    float perimeter=max(margin.x,margin.y);
    float disturbance=1.85*(ripples-.46)+1.15*(swale-.5);
    vec2 between=fract((g+.47*disturbance)/spacing+.5)-.5;
    float rowPath=abs(between.y)*spacing.y;
    float swathe=(1.-smoothstep(.45,1.65+.33*footprint,abs(rowPath-1.48)));
    swathe*=min(1.,1.55/max(.11,footprint));
    float plot=1.-smoothstep(-1.7,3.31+.49*footprint,perimeter+disturbance);
    float border=1.-smoothstep(.53,2.01+.63*footprint,abs(perimeter-1.85+.66*disturbance));
    border*=min(1.,3.24/max(.11,footprint));
    float beneath=smoothstep(1.57,6.5,rowPath);
    vec3 mulch=vec3(.069,.084,.026)*(.35+.79*scrub+.5*swale+.99*mottled);
    vec3 orchardFloor=mix(mulch,dryMeadow*1.04,.81-.53*beneath);
    orchardFloor*=1.+swathe*(.25+.167*swale);
    grass=mix(grass,orchardFloor,plot*.675);
    grass=mix(grass,mulch*.627,border*(.475+.293*ripples));
  }
  // Aerial views of the cultivated foothill. Wind presses bent grasses
  // into irregular strips. Use the original blade scan in two directions,
  // filtering by the ground area of one fragment. A single scale of turf
  // tends to average to a uniform colour just above the land.
  float hillside=(1.-smoothstep(50.,181.,p.y))*(1.-smoothstep(1047.,3070.,range));
  float visible=smoothstep(12.,66.,range)*hillside;
  vec2 tuft=mat2(.802,.597,-.597,.802)*(point+.377*meadowWarp)+2.1*bend;
  vec2 heads=tuft/vec2(89.,27.),leaves=(tuft.yx*.384+strip*.72)/vec2(17.,57.);
  vec2 headDx=dFdx(heads)*exp2(-.817),headDy=dFdy(heads)*exp2(-.817);
  vec2 leafDx=dFdx(leaves)*exp2(-.487),leafDy=dFdy(leaves)*exp2(-.487);
  if(visible>0.){
    vec2 sap=textureGrad(grassMap,heads,headDx,headDy).rg;
    vec3 herbs=textureGrad(grassMap,leaves,leafDx,leafDy).rgb;
    float tops=clamp((.51*sap.y+.49*herbs.g-.232)*4.36,-.44,.43);
    float stalks=(smoothstep(.06,.154,scuffs)-.371)*.49;
    float sheet=clamp(.71+1.36*(swale-.54)+.64*(scrub-.6),.34,1.);
    float blades=(.94*tops+.71*stalks+.193*(grain-.19))*sheet;
    float fallow=1.-smoothstep(.31,.49,.56*swale+.44*ripples-.22*blades);
    vec3 thatch=mix(vec3(.082,.078,.033),vec3(.291,.242,.138),.45+.42*swale+.416*tops);
    float slopeTop=smoothstep(.092,.44,abs(cameraPosition.y-p.y)/max(.1,range));
    float dried=apron*.389+(.21+.149*(1.-region))*fallow;
    grass=mix(grass,thatch,visible*dried*(.32+.62*slopeTop));
    grass*=1.+visible*blades*(.78+.58*slopeTop);
  }
  // A shallow ray sees a succession of sunlit heads and dark roots.
  // Retain that contrast in the largely unresolved distant crop.
  vec2 cutUV=mat2(.826,.564,-.564,.826)*point+2.16*bend;
  vec3 hay=texture2D(grassMap,cutUV/28.,-1.34).rgb;
  grass*=mix(vec3(1.),clamp(hay*vec3(3.07,3.64,5.03)+.37,.49,1.86),.71*distantTufts);
  grass*=1.+distantTufts*(.14+.36*swath);
  vec3 soil=texture2D(grassMap,point/5.4).rgb;
  vec2 micro=texture2D(grassNormal,point/5.4).xy*2.-1.;
  grass*=mix(vec3(1.),soil*vec3(2.56,3.83,5.73)+.21,.77*close);
  // Trampled verge, fluvial shingle and exposed soil at low water.
  float bank=abs(point.x-centre)/riverScale(point.y);
  float sand=(1.-smoothstep(190.,242.,bank+fleck*18.+variation*22.));
  sand=max(sand,(1.-smoothstep(-4.61,-2.51,p.y))*(1.-smoothstep(240.,405.,bank)));
  sand=max(sand,riverLip);
  float farm=point.x-375.;
  float tangent=.64+20./76.*cos(farm/76.)+6.7/23.*cos(farm/23.);
  float across=(point.y-(.64*farm+20.*sin(farm/76.)+6.7*sin(farm/23.)))*inversesqrt(1.+tangent*tangent);
  float way=abs(across);
  float irregularity=undulation(point*1.6)+.36*soil.g+.16*undulation(point*6.13);
  float verge=smoothstep(370.,405.,point.x)*(1.-smoothstep(1280.,1520.,point.x));
  float path=(1.-smoothstep(1.16,2.29,way+.69*(irregularity-.53)))*verge;
  float drift=.052*sin(point.x*.72)+.017*sin(point.x*1.63)+.021*cos(.154*point.x);
  float treadCentre=abs(across+drift)-MT_HALF_GAUGE;
  float useTrack=.52+.24*sin(point.x*.334+across*.71)+.122*cos(point.x*.615-across)
                 +.101*sin(.085*point.x)+.056*sin(2.7*point.x+across*4.);
  float rut=(1.-smoothstep(.12,.46,abs(treadCentre+.076*(irregularity-.49))))*path*(.76+.34*useTrack);
  path*=.68+.32*smoothstep(.07,.6,useTrack+irregularity*.24);
  float line=(1.-smoothstep(.12,.66,way+.31*(irregularity-.55)))*path;
  path*=1.-line*clamp(.27+.69*irregularity,0.,1.);
  float road=abs(point.y-eastRoadZ(point.x));
  float track=(1.-smoothstep(6.1,11.+fleck*9.,road))*step(327.,point.x)*(1.-smoothstep(22000.,22700.,point.x));
  float worn=1.-smoothstep(315.,364.,length(point)+variation*16.);
  vec2 wheelUV=(point+1.2*bend)/5.4;
  vec3 gravel=texture2D(trailMap,wheelUV).rgb;
  vec2 tread=texture2D(trailNormal,wheelUV).xy*2.-1.;
  vec3 pebbles=texture2D(screeMap,point/5.6).rgb;
  vec3 shore=mix(vec3(.122,.121,.116),vec3(.259,.23,.194),smoothstep(-4.72,-3.48,p.y));
  shore*=mix(vec3(1.),.37+pebbles*vec3(4.37,5.12,7.6),close);
  shore+=.041*gravel;
  shore*=mix(vec3(1.),vec3(.56,.60,.52)*(.71+.69*irregularity),riverLip);
  vec3 earth=mix(gravel*vec3(.85,.97,1.05),shore,sand);
  grass=mix(grass,earth,max(sand,max(track,worn*.73)));
  vec3 trackBed=mix(gravel*vec3(1.34,1.31,1.22),pebbles*vec3(1.16,1.14,1.25),.35);
  float dirt=.56+.58*undulation(vec2(point.x*.27,across*1.9))+.22*texture2D(trailMap,point*.679).r;
  vec3 chalk=mix(vec3(.64,.61,.62),vec3(1.13,1.06,.98),smoothstep(.31,.77,irregularity));
  vec3 trackSoil=trackBed*(1.04+.46*irregularity-.456*rut)*dirt*chalk;
  // Wheel rims pack the clay, smoothing the larger aggregate in the
  // tread and leaving a finer striation in the direction of travel.
  vec2 laneDx=dFdx(point),laneDy=dFdy(point);
  float laneDetail=path*(1.-smoothstep(26.,91.,range));
  if(laneDetail>.001){
    vec2 driftNormal=vec2(-tangent,1.)*inversesqrt(1.+tangent*tangent);
    vec3 clay=textureGrad(trailMap,point*.746,laneDx*.746,laneDy*.746).rgb;
    vec2 grains=textureGrad(trailNormal,point*.746,laneDx*.746,laneDy*.746).xy*2.-1.;
    float print=abs(treadCentre+.014*grains.x+.007*tread.y);
    float pressure=(1.-smoothstep(.049,.113,print))*(.39+.47*useTrack);
    float chip=dot(clay,vec3(1.55,1.57,1.71));
    float fractured=smoothstep(.32,.99,irregularity+.22*chip);
    vec3 grit=mix(vec3(.43,.355,.31),vec3(.97,.88,.95),fractured);
    vec3 gravelly=mix(trackBed,clay*1.31,.45)*dirt*grit;
    vec3 ochre=.88*vec3(.191,.108,.073)*(.68+.58*chip);
    vec3 clayBed=mix(gravelly,mix(ochre,clay*vec3(1.01,.91,1.04),.35),.8*rut);
    float groove=treadCentre+.012*grains.x+.007*tread.y;
    float band=(1.-smoothstep(.083,.152,abs(groove)))*(1.-smoothstep(.006,.033,footprint));
    float scratch=sin(216.*groove)*.56+sin(309.*groove)*.44;
    clayBed*=1.-.24*pressure+.096*scratch*band;
    trackSoil=mix(trackSoil,clayBed,laneDetail);
    tread=mix(tread,.87*grains+.25*tread,laneDetail)*(1.-.57*rut);
    tread+=driftNormal*.135*band*scratch*sign(across);
  }
  grass=mix(grass,trackSoil,path);
  // The green ride is on the east side of the South Road (Book V.1).
  // Short turf between parallel hoof marks and a scuffed margin survive
  // beyond the distance at which individual grasses can be resolved.
  float side=point.x-northRoadX(point.y);
  float paved=1.-smoothstep(4.8,6.81+1.83*fleck,abs(side));
  grass=mix(grass,trackSoil*.83,paved*.73);
  float run=side-5.-.5*rideWidth;
  float ride=(1.-smoothstep(.47*rideWidth,.59*rideWidth,abs(run)))*
             smoothstep(22.,32.,point.y)*(1.-smoothstep(southRoadEnd-92.,southRoadEnd-48.,point.y));
  float hoof=abs(abs(run+.18*(irregularity-.5)+.064*sin(point.y*.31))-1.59);
  float pressed=(1.-smoothstep(.18,.98+soilVariation*.3,hoof))*(.34+.26*irregularity);
  vec3 sward=mix(grass*vec3(.82,1.1,.95),vec3(.058,.109,.029)*(.52+growth),.68);
  grass=mix(grass,mix(sward,trackSoil,pressed),ride);
  vec2 stones=texture2D(screeNormal,point/5.6).xy*2.-1.;
  micro=mix(micro,mix(stones,tread*1.42,path*.74),max(path,sand));
  perturb=vec3(micro.x,0.,micro.y)*close*.64;
  // Near the city the individual stands and shelter belts subtend less
  // than a pixel. Reconstruct a broad contact penumbra below their crowns
  // plus two sun-projected layers for the canopy at different heights.
  vec2 shadowRay=vec2(sunDirection.x*.5,-sunDirection.z)/max(.216,sunDirection.y)/10240.;
  float shadeLow=texture2D(woodsMap,rootUV+6.13*shadowRay,-.72).r;
  float shadeHigh=texture2D(woodsMap,rootUV+12.33*shadowRay,-.72).g;
  vec2 shadeMid=texture2D(woodsMap,rootUV+8.63*shadowRay,-.14).rg;
  float canopy=1.-(1.-survey.r)*(1.-survey.g);
  float contactFade=smoothstep(19.,91.,range);
  float rootShade=1.-pow(max(0.,1.-canopy),2.53);
  float density=1.-(1.-shadeLow)*(1.-shadeHigh);
  density=mix(density,max(density,dot(shadeMid,vec2(.42,.75))),.782);
  float farShadow=1.-pow(max(0.,1.-density),1.748);
  float prominence=smoothstep(129.,670.,range);
  float realSun=smoothstep(.034,.23,sunDirection.y);
  // Forest floor attenuation accompanies the light through the canopy.
  // Apply it to turf, talus and exposed bedrock alike, after blending.
  float rooted=within*contactFade*rootShade;
  woodLight=mix(vec3(1.),vec3(.182,.257,.151)*(.84+.42*swale),rooted*.918);
  woodLight*=1.-farShadow*realSun*within*prominence*.646;
  // The northern slopes receive the shadows of individual trees even
  // beyond the last high resolution directional cascade.
  northWood=within*max(rootShade,farShadow*.78)*smoothstep(36.,201.,p.y);

  // Woodland across the river. At the limit of individually resolved
  // crowns, a filtered cover map preserves the same stands and glades.
  // North is the top of the image, one 16 m cell per texel.
  vec2 address=clamp(vec2(point.x,12288.-point.y)/32768.,.002,.998)*vec2(.5,1.);
  vec3 wood=texture2D(woodsMap,address,-.64).rgb;
  float acrossBank=smoothstep(300.,682.,(point.x-centre)/riverScale(point.y));
  // On the near side of the river, the same chart stores coarser
  // projections of the actual west-bank shelter belts and their shadows.
  // Blend outside the five-metre survey so no tree darkens the soil twice.
  float beyond=(1.-within)*smoothstep(65.,740.,point.x)
              *smoothstep(307.,414.,(centre-point.x)/riverScale(point.y));
  // A 2×2 group can cross the edge of the survey. Implicit texture
  // gradients inside that branch read inactive neighbours on some GPUs.
  vec2 woodDx=dFdx(address)*exp2(-.48),woodDy=dFdy(address)*exp2(-.48);
  if(beyond>.001){
    vec2 ray=vec2(sunDirection.x*.5,-sunDirection.z)/max(.154,sunDirection.y)/32768.;
    float lower=textureGrad(woodsMap,address+6.41*ray,woodDx,woodDy).r;
    float upper=textureGrad(woodsMap,address+11.72*ray,woodDx,woodDy).g;
    float roots=clamp(dot(wood.rg,vec2(1.39,1.63)),0.,1.);
    float shade=clamp(1.37*lower+1.89*upper,0.,1.);
    woodLight*=mix(vec3(1.),vec3(.29,.35,.22),beyond*roots*contactFade);
    woodLight*=1.-.74*realSun*shade*beyond*prominence;
  }
  float group=wood.r;
  float height=mix(8.,16.,wood.b);
  vec2 forwardSun=sunDirection.xz*inversesqrt(.025+dot(sunDirection.xz,sunDirection.xz));
  vec2 shift=height*forwardSun/max(.25,sunDirection.y);
  float under=texture2D(woodsMap,address+vec2(.5*shift.x,-shift.y)/32768.).r;
  float fringe=max(under*.57,group);
  float stand=smoothstep(.115,.86,group+.45*(swale-.47)+.3*(scrub-.72))*acrossBank;
  vec2 projected=point/10.+1.47*bend+vec2(soilVariation*.37,swale*.16);
  float cover=undulation(projected);
  float lit=undulation(projected+.48*forwardSun);
  // Texture after the individual stems recede. The difference between
  // the crown and its sunward neighbour describes the lit rim of a clump.
  float resolved=1.-smoothstep(.65,2.1,length(fwidth(projected)));
  float crown=mix(.5,cover,resolved);
  float rim=mix(.0,cover-lit,resolved);
  float mottling=.46*crown+.26*scrub+.28*swale+.81*rim;
  float light=mix(.29,1.96,smoothstep(.2,.92,mottling));
  vec3 foliage=mix(vec3(.026,.059,.018),vec3(.012,.033,.021),wood.g);
  foliage*=light*(.68+wood.b*.8)*mix(vec3(1.19,1.07,.89),vec3(.84,.97,1.07),group);
  float farGrove=smoothstep(486.,1550.,range);
  float shade=acrossBank*smoothstep(.123,.8,fringe+.215*(scrub-.59));
  vec3 litter=grass*vec3(.27,.37,.25)*(.6+.74*wood.b);
  grass=mix(grass,litter,shade*mix(.76,.92,farGrove));
  // Dry oak litter between the blades and occasional exposed soil.
  // Reuse the fallen-leaf and earth samples already taken for the bank.
  float forestBed=acrossBank*smoothstep(.04,.33,wood.b)*(1.-smoothstep(42.,122.,range));
  float amber=smoothstep(.212,.831,.46*swath+.32*scrub+.62*soil.r-.16*micro.x);
  vec3 mould=mix(soil*vec3(.69,.754,.42),gravel*vec3(.636,.437,.183),.2+.67*amber);
  grass=mix(grass,mould,(.43+.32*shade)*forestBed*(1.-path));
  perturb+=vec3(tread.x,0.,tread.y)*forestBed*.36;
  grass=mix(grass,foliage,stand*farGrove);
  // Green flanks and copses of the inhabited country towards Lossarnach.
  // Keep the South Road and the pastures inside the Rammas clear.
  float south=smoothstep(2750.,5150.,point.y)*(1.-smoothstep(-810.,740.,point.x));
  south*=smoothstep(5580.,7160.,length(point*vec2(.86,1.)));
  float copse=.51*undulation(point/780.+1.8*bend)+.34*undulation(point/180.)+.15*scrub;
  vec3 thicket=vec3(.02,.048,.012)*(.51+.9*swale+.31*scrub);
  grass=mix(grass,thicket,south*smoothstep(.36,.745,copse));
  grass=mix(grass,crop,south*(1.-smoothstep(.24,.429,copse))*(1.-smoothstep(45.,166.,p.y)));
  return grass;
}
#endif

vec3 geology(vec3 pos,vec3 n,bool rockOnly,float riverLip,out vec3 newNormal){
  float dist=length(pos-cameraPosition);
  vec2 ground=pos.xz;
  float height=pos.y;
  float slope=1.-abs(n.y);
  // GPU textures are flipped on upload. The transport map was baked
  // from west to east and from north to south at 4 m per cell.
  vec2 region=vec2(ground.x+3800.,2048.-ground.y)/4096.;
  float border=max(abs(region.x-.5),abs(region.y-.5));
  float coverage=(1.-smoothstep(.43,.5,border))*smoothstep(23.,103.,height);
  vec4 survey=mix(vec4(.89,.5,.2,1.),texture2D(slopeLight,region),coverage);
  float deposits=clamp((1.-survey.a)*(255./144.),0.,1.);
  float crown=survey.g-.5;
  float channel=smoothstep(.21,.95,survey.b)*(.7+.3*undulation(ground/19.));
  glenSky=mix(1.,clamp(survey.r*1.31+.29*crown,.16,1.),coverage);
  escarpment=coverage;
  float variation=undulation((ground+height*.34)/188.);
  float veins=undulation(ground/43.+height*.003);
  float high=smoothstep(606.,1160.,height+variation*195.);
  float waste=smoothstep(828.,1009.,height+36.*veins);
  float sheer=smoothstep(.105,.31,slope+high*.074+(veins-.5)*.197);
  float rock=rockOnly?1.:max(sheer*smoothstep(2.,12.,height),.39*high);
  // The averaged normal is continuous across a fold. The actual tangent
  // plane can be almost edge-on to that projection. Transfer weight to
  // the other two planes only where a projected texel would be stretched.
  vec3 dx=dFdx(pos),dy=dFdy(pos);
  vec3 polygon=cross(dx,dy);
  polygon*=inversesqrt(max(1.e-28,dot(polygon,polygon)));
  vec3 plane=abs(polygon);
  vec3 facing=abs(n);
  vec3 w=pow(facing+.089*plane,vec3(3.54))*smoothstep(vec3(.039),vec3(.445),plane);
  w/=max(.00001,dot(w,vec3(1.)));
  vec3 earthGradient=vec3(0.);
  vec3 base=vec3(0.);
#ifndef MT_ROCK_ONLY
  base=agriculture(pos,dist,variation,riverLip,earthGradient);
#endif

  float alpine=smoothstep(17.,166.,height)*(1.-smoothstep(452.,1300.,height));
  alpine*=1.-smoothstep(320.,1770.,ground.x);
  // Pine litter covers the shattered ground on the lower spurs.
  // A windward slope carries more loose stone than a wooded hollow.
  float northern=smoothstep(1870.,3140.,-ground.y)*(1.-smoothstep(-834.,-244.,ground.x));
  float woodland=northern*(1.-smoothstep(526.,913.,height));
  // Share two world-space derivatives between all projections. The
  // dipping bed keeps the full gradient of its regional deformation.
  // Smaller irregularities in the strata move the sample within that bed.
  vec3 fold=pos;
  fold.y+=dot(ground,dip)+variation*31.+veins*3.1;
  fold.xz+=vec2(17.,-13.)*(undulation(vec2(height,ground.y)/114.)-.5);
  vec3 foldX=dFdx(fold),foldY=dFdy(fold);
  vec2 line=vec2(pos.z*.68-pos.x*.72,dot(ground,dip)+height);
  float jointScale=1.-smoothstep(2.,7.,length(fwidth(line)));
  float section=line.y/21.7+.28*(veins-.5)+.46*(variation-.5);
  float courseScale=1.-smoothstep(.069,.36,fwidth(section));
  vec2 veinsVariation=vec2(veins,variation);
  vec2 vX=dFdx(veinsVariation),vY=dFdy(veinsVariation);
  // On the plain, all eight stone and scree layers have zero
  // weight. Skip their triplanar colour and normal lookups together.
  vec3 albedo=base*woodLight;
  vec3 delta=earthGradient;
  float snow=0.;
  if(rock>0.||alpine>0.||waste>0.||woodland>0.){
    float nearKeel=1.-smoothstep(275.,685.,length(ground));
    const vec3 strata=vec3(115.,123.,121.),shelf=vec3(38.,34.,41.);
    RockUV bed=RockUV(fold/strata,foldX/strata,foldY/strata);
    RockUV fracture=RockUV((fold+vec3(49.,88.,17.))/shelf,foldX/shelf,foldY/shelf);
    vec3 closeUp=wornBed(pos);
    closeUp.xz+=.187*vec2(undulation(pos.zy/9.1),undulation(pos.xy/5.2));
    RockUV grainUV=RockUV(closeUp,wornBed(dx),wornBed(dy));
    RockUV chipUV=RockUV(crossGrain(pos),crossGrain(dx),crossGrain(dy));
    float abut=undulation(line/vec2(12.3,3.78)+.54*veins);
    RockUV mossUV=RockUV(pos*.065+vec3(.06)*abut,dx*.065,dy*.065);
    vec3 cliffs=triplanar(cragMap,bed,w);
    vec3 chips=triplanar(shelfMap,fracture,w);
    vec3 closeGrain=triplanar(shelfMap,grainUV,w);
    float gray=dot(cliffs,vec3(.3,.57,.13));
    float detail=smoothstep(.11,.37,chips.g);
    float vein=undulation(vec2(fold.y*.107,(fold.z-fold.x)/206.));
    float groove=smoothstep(.1,.51,gray+.1*vein);
    vec3 rockTone=mix(vec3(.078,.081,.089),vec3(.39,.38,.35),groove);
    float breakup=variation*.52+veins*.31+vein*.17;
    rockTone*=mix(.57,1.18,breakup)*mix(.63,1.2,detail);
    // Vertical wet fissures, bands of oxidised stone under broken shelves
    // and cooler grey in shadow. Read the discontinuities in the actual rock.
    float score=undulation(vec2(.059*(fold.x+fold.z)+.0009*height,.009*height));
    float damp=clamp(channel*(.65+.46*score)-1.15*crown,0.,1.);
    vec3 seam=mix(vec3(.84,.88,.95),vec3(1.18,1.028,.904),smoothstep(.27,.75,score));
    rockTone*=seam*(1.+.74*crown)*mix(vec3(1.),vec3(.43,.52,.61),damp);
    rockTone*=1.+.25*(chips-.26);
    // An inclined family of joints cuts the marble. Their broken edges
    // catch the light, with darker run-off directly below. Follow one
    // continuous seam across the keel, the lower bluff and the mountain.
    float split=undulation(line/vec2(71.,17.)+.57*score+.25*abut);
    float lode=.46*split+.21*vein+.33*abut;
    float fault=1.-smoothstep(.013,.085,abs(lode-.41));
    float scab=smoothstep(.18,.69,.39*variation+.33*split+.28*veins);
    vec3 shale=mix(vec3(.475,.553,.617),vec3(.808,.832,.841),scab);
    rockTone*=shale*mix(1.,.69+.48*abut+.24*split-fault*.26,jointScale);
    // A hard, freshly broken lip and an oxidised recess below it. Only
    // parts of a bed are exposed at once. Let the narrower band dissolve
    // before it is smaller than a pixel, including across a grazing edge.
    float bedding=fract(section+.103*abut+.038*detail);
    float cut=(smoothstep(.35,.438,bedding)-smoothstep(.451,.572,bedding));
    float ledge=(smoothstep(.488,.53,bedding)-smoothstep(.612,.78,bedding));
    float fresh=courseScale*smoothstep(.21,.635,.413*split+.353*vein+.234*detail);
    rockTone*=1.+fresh*(vec3(.328,.293,.255)*ledge-vec3(.202,.249,.287)*cut);
    rockTone*=mix(vec3(1.),vec3(1.191,1.138,1.093),
                  smoothstep(.124,.453,crown+.157*max(n.y,0.))*(1.-damp));
    rockTone*=mix(vec3(1.),vec3(.985,1.027,1.032),nearKeel);
    rockTone*=mix(vec3(1.),.37+closeGrain*2.28,1.-smoothstep(160.,880.,dist));
    // Coarse dip and joints give way to cross-grained mineral inclusions
    // within a few metres. Project on the real face to avoid stretching.
    float outcrop=rock*(1.-smoothstep(12.,84.,dist));
    vec3 chipW=abs(vec3(.8*n.x-.6*n.z,n.y,.6*n.x+.8*n.z));
    chipW=pow(chipW,vec3(4.));chipW/=max(.0001,dot(chipW,vec3(1.)));
    vec3 quartz=triplanar(cragMap,chipUV,chipW);
    rockTone*=mix(vec3(1.),clamp(.33+quartz*2.57,.51,1.86),outcrop);
    vec2 rubbleUV=ground/24.+.6*veins,flintUV=ground/3.62+.123*veins;
    vec2 rubbleDX=dx.xz/24.+.6*vX.x,rubbleDY=dy.xz/24.+.6*vY.x;
    vec2 flintDX=dx.xz/3.62+.123*vX.x,flintDY=dy.xz/3.62+.123*vY.x;
    vec2 debrisUV=ground/20.+veinsVariation*1.69+.69*undulation(ground/22.);
    vec2 debrisDX=dx.xz/20.+vX*1.69,debrisDY=dy.xz/20.+vY*1.69;
    vec3 rubble=textureGrad(screeMap,rubbleUV,rubbleDX,rubbleDY).rgb;
    // Filter small repeated ridges once the scree no longer resolves.
    vec2 loose=textureGrad(screeNormal,debrisUV,debrisDX,debrisDY).xy*2.-1.;
    loose*=1.-smoothstep(.34,1.1,length(abs(debrisDX)+abs(debrisDY)));
    float groveFloor=woodland*max(northWood,.84*smoothstep(.073,.19,slope));
    float rockFall=smoothstep(.203,.359,slope-.084*veins);
    alpine*=1.-.875*woodland*(1.-rockFall);
    if(!rockOnly){
      const vec2 warp=vec2(.33,.71);
      vec2 leafUV=fallen(ground)+warp*veinsVariation;
      vec2 leafDX=fallen(dx.xz)+warp*vX,leafDY=fallen(dy.xz)+warp*vY;
      vec3 deadwood=textureGrad(screeMap,leafUV,leafDX,leafDY).rgb;
      float herb=.42*veins+.37*variation+.105*undulation(ground/18.)+deadwood.r;
      vec3 scrubFloor=mix(vec3(.024,.049,.012),vec3(.165,.116,.047),smoothstep(.42,.82,herb));
      scrubFloor*=.66+1.88*deadwood+.7*rubble;
      base=mix(base,scrubFloor,woodland*(.37+.5*groveFloor));
      // Grey debris below cliffs and patches of dark scrub on sheltered ledges.
      float debris=alpine*smoothstep(.045,.15,slope+veins*.094);
      base=mix(base,vec3(.099,.112,.105)+.47*rubble,debris);
      earthGradient+=vec3(loose.x,0.,loose.y)*debris*.68;
      float scrub=smoothstep(.38,.65,variation*.57+veins*.23+rubble.g);
      base*=mix(vec3(1.),vec3(.23,.36,.21),scrub*alpine);
    }
    // Below the snows the high field consists of loose shattered stone.
    // Resolve individual fragments near the eye, leaving pale fans far away.
    vec3 gravel=textureGrad(screeMap,flintUV,flintDX,flintDY).rgb;
    vec3 drift=(.08+gravel*1.44)*(.31+1.36*rubble)*vec3(.92,.915,.969);
    float talus=max(waste,alpine*max(channel*.85,(1.-smoothstep(.08,.18,abs(slope-.14)))*.6));
    base=mix(base,drift,talus*.97);
    earthGradient+=vec3(loose.x,0.,loose.y)*.51*waste;
    // Thin moss and yellow lichen on frost-shattered, damp shelves. The
    // broad mask follows a water catchment. Individual islands follow
    // fissures in the high resolution photographs of the rock.
    float stain=smoothstep(.13,.57,max(.0,n.y)+.325*channel-.46*crown);
    float frost=smoothstep(84.,277.,height)*(1.-smoothstep(728.,1188.,height));
    vec3 cover=triplanar(screeMap,mossUV,w);
    float warmth=cover.r-.43*cover.b;
    float live=.49*stain+.82*warmth+.23*veins+.126*quartz.g+.13*closeGrain.b;
    float lichen=smoothstep(.694,.887,live)*frost;
    vec3 plants=mix(vec3(.071,.083,.037),vec3(.326,.224,.084),smoothstep(.052,.417,warmth));
    plants*=.39+1.23*rubble+.91*closeGrain;
    rockTone=mix(rockTone,plants,lichen*.744);
    // Shelves interrupt a rockfall. The toes of the deposits below
    // the cliffs reach further down than the bare rock mask does.
    float fan=smoothstep(.018,.421,deposits*(.72+1.12*gravel.g+.36*split));
    fan*=smoothstep(.27,.76,n.y)*(1.-.65*woodland);
    vec3 chipsOnSlope=(vec3(.086,.098,.103)+drift*1.17)*(.911+.67*rubble);
    chipsOnSlope*=mix(vec3(1.04,1.,.926),vec3(.577,.629,.703),damp);
    rockTone=mix(rockTone,chipsOnSlope,fan);
    base=mix(base,chipsOnSlope,fan);
    albedo=mix(base,rockTone,rock)*woodLight;
    // A high, wind-packed cap above thin fans of old snow. Keep the
    // stony field at 1,034 m clear. Northern hollows and the bottoms of
    // couloirs retain snow longer than the warm exposed ribs beside them.
    if(height>1080.){
      vec2 run=vec2(.708*pos.z-.714*pos.x,height);
      float tongue=undulation(run/vec2(37.,158.)+.49*veins+.236*score);
      float rake=undulation(run/vec2(9.7,46.)+.43*tongue+.31*vein);
      float pack=smoothstep(1590.,2030.,height+73.*variation);
      float melt=height+131.*(veins-.5)+188.*(variation-.5)+207.*damp
        +128.*(tongue-.5)+62.*(rake-.5)-78.*n.z-94.*crown;
      float edgeNoise=dot(.45*chips+.55*closeGrain,vec3(.29,.59,.12));
      float deposit=n.y+.193*damp-.38*crown+.47*(edgeNoise-.24)
        +.171*(groove-.42)+.193*(rake-.5)+.228*(tongue-.5)+pack*.309;
      float crest=smoothstep(1080.,1144.,height)*smoothstep(1179.,1318.,melt);
      snow=crest*smoothstep(.255-.132*pack,.478-.108*pack,deposit);
      vec3 grain=mix(vec3(.668,.757,.81),vec3(.89,.938,.958),.64*pack+.36*detail);
      albedo=mix(albedo,grain*(.952+.136*rake),snow);
    }
    vec3 relief=gradient(cragNormal,bed,w)*.915+gradient(shelfNormal,fracture,w)*.652;
    relief+=gradient(shelfNormal,grainUV,w)*.78*(1.-smoothstep(110.,670.,dist));
    // Keep a little of the fine mineral surface on the middle-distance
    // faces. Limit the strength of the coarser facets in grazing light.
    relief*=1.-.28*smoothstep(.17,.94,length(relief));
    vec3 facets=gradient(cragNormal,chipUV,chipW);
    relief+=vec3(.8*facets.x+.6*facets.z,facets.y,.8*facets.z-.6*facets.x)*outcrop*.72;
    vec2 flint=textureGrad(screeNormal,flintUV,flintDX,flintDY).xy*2.-1.;
    earthGradient+=vec3(flint.x,0.,flint.y)*.92*waste;
    delta=mix(earthGradient,relief,rock);
    delta=mix(delta,vec3(flint.x,0.,flint.y)+vec3(loose.x,0.,loose.y)*.64,fan);
  }
  float cloud=.58*undulation(ground/625.+2.2)+.24*variation+.18*veins;
  float shadow=mix(.557,1.09,smoothstep(.31,.62,cloud));
  float nearGround=(1.-smoothstep(75.,244.,dist))*(1.-smoothstep(8.,25.,height));
  albedo*=mix(shadow,.98,nearGround);
  delta-=n*dot(delta,n);
  newNormal=normalize(n+delta*mix(1.,.31,snow));
#ifndef MT_ROCK_ONLY
  float edge=min(ground.x+10500.,min(ground.y+21500.,13500.-ground.y));
  if(edge<4140.){
    float match=1.-smoothstep(580.,4140.,edge);
    match*=smoothstep(128.,674.,dist);
    vec3 hill=outerHills(ground,height,length(n.xz),grassMap,screeMap,dx.xz,dy.xz);
    albedo=mix(albedo,hill,match);
  }
  if(ground.x>30410.){
    float join=smoothstep(30410.,31910.,ground.x);
    albedo=mix(albedo,hillPasture(ground,height,grassMap,screeMap,dx.xz,dy.xz),join*(1.-rock));
  }
#endif
  return albedo;
}
