// A thin, rough, dielectric oxide over conductive sheet copper.
// Swirls wrap a curved dome in world space. Narrower rain runs descend
// along the ribs. The break between overlapping courses catches the sun.
vec2 sheet = vec2(worldPoint.x+.37*worldPoint.z, worldPoint.z-.57*worldPoint.x);
float pool = texture2D(weatherMap, sheet*.14+worldPoint.y*vec2(.019,.03)).g;
float runs = texture2D(weatherMap, sheet*vec2(1.91,.29)+worldPoint.y*vec2(.012,.137)).b;
float bloom = texture2D(weatherMap, weatherUV*2.46).g;
float worn = pool*.47+runs*.29+patchTone*.11+bloom*.13;
float oxidised = smoothstep(.175,.352,worn+verdigris*.062);
float course = (worldPoint.y+.04*pool)*1.756;
float aa = min(.39,.8*fwidth(course));
float lap = (1.-smoothstep(.006,.019+aa,abs(fract(course+.5)-.5)))*(1.-smoothstep(.15,.38,aa));
vec3 copper = mix(vec3(.125,.058,.029),vec3(.52,.24,.116),smoothstep(.051,.32,bloom));
vec3 salts = mix(vec3(.053,.125,.105),vec3(.336,.484,.431),smoothstep(.167,.462,worn));
salts *= mix(vec3(.53,.67,.52),vec3(.875,.95,.997),verdigris);
diffuseColor.rgb = mix(copper,salts,oxidised)*(.79+.284*bloom+.364*runs)*(1.-.625*lap);
