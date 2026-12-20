// Local coordinates on the pane. The two UV islands mark occupied rooms
// whose windows catch lamplight after dusk. The recess is real geometry.
float lamplit=step(.5,mtPane.y);
vec2 sash=vec2(mtPane.x,(mtPane.y-.55*lamplit)/.45);
vec3 rn=normalize(cross(dFdx(mtPoint),dFdy(mtPoint)));
vec3 right=normalize(vec3(rn.z,0.,-rn.x));
vec3 eyeRay=normalize(mtPoint-cameraPosition);
vec3 ray=vec3(dot(eyeRay,right),eyeRay.y,max(.012,-dot(eyeRay,rn)));
vec2 footprint=max(fwidth(sash),vec2(.00001));
float magnification=1.-smoothstep(.04,.26,max(footprint.x,footprint.y));

// A shallow room, with the first intersection on its side wall, floor,
// timber ceiling, or far wall. This parallax stays fixed in object space.
vec3 start=vec3((sash-.5)*vec2(1.,1.89),0.);
vec3 wall=vec3(1.72,1.685,3.82);
vec3 t=(wall-start*sign(ray))/max(abs(ray),vec3(.0001));
float hit=min(t.x,min(t.y,t.z));
vec3 at=start+ray*hit;
float ceiling=step(t.y,min(t.x,t.z))*step(0.,ray.y);
float floorHit=step(t.y,min(t.x,t.z))*(1.-step(0.,ray.y));
float edge=min(wall.x-abs(at.x),wall.y-abs(at.y));
float back=step(t.z,min(t.x,t.y));
float beam=(1.-smoothstep(.03,.09,abs(fract(at.z*.78)-.5)))*ceiling
         +back*(1.-smoothstep(.035,.069,abs(abs(at.x)-1.14)));
float door=back*(1.-smoothstep(.42,.49,abs(at.x+.31)))*(1.-smoothstep(.45,.52,at.y));
vec3 room=vec3(.063,.058,.045)*(1.-.52*ceiling-.35*floorHit)
    *(.56+.44*exp(-.42*at.z))*(.35+.65*smoothstep(.0,.27,abs(edge)+.06*(1.-back)));
room*=(1.-.64*max(beam,door))*fillTint;
vec3 candle=vec3(-.82,-.37,1.89)-at;
vec3 flame=vec3(lamplit*dusk);
// The White Tower's eight windows share a lamp on each floor. The
// otherwise unused alpha byte is 255 for independent street windows.
float chamber=1.;
#ifdef USE_COLOR_ALPHA
  chamber=vColor.a;
#endif
bool sharedChamber=chamber<.999;
if(night&&!sharedChamber){
  // Recover the sill from the pane's UVs. Its height and position along
  // the facade survive the change from recessed to distant, flat glass.
  mat2 basis=mat2(dFdx(sash),dFdy(sash));
  vec2 shift=abs(determinant(basis))>1.e-12?inverse(basis)*(vec2(.5,0.)-sash):vec2(0.);
  vec3 localSill=vViewPosition+shift.x*dFdx(vViewPosition)+shift.y*dFdy(vViewPosition);
  vec3 sill=cameraPosition-transpose(mat3(viewMatrix))*localSill;
  float along=dot(sill.xz,wallNormal.zx*vec2(1.,-1.));
  // On a circular wall every radial pane has the same tangent coordinate.
  float facing=dot(wallNormal.xz,vec2(13.13,-9.61));
  float group=sin(.493*along-.737*sill.y+facing);
  float occupied=smoothstep(.62,.92,sin(1.18*along+1.71*sill.y+2.6*group+facing));
  float warm=.5+.5*group;
  flame=max(lamplit,occupied)*mix(vec3(1.25,.84,.55),vec3(3.82,3.54,2.91),warm);
}
if(sharedChamber){
  // In units of the chamber apothem, put a single lamp just off axis.
  // The illuminated side carries round the octagon even as the eye moves.
  // Keep the bounced light on the far side and between the mullions.
  vec2 face=normalize(wallNormal.xz);
  vec2 point=face+.5*(sash.x-.5)*vec2(face.y,-face.x);
  vec3 path=vec3(point-vec2(-.17,-.11),1.85*(sash.y-.32));
  float falloff=.29+.75/max(.4,dot(path,path));
  room=mix(vec3(.017,.022,.024)*fillTint,room,magnification);
  room+=vec3(1.14,.47,.136)*chamber*falloff*(night?1.:.54*dusk);
}else{
  room+=flame*vec3(1.56,.74,.27)/(1.+.61*dot(candle,candle))*(1.-.82*beam-.91*door);
  room=mix(vec3(.017,.022,.024)*fillTint+flame*vec3(.64,.26,.084),room,magnification);
}

// Leading holds small diamond quarries. Fade detail analytically before
// the grid undersamples. Very slight variations in casting bend the sky.
vec2 lattice=mat2(3.,-3.,5.,5.)*sash;
vec2 diamond=abs(fract(lattice)-.5);
vec2 aa=fwidth(lattice)*.57;
vec2 lead=1.-smoothstep(vec2(.016)-aa,vec2(.026)+aa,diamond);
float leading=max(lead.x,lead.y);
vec2 margin=min(sash,1.-sash);
vec2 frame=1.-smoothstep(vec2(.039,.027)-footprint*.48,vec2(.044,.031)+footprint*.48,margin);
float tie=1.-smoothstep(.009-footprint.y*.48,.014+footprint.y*.48,abs(sash.y-.56));
float seam=max(tie,max(frame.x,frame.y));
float glass=fract(52.982*fract(dot(floor(lattice),vec2(.06711,.00583))));
vec3 facetDir=normalize(mirrorDir+vec3(.024*glass,.039*glass-.0195,.0)*magnification);
float view=smoothstep(-.19,.47,facetDir.y)*(.08+.92*skyView);
vec3 reflected=mix(vec3(.065,.053,.037)*fillTint,skyRadiance(facetDir,1.7),view);
// A captured pane sees even the surfaces behind the eye. Register the
// reflected view to the masonry plane, then vary each hand-cast light.
if(paneBlend>0.&&!reflectedView&&length(vViewPosition)<42.){
  float lod=1.3+.36*glass+.031*length(vViewPosition);
  vec4 light=paneImage(paneMaps[0],panePlanes[0],paneMatrices[0],mtPoint,wallNormal,glass,lod);
  if(light.a<.01)light=paneImage(paneMaps[1],panePlanes[1],paneMatrices[1],mtPoint,wallNormal,glass,lod);
  if(light.a<.01)light=paneImage(paneMaps[2],panePlanes[2],paneMatrices[2],mtPoint,wallNormal,glass,lod);
  reflected=mix(reflected,light.rgb,light.a*paneBlend*(1.-smoothstep(31.,42.,length(vViewPosition))));
}
float sun=mtShadow*pow(max(0.,dot(facetDir,sunDirection)),1130.);
reflected+=sun*sunTint*4.;
float fresnel=.055+.78*grazing;
vec3 pane=mix(room*(.85+glass*.23*magnification),reflected,fresnel);
vec3 metal=vec3(.009,.011,.01)+reflected*.026+outgoingLight*.24;
outgoingLight=mix(pane+outgoingLight*.16,metal,max(seam,.93*leading)*magnification);
