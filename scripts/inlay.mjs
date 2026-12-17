// One 6.30 m bay of the Tower Hall. The 2004 English text (V.1) puts
// the polychrome tracery in the paving. Its botanical pattern is inferred.
// These paths describe the cuts between stones. Grain comes from marble.
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

const ink='#293b43',lapis='#315572',jade='#446e63',red='#914d3b',brass='#bb8c50';
const pieces=[];
function line(d,stone,weight,edge=2.5){
  for(const [w,c] of [[weight+2*edge,ink],[weight,stone]])
    pieces.push('<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'"/>');
}
function stone(d,c,edge=2){
  pieces.push('<path d="'+d+'" fill="'+c+'" stroke="'+ink+'" stroke-width="'+edge+'"/>');
}
function at(t,build){pieces.push('<g transform="'+t+'">');build();pieces.push('</g>');}
function disk(x,y,r,c,edge=2){
  pieces.push('<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+ink+'" stroke-width="'+edge+'"/>');
}
function rosette(radius,petals) {
  at('scale('+(radius/180)+')',()=>{
    disk(0,0,180,brass);
    disk(0,0,172,ink);
    disk(0,0,159,'#fffffa');
    disk(0,0,135,brass);
    disk(0,0,125,lapis);
    for(let k=0;k<petals;k++)at('rotate('+(360*k/petals)+')',()=>{
      stone('M 0 -16 C -22 -38 -49 -73 0 -115 C 48 -74 22 -38 0 -16Z','#f7f3e7');
      stone('M 0 -27 Q -18 -56 0 -93 Q 17 -54 0 -27Z',jade);
      disk(0,-149,15,ink);disk(0,-149,11,red,1);
      at('rotate('+(180/petals)+')',()=>{
        stone('M 0 -37 Q -10 -91 0 -130 Q 10 -93 0 -37Z',brass);
        stone('M 0 -137 L 8 -149 0 -160 -8 -149Z',lapis);
      });
    });
    disk(0,0,31,brass);disk(0,0,23,red);disk(0,0,11,'#fcf4d6');
  });
}
function leaf(x,y,angle,k,color) {
  at('translate('+x+' '+y+') rotate('+angle+') scale('+k+')',()=>{
    stone('M0 0 C -16 -24 -45 -66 0 -112 C 41 -66 20 -19 0 0Z',color);
    line('M0 0 Q -6 -42 0 -84',brass,3,.5);
  });
}
for(const s of [-1,1])at('scale('+s+' 1)',()=>{
  // Main border. The stems turn over one another every half bay.
  for(const [x,w,c] of [[425,6,lapis],[450,12,brass],[600,11,brass],[622,5,jade]])
    line('M'+x+' -755V755',c,w);
  for(let k=-3;k<=3;k++)at('translate(522 '+k*420+')',()=>{
    const shape='M 0 -210 C -73 -161 -73 -49 0 0 S 73 161 0 210';
    for(const t of [1,-1])at('scale('+t+' 1)',()=>{
      line(shape,t>0?jade:lapis,13);
      at('translate(0 105)',()=>rosette(30,6));
    });
    line('M-32 -31 Q-24 -17 0 0 Q24 17 32 31',jade,13);
    at('translate(0 -105)',()=>rosette(30,6));
    for(const u of [-1,1])at('scale('+u+' '+u+')',()=>{
      leaf(-45,12,-15,.49,red);leaf(-45,12,24,.45,jade);
      leaf(42,200,22,.5,jade);leaf(42,200,-19,.46,red);
    });
  });
  for(const t of [-1,1])at('scale(1 '+t+')',()=>{
    // The flowering stem of a spandrel leads back into the roundel.
    line('M 37 148 C 203 146 64 365 227 396 C 341 419 386 284 317 226 C 254 173 182 247 222 295 C 246 319 281 294 265 275',jade,9);
    line('M 158 55 C 226 88 302 21 334 117 Q353 173 306 186 Q264 196 257 159',lapis,7);
    line('M 0 212 C 96 296 27 421 157 469 Q 237 488 246 553',brass,6);
    line('M 16 545 C 83 388 284 398 353 509 Q 379 547 347 575',jade,9);
    for(const [x,y,a,k,c] of [[141,269,139,.62,red],[126,292,195,.6,jade],[155,346,144,.53,brass],
      [216,192,26,.65,lapis],[183,221,-3,.81,jade],[356,306,152,.64,red],[358,388,158,.73,jade],
      [292,61,62,.71,jade],[335,118,92,.5,red],[36,312,210,.85,lapis],[55,327,158,.79,jade],
      [107,447,205,.7,red],[175,477,178,.8,jade],[311,466,63,.73,brass],[293,451,163,.72,lapis]])
      leaf(x,y,a,k,c);
    disk(265,275,14,brass);disk(265,275,9,red,1);
    leaf(57,536,90,.66,jade);leaf(57,536,155,.58,lapis);
    leaf(247,552,160,.65,red);leaf(247,552,204,.62,jade);
  });
});
rosette(172,7);
for(const t of [-630,630])at('translate(0 '+t+')',()=>rosette(106,8));
const svg='<svg xmlns="http://www.w3.org/2000/svg" width="3072" height="3072" viewBox="-630 -630 1260 1260" stroke-linejoin="round" stroke-linecap="round"><rect x="-630" y="-630" width="1260" height="1260" fill="#fff"/>'+pieces.join('')+'</svg>';
await sharp(Buffer.from(svg)).resize(2048).webp({quality:96,effort:6,smartSubsample:true})
  .toFile(fileURLToPath(new URL('../public/textures/tracery.webp',import.meta.url)));
