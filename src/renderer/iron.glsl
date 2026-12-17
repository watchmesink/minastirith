// Dark worked iron. The high frequency scale and shallow pits follow
// the measured normal map. Washed oxide builds up in uneven streaks.
vec3 scaleWear=texture2D(weatherMap,vNormalMapUv,-.27).rgb;
vec2 wallUV=worldPoint.xy+worldPoint.z*vec2(.819,.211);
float trail=texture2D(weatherMap,wallUV*vec2(1.28,.196)).r;
float pits=1.-smoothstep(.879,.986,scaleWear.b);
float scars=smoothstep(.206,.381,scaleWear.r);
float scalePatch=smoothstep(.201,.375,.65*trail+.42*scaleWear.r+.047*pits);
vec3 cold=mix(vec3(.632,.657,.696),vec3(1.75,1.81,1.884),scars);
vec3 ochre=mix(vec3(.54,.28,.172),vec3(1.56,.839,.414),scars);
float oxide=clamp((.51*pits+.321)*scalePatch,.0,.82);
diffuseColor.rgb*=mix(cold,ochre,oxide)*(.997-.29*pits);
