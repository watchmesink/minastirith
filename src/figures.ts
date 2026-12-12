import * as THREE from 'three';
import type { Vec3 } from './types';

const skin=0xc99772, hair=0x39271f, leather=0x493326, oak=0x80552f, iron=0x393d42;
const linen=0xe3d3b2, steel=0x9aadb8, umber=0x724728, sable=0x242b34;
const uniform:Record<string,number>={guard:sable,soldier:0x475967,rider:0x665d49,
  merchant:0xa86c43,potter:0x936449,farmer:0x8c784c,customer:0x6a8276,child:0xb29067,citizen:0x95836b};

// (height, half width, half depth, forward offset, lateral offset). All
// sections stand in metres. The joint code and pivot travel with each vertex.
type Section=[number,number,number,number?,number?];
const enum Part { Body=0, Leg, Arm, Head, Wheel, Wing, Hoof, Chest, Tail, Work, Forearm }

export function figure(kind:string, detail:boolean):THREE.BufferGeometry {
  const pos:number[]=[], col:number[]=[], rig:number[]=[], index:number[]=[];
  let pivot:Vec3=[0,0,0], part=0;
  const joint=(code:number,x=0,y=0,z=0)=>{part=code;pivot=[x,y,z];};
  const pigment=new THREE.Color();
  function vertex(x:number,y:number,z:number,color:number,dyed=false) {
    pigment.setHex(color);
    pos.push(x,y,z);
    col.push(pigment.r,pigment.g,pigment.b,dyed?1:color===skin?2:color===hair?3:0);
    rig.push(...pivot,part);
  }
  function section(color:number, rows:Section[], sides=8, dyed=false) {
    const start=pos.length/3;
    for(let i=0;i<rows.length;i++){
      const [y,rx,rz,z=0,x=0]=rows[i];
      for(let j=0;j<sides;j++){
        const angle=Math.PI*2*j/sides;
        vertex(x+rx*Math.cos(angle),y,z+rz*Math.sin(angle),color,dyed);
        if(i>0){
          const a=start+(i-1)*sides+j,b=start+(i-1)*sides+(j+1)%sides;
          index.push(a,a+sides,b,b,a+sides,b+sides);
        }
      }
    }
    const last=start+(rows.length-1)*sides;
    for(let i=1;i<sides-1;i++)index.push(start,start+i,start+i+1,last,last+i+1,last+i);
  }
  function oval(color:number,x:number,y:number,z:number,rx:number,ry:number,rz:number,sides=8) {
    section(color,[[-1,.24],[-.55,.86],[.1,1],[.64,.8],[1,.22]].map(([h,r])=>
      [y+h*ry,rx*r,rz*r,z,x]),sides);
  }
  function rod(color:number,a:Vec3,b:Vec3,ra:number,rb=ra,n=6,dyed=false){
    const axis=new THREE.Vector3().fromArray(b).sub(new THREE.Vector3().fromArray(a)).normalize();
    const u=new THREE.Vector3(0,1,0);
    if(Math.abs(axis.y)>.96)u.set(1,0,0);
    u.cross(axis).normalize();
    const v=new THREE.Vector3().crossVectors(axis,u);
    const start=pos.length/3;
    for(let j=0;j<n;j++){
      const t=2*Math.PI*j/n;
      const offset=u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v,Math.sin(t));
      for(const end of [a,b]){
        const r=end===a?ra:rb;
        vertex(end[0]+r*offset.x,end[1]+r*offset.y,end[2]+r*offset.z,color,dyed);
      }
      const l=start+j*2,r=start+((j+1)%n)*2;
      index.push(l,r,l+1,r,r+1,l+1);
      if(j>0&&j<n-1)index.push(start,r,l,start+1,l+1,r+1);
    }
  }

  function person(seat?:[number,number]){
    const c=uniform[kind]??uniform.farmer;
    const soldier=kind==='guard'||kind==='soldier';
    const worker=kind==='potter'||kind==='merchant'||kind==='customer';
    const [rise,z]=seat??[0,0];
    const y=rise;
    joint(seat?Part.Body:Part.Chest);
    section(c,[[y+.71,.212,.157,z],[y+.96,.16,.122,z],[y+1.24,.197,.133,z+.008],
      [y+1.37,.237,.119,z],[y+1.445,.1,.093,z]],detail?10:5,!soldier);
    if(detail){
      if(!seat&&['merchant','customer','potter'].includes(kind)){
        section(c,[[.19,.259,.214,-.029],[.64,.232,.174,-.013],[.96,.171,.133]],12,true);
      }
      section(leather,[[y+.94,.177,.142,z],[y+1.006,.17,.135,z]],10);
      oval(0xb5904e,0,y+.975,z+.143,.047,.034,.012,6);
      if(!seat)oval(leather,-.185,y+.892,z+.036,.076,.094,.084,6);
      if(kind==='potter'||kind==='merchant'){
        section(0x916a4d,[[.54,.212,.052,.129],[.97,.162,.026,.13],[1.27,.12,.028,.131]],8);
      }
      if(kind==='guard'||kind==='customer'||kind==='soldier'){
        section(soldier?sable:0x5e493a,[[y+.37,.316,.098,z-.193],[y+.92,.245,.093,z-.16],
          [y+1.36,.259,.1,z-.081],[y+1.446,.122,.092,z-.04]],9,!soldier);
      }
      section(soldier?steel:linen,[[y+1.336,.204,.149,z],[y+1.396,.23,.139,z],[y+1.458,.096,.105,z]],10);
      if(!seat&&!soldier){
        // Folded collar, stitched centre seam and contrasting rolled hem.
        section(0xbba983,[[1.39,.214,.15,z],[1.417,.201,.135,z],[1.451,.111,.106,z]],10,true);
        rod(leather,[0,1.187,.151],[0,1.37,.151],.005,.014,4);
        for(let i=0;i<3;i++)
          rod(0xe4d2ab,[-.032,1.214+i*.042,.155],[.032,1.238+i*.042,.151],.005,.006,4);
        const hem=worker?.207:.726,w=worker?.264:.216,d=worker?.219:.159;
        section(0x5c5342,[[hem,w,d,worker?-.028:0],[hem+.037,w,d,worker?-.028:0]],10,true);
      }
      if(soldier){
        rod(linen,[0,y+1.061,z+.14],[0,y+1.27,z+.15],.012,.009);
        for(const side of [-1,1])for(let i=0;i<3;i++)
          rod(linen,[0,y+1.11+i*.052,z+.144],[side*(.077-.014*i),y+1.183+i*.046,z+.147],.009,.004,4);
      }
    }
    joint(Part.Head,0,y+1.42,z);
    if(detail){
      section(skin,[[y+1.384,.068,.071,z],[y+1.482,.065,.071,z],
        [y+1.488,.038,.049,z+.079],[y+1.52,.077,.089,z+.038],
        [y+1.584,.101,.114,z+.018],[y+1.621,.101,.111,z+.014],
        [y+1.642,.102,.116,z+.014],[y+1.691,.096,.108,z],[y+1.74,.06,.076,z]],12);
    }else{
      section(skin,[[y+1.39,.068,.071,z],[y+1.49,.07,.07,z+.012],[y+1.51,.074,.09,z+.038],
        [y+1.607,.101,.116,z+.015],[y+1.696,.096,.108,z],[y+1.74,.06,.076,z]],5);
    }
    section(soldier?steel:hair,[[y+1.559,.114,.091,z-.037],[y+1.659,.115,.132,z-.005],
      [y+1.731,.103,.112,z],[y+1.769,.036,.053,z]],detail?10:5);
    if(detail){
      section(skin,[[y+1.568,.017,.016,z+.131],[y+1.576,.02,.026,z+.133],
        [y+1.61,.012,.021,z+.12],[y+1.642,.009,.014,z+.117]],7);
      for(const side of [-1,1]){
        oval(skin,side*.098,y+1.59,z,.019,.032,.02,5);
        oval(0xe5d2b9,side*.039,y+1.615,z+.115,.019,.006,.008,6);
        oval(0x352820,side*.037,y+1.615,z+.121,.007,.0065,.005,5);
        if(!soldier&&kind!=='customer'){
          oval(hair,side*.094,y+1.621,z+.013,.018,.046,.023,6);
          oval(hair,side*.079,y+1.573,z-.058,.037,.086,.041,6);
        }
        rod(hair,[side*.021,y+1.638,z+.126],[side*.068,y+1.634,z+.098],.005,.004,4);
      }
      rod(0x875544,[-.024,y+1.54,z+.129],[.024,y+1.54,z+.129],.004);
      if(kind==='citizen'||kind==='merchant'){
        for(const x of [-.055,0,.055])
          oval(hair,x,y+1.669,z+.103-Math.abs(x)*.32,.038,.032,.029,6);
      }
      if(kind==='merchant'||kind==='farmer')
        section(0x5d4031,[[y+1.428,.042,.04,z+.076],[y+1.516,.085,.098,z+.04],[y+1.546,.095,.104,z+.029]],8);
      if(soldier){
        section(steel,[[y+1.641,.133,.154,z],[y+1.74,.119,.132,z],[y+1.873,.022,.035,z]],10);
        section(iron,[[y+1.641,.14,.157,z],[y+1.664,.139,.157,z]],10);
        for(const side of [-1,1])oval(steel,side*.103,y+1.576,z+.032,.018,.095,.055,6);
      }else if(kind==='farmer'||kind==='cart'){
        section(0xc9a55e,[[y+1.683,.254,.251,z],[y+1.712,.236,.241,z],
          [y+1.728,.134,.15,z],[y+1.82,.095,.11,z]],12);
      }else if(kind==='customer'){
        section(linen,[[y+1.357,.178,.1,z-.112],[y+1.508,.138,.109,z-.078],
          [y+1.664,.127,.144,z-.022],[y+1.736,.116,.127,z-.026],[y+1.783,.065,.079,z-.034]],10,true);
        section(0xb89c6d,[[y+1.669,.131,.148,z-.022],[y+1.694,.13,.149,z-.025]],10,true);
      }else if(kind==='merchant'||kind==='citizen'){
        section(kind==='merchant'?0x832e27:0x654e3b,[[y+1.675,.114,.14,z],[y+1.753,.145,.143,z],
          [y+1.806,.081,.087,z-.038,.028]],9,true);
      }
    }
    for(const side of [-1,1]){
      const x=.102*side;
      joint(seat?0:side*Part.Leg,x,.8,0);
      if(!seat){
        section(0x46403a,[[.095,.055,.061,.014,x],[.33,.072,.077,-.012,x],
          [.46,.068,.076,.025,x],[.839,.102,.107,0,x]],detail?7:4);
        if(detail){
          section(leather,[[.055,.066,.073,0,x],[.17,.063,.078,-.01,x],[.353,.081,.086,0,x]],7);
          section(leather,[[.012,.071,.133,.047,x],[.064,.074,.144,.051,x],[.133,.06,.081,0,x]],8);
        }
      }else{
        const sx=side*(kind==='rider'?.353:.16);
        rod(iron,[x,y+.83,z],[sx,y+.5,z+.265],.108,.081);
        rod(leather,[sx,y+.52,z+.265],[sx,y+.116,z+.156],.092,.061);
        if(detail)oval(leather,sx,y+.099,z+.227,.073,.072,.151);
      }
      const shoulder:Vec3=[side*.202,y+1.329,z];
      joint(seat?0:side*(worker?Part.Work:Part.Arm),...shoulder);
      const elbow:Vec3=[side*.261,y+1.061,z+(seat||kind==='potter'?.204:.062)];
      const hand:Vec3=seat?[side*.135,y+1.053,z+.503]:
        kind==='potter'?[side*.117,1.18,.534]:[side*.265,.821,.145];
      rod(c,shoulder,elbow,.092,.073,detail?8:4,!soldier);
      if(!seat&&kind!=='potter')joint(side*Part.Forearm,...shoulder);
      rod(soldier?steel:c,elbow,hand,.077,.045,detail?7:4,!soldier);
      if(detail){
        oval(skin,...hand,.044,.069,.042,7);
        oval(skin,hand[0]-side*.031,hand[1]+.006,hand[2]+.024,.019,.039,.023,5);
        joint(seat?0:side*(worker?Part.Work:Part.Arm),...shoulder);
        section(soldier?steel:c,[[y+1.27,.086,.093,z,side*.202],[y+1.351,.09,.092,z,side*.202],
          [y+1.409,.049,.062,z,side*.192]],7,!soldier);

      }
    }
  }

  function animal(z:number,coat:number){
    const horse=['horse','rider','cart'].includes(kind);
    joint(0);
    section(coat,[[.78,.16,.55,z],[.88,.275,.722,z],[1.17,.351,.886,z],
      [1.435,.265,.796,z],[1.51,.13,.69,z]],detail?12:6,true);
    if(detail){
      for(const end of [-1,1])oval(coat,0,1.147,z+end*.563,.329,.386,.371);
    }
    if(horse){
      rod(coat,[0,1.19,z+.52],[0,1.775,z+.966],.322,.17,detail?10:5,true);
      rod(coat,[0,1.775,z+.956],[0,1.49,z+1.369],.17,.095,detail?9:5,true);
      rod(hair,[0,1.46,z+.461],[0,1.928,z+.907],.108,.064,6);
    }else{
      const dog=kind==='dog',cow=kind==='cow';
      const poll=cow?1.32:1.67;
      rod(coat,[0,1.23,z+.52],[0,poll,z+.916],.298,.211,detail?9:5,true);
      section(coat,[[poll-.25,.145,.18,z+1.07],[poll,.223,.252,z+1.005],
        [poll+.158,.173,.19,z+.935]],detail?9:5,true);
      rod(dog?hair:0xad8465,[0,poll-.123,z+1.15],[0,poll-.17,z+1.37],.149,.104,7);
      if(detail)for(const side of [-1,1]){
        oval(iron,.147*side,poll+.015,z+1.174,.024,.024,.025,6);
        rod(coat,[side*.113,poll+.092,z+.934],[side*.28,poll+(dog?-.121:.18),z+.884],.09,.035);
        if(!dog)rod(linen,[side*.11,poll+.117,z+.907],[side*(cow?.361:.16),poll+(cow?.25:.45),z+.79],.067,.006);
      }
    }
    joint(Part.Tail,0,1.321,z-.79);
    rod(hair,[0,1.346,z-.796],[0,kind==='dog'?1.615:.49,z-(kind==='dog'?1.55:1.11)],.099,.039,6);
    joint(0);
    if(detail&&horse){
      oval(0x47372f,0,1.494,z+1.365,.116,.094,.129);
      if(kind!=='horse'){
        oval(0x774331,0,1.50,z-.01,.39,.111,.434);
        for(const side of [-1,1]){
          rod(leather,[side*.125,1.811,z+1.025],[side*.109,1.528,z+1.322],.019);
          rod(leather,[side*.119,1.535,z+1.322],[side*.205,1.576,z+.326],.012);
        }
      }
      for(const side of [-1,1]){
        rod(coat,[.09*side,1.85,z+.963],[side*.116,2.035,z+.956],.053,.009);
        oval(iron,.14*side,1.747,z+1.08,.023,.024,.024,6);
      }
    }
    for(const side of [-1,1])for(const end of [-1,1]){
      const x=side*.209,zz=z+end*.589;
      joint(end*side*Part.Hoof,x,.989,zz);
      section(coat,[[.075,.045,.054,zz,x],[.196,.051,.056,zz-.034,x],
        [.533,.076,.082,zz+end*.081,x],[.831,.108,.103,zz,x],[1.15,.151,.16,zz,x]],detail?7:4,true);
      if(detail)section(iron,[[.01,.082,.103,zz+.026,x],[.12,.065,.067,zz,x]],7);
    }
  }

  function wagon(){
    animal(1.6,0x775031);
    joint(0);
    for(const side of [-1,1]){
      rod(oak,[side*.48,1,-1.7],[side*.48,1,1.94],.06,.06,4);
      for(let j=0;j<3;j++)
        rod(oak,[side*.74,.87+j*.167,-2.69],[side*.74,.87+j*.167,-.33],.113,.113,4);
      const x=side*.895;
      joint(Part.Wheel,x,.55,-1.5);
      const rim=(a:number):Vec3=>[x,.55+.516*Math.cos(a),-1.5+.516*Math.sin(a)];
      const count=detail?20:8;
      for(let i=0;i<count;i++){
        const a=Math.PI*2*i/count;
        rod(iron,rim(a),rim(a+Math.PI*2/count),.048,.048,5);
        if(i%2===0)rod(oak,[x,.55,-1.5],rim(a),.034,.024,4);
      }
    }
    joint(0);
    rod(iron,[-1,.55,-1.5],[1,.55,-1.5],.105);
    for(let j=0;j<6;j++){
      const x=(j-2.5)*.24;
      rod(oak,[x,.809,-2.7],[x,.809,-.31],.161,.161,4);
    }
    for(const z of [-2.64,-.39])for(let j=0;j<3;j++)
      rod(oak,[-.74,.87+.167*j,z],[.74,.87+.167*j,z],.112,.112,4);
    for(const x of [-.32,.32])for(const z of [-2.1,-1.39])
      oval(0xbba478,x,1.253,z,.315,.366,.38,detail?9:5);
    person([.562,-.646]);
  }
  if(kind==='cart')wagon();
  else if(kind==='rider'){animal(0,umber);person([.73,-.057]);}
  else if(kind in uniform)person();
  else if(kind==='bird'){
    rod(iron,[0,0,-.262],[0,0,.24],.074,.039,5);
    for(const s of [-1,1]){
      joint(s*Part.Wing,.048*s,0,0);
      rod(iron,[s*.04,0,0],[s*.39,.051,.016],.092,.073,4);
      rod(iron,[s*.39,.051,.016],[s*.728,-.05,-.161],.073,.012,4);
    }
  }else{
    animal(0,kind==='goat'?0xb3a282:kind==='dog'?0x775d45:kind==='cow'?0x954e2f:umber);
  }
  const geo=new THREE.BufferGeometry();
  geo.setIndex(index);
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('pigment',new THREE.Float32BufferAttribute(col,4));
  geo.setAttribute('joint',new THREE.Float32BufferAttribute(rig,4));
  geo.computeVertexNormals();
  // Scale authored proportions and their joint pivots together.
  const scale:Vec3=kind==='child'?[.82,.79,.82]:kind==='dog'?[.41,.4,.48]:
    kind==='goat'?[.63,.61,.58]:kind==='cow'?[1.23,.84,1]:[1,1,1];
  geo.scale(...scale);
  const joints=geo.getAttribute('joint');
  for(let i=0;i<joints.count;i++)joints.setXYZ(i,joints.getX(i)*scale[0],joints.getY(i)*scale[1],joints.getZ(i)*scale[2]);
  return geo;
}
