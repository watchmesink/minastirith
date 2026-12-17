// Orthogonal projections keep the long, rain-washed joints vertical on
// curved facades. The correlation length of deposits is different from
// the block courses and the fine relief of the chisel.
vec3 faceNormal=normalize(cross(dFdx(worldPoint),dFdy(worldPoint)));
vec3 n=abs(faceNormal);
float down=smoothstep(.05,.75,1.-n.y);
vec2 along=worldPoint.xz;
vec2 sheet=vec2(.047,.016);
vec3 stoneTint=diffuseColor.rgb;
diffuseColor.rgb=mix(stoneTint,vec3(dot(stoneTint,vec3(.28,.60,.12))),.35);
float a=texture2D(weatherMap,worldPoint.zy*sheet,1.).g;
float b=texture2D(weatherMap,worldPoint.xy*sheet+vec2(.412,.083),1.).g;
float streaks=mix(a,b,n.z/(n.x+n.z+.00001));
float front=texture2D(weatherMap,(along+.04*worldPoint.y)/108.,2.).g;
// Streaks run down the outward face of a block. Sample in a local
// tangent direction so that the width of a stain survives the full
// circuit, including the diagonals aligned with a world-space UV axis.
vec3 blockPlane=inverseTransformDirection(normalize(vNormal),viewMatrix);
vec2 tangent=vec2(-blockPlane.z,blockPlane.x);
float azimuth=dot(along,tangent);
float runoff=texture2D(weatherMap,vec2(azimuth*.159,worldPoint.y*.017)).g;
float cut=texture2D(weatherMap,vec2(dot(along,vec2(.64,.57))-.005*worldPoint.y,
                                      worldPoint.y*.049)*.27).g;
float stain=1.-smoothstep(.183,.317,streaks*.51+runoff*.24+front*.17+cut*.08);
// Read the lip above this surface, clear of the wall's own projection.
// Cornices and projecting upper floors leave a broken tide mark.
float drip=0.;
if(skyPhase>=0.&&max(abs(worldPoint.x),abs(worldPoint.z))<354.&&down>.05){
  vec2 st=(along+.38*faceNormal.xz)*vec2(1.,-1.)/768.+.5;
  float lip=399.-shadowRange(texture2D(roofDepth,st).r)*480.-worldPoint.y;
  drip=smoothstep(.1,.56,lip)*(1.-smoothstep(.8,1.8+4.4*stain,lip));
}
// Only the face overlooking a street can be wet at that street's
// height. A band above the outside of a curtain would be tens of
// metres above its own pavement. Allow for the width of each wall.
float k=clamp(floor((worldPoint.y+.36)/35.56),0.,6.);
vec2 edge=k<.5?vec2(244.,316.):k<1.5?vec2(212.,244.):k<2.5?vec2(184.,212.):
          k<3.5?vec2(158.,184.):k<4.5?vec2(134.,158.):k<5.5?vec2(86.,134.):vec2(0.,86.);
float laneRadius=length(along+.98*faceNormal.xz);
float overlap=smoothstep(-1.68,.19,laneRadius-edge.x)*(1.-smoothstep(-2.71,-.74,laneRadius-edge.y));
float ground=max(0.,worldPoint.y-k*35.56);
float wetLine=.288+.78*stain+.93*patchTone;
float foot=(1.-smoothstep(.02,wetLine,ground))*overlap;
float damp=(1.-smoothstep(.101,.56+3.16*wetLine,ground))*overlap;
damp*=1.-smoothstep(178.,215.,worldPoint.y);
foot*=1.-smoothstep(178.,215.,worldPoint.y);
// Tide marks on the river piers and quays. The mean surface matches
// the water mesh. Patches persist above it in porous joints and shade.
if(laneRadius>1520.&&worldPoint.y<1.9){
  float wet=1.-smoothstep(-4.58,-3.86+1.67*stain+1.61*cut,worldPoint.y);
  float green=wet*smoothstep(.132,.283,.45*streaks+.55*runoff);
  diffuseColor.rgb*=mix(vec3(1.),vec3(.52,.54,.499),.83*wet);
  diffuseColor.rgb*=mix(vec3(1.),vec3(.456,.613,.37),green);
  damp=max(damp,wet);
}
float tint=smoothstep(.147,.382,streaks*.32+runoff*.13+front*.55);
float smallRun=texture2D(weatherMap,vec2(azimuth*.633+patchTone*.04,worldPoint.y*.046)).b;
float soiled=1.-smoothstep(.086,.294,.6*smallRun+.27*cut+.13*front);
float age=down*(smoothstep(.07,.96,stain)*.519+damp*.493+drip*(.22+.322*stain)
                +soiled*(.111+.308*stain+.317*drip));
float purity=smoothstep(166.,275.,worldPoint.y);
vec3 lime=mix(vec3(.685,.674,.597),vec3(1.138,1.126,1.115),tint);
vec3 deposits=mix(vec3(.253,.285,.27),vec3(.517,.478,.366),smoothstep(.13,.4,front));
vec3 patina=lime*mix(vec3(1.),deposits,clamp(age,0.,1.));
diffuseColor.rgb*=mix(patina,vec3(1.025,1.034,1.062),.47*purity+carvedTrim);
diffuseColor.rgb*=mix(vec3(1.),vec3(.38,.413,.292),foot*down*smoothstep(.07,.94,soiled+.26*stain));
