// The generated oak carries the long fibres and color. Resolve the
// shorter fractures, abrasions and worn vessels at the scale of a board.
// The scan's AO catches rough fibres where the finish has opened up.
vec2 board=vMapUv*vec2(2.431,1.887);
vec3 wear=texture2D(weatherMap,board,-.312).rgb;
float cavity=1.-smoothstep(.528,.876,wear.b);
float tone=clamp(.96+4.3*(wear.r-.187)-.247*cavity,.431,1.596);
float rubbed=smoothstep(.155,.317,wear.r-.11*cavity);
float dry=texture2D(weatherMap,board*vec2(.173,.089)+vec2(.159,.496)).r;
float ash=smoothstep(.162,.262,.54*dry+.46*wear.r);
vec3 grain=diffuseColor.rgb*vec3(1.03,1.11,1.18)*tone;
float mean=dot(grain,vec3(.29,.56,.15));
vec3 silvered=mix(grain,mean*vec3(1.113,1.046,.957),.73);
diffuseColor.rgb=mix(grain,silvered,.273+.475*ash);
diffuseColor.rgb+=vec3(.045,.034,.021)*rubbed*ash;
