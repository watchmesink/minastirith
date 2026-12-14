import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';

/**
 * Small plants of the woods in IV.4. Distances are in metres, colours
 * linear. Each plant has one root and can turn with its own local slope.
 * No flower or leaf needs a billboard or a new texture unit.
 */
type RGB=[number,number,number];
export const flora=['primrose','anemone','asphodel','sage','litter'] as const;
export type Plant=typeof flora[number];

const golden=2.39996323;
const up=new Vector3(0,1,0);
const radial=(a:number,r:number,h:number)=>new Vector3(Math.cos(a)*r,h,Math.sin(a)*r);
const stem:RGB=[.112,.181,.024];
const leaf:RGB=[.078,.168,.026];

export function woodlandPlant(kind:Plant):BufferGeometry {
  const pos:number[]=[],colour:number[]=[],index:number[]=[];
  let seed=67+flora.indexOf(kind)*48641;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  function point(p:Vector3,c:RGB,tone=1){
    pos.push(p.x,p.y,p.z);
    colour.push(c[0]*tone,c[1]*tone,c[2]*tone);
    return pos.length/3-1;
  }
  function stalk(p:Vector3,q:Vector3,width:number,c:RGB=stem){
    const along=q.clone().sub(p).normalize();
    const u=new Vector3(along.y,-along.x,0).normalize();
    const v=new Vector3().crossVectors(along,u);
    const start=pos.length/3;
    for(let i=0;i<3;i++){
      const a=i*2.0943951;
      const r=u.clone().multiplyScalar(width*Math.cos(a)).addScaledVector(v,width*Math.sin(a));
      const k=point(p.clone().add(r),c,.39);
      point(q.clone().addScaledVector(r,.65),c,1.08);
      const n=start+(2*i+2)%6;
      index.push(k,n,n+1,k,n+1,k+1);
    }
  }

  // A folded blade with a pale raised vein. Radial growth starts low,
  // then turns over. A longer arc gives the recurved leaves of asphodel.
  function blade(base:Vector3,a:number,r:number,h:number,bend:number,w:number,c:RGB,gain=1){
    const u=radial(a,1,0),v=radial(a+1.57079633,1,0);
    const keel=point(base,c,.31*gain);
    for(let j=1;j<=2;j++){
      const t=j/3,width=w*(j===1?.71:1);
      const mid=base.clone().addScaledVector(u,r*t*(.65+.35*t)).addScaledVector(up,h*t+4*bend*t*(1-t));
      const roll=.45-rnd()*.9;
      const k=point(mid.clone().addScaledVector(v,-width).addScaledVector(up,-width*(.32+roll)),c,(.39+.61*t)*gain);
      point(mid,c,(.83+.58*t)*gain);
      point(mid.clone().addScaledVector(v,width).addScaledVector(up,width*(roll-.32)),c,(.47+.66*t)*gain);
      if(j===1)index.push(keel,k,k+1,keel,k+1,k+2);
      else index.push(k-3,k,k+1,k-3,k+1,k-2,k-2,k+1,k+2,k-2,k+2,k-1);
    }
    const tip=point(base.clone().addScaledVector(u,r).addScaledVector(up,h),c,1.25*gain);
    index.push(tip-3,tip,tip-2,tip-2,tip,tip-1);
  }

  // The axis is the direction in which a bloom opens. Multiple plants
  // have different inclinations even within the same instanced patch.
  function bloom(base:Vector3,axis:Vector3,n:number,size:number,tint:RGB,notch=false){
    const u=new Vector3().crossVectors(axis,up).normalize();
    const v=new Vector3().crossVectors(axis,u);
    const centre=point(base,[.86,.34,.028]);
    const phase=rnd()*6.283185;
    const spread=(notch?.61:.51)*6.283185/n;
    for(let j=0;j<n;j++){
      const a=phase+6.283185*j/n;
      const r=size*(.87+.22*rnd());
      const lip=(kind==='asphodel'?.42:.17)+.18*rnd();
      const p=(s:number,l:number,h:number,light:number)=>point(base.clone()
        .addScaledVector(u,Math.cos(a+s)*r*l).addScaledVector(v,Math.sin(a+s)*r*l)
        .addScaledVector(axis,h*r),tint,light);
      const k=p(-spread,.68,lip*.58,.86);
      if(notch){
        p(-spread*.48,1.,lip,1.04);p(0,.82,lip*.76,.97);p(spread*.48,1.,lip,1.09);
        p(spread,.68,lip*.58,.86);
        index.push(centre,k,k+1,centre,k+1,k+2,centre,k+2,k+3,centre,k+3,k+4);
      }else{
        p(0,1.,lip,1.06);p(spread,.68,lip*.58,.89);
        index.push(centre,k,k+1,centre,k+1,k+2);
      }
    }
  }
  const root=new Vector3(0,-.013,0);
  if(kind==='primrose'){
    for(let i=0;i<13;i++)
      blade(root,i*golden,.089+.083*rnd(),.022+.054*rnd(),.036,.025+.013*rnd(),leaf,.67+.61*rnd());
    for(let i=0;i<6;i++){
      const a=i*golden,t=radial(a,.023+.066*rnd(),.108+.068*rnd());
      stalk(root,t,.00172);
      bloom(t,radial(a,.42+.98*rnd(),1).normalize(),5,.024,[.986,.841,.323],true);
    }
  }else if(kind==='anemone'){
    for(let i=0;i<3;i++){
      const a=i*golden;
      const t=radial(a,.044+.057*rnd(),.14+.087*rnd());
      const joint=root.clone().lerp(t,.58);
      stalk(root,t,.00166);
      // Three bracts, each cut into fingers below the single bloom.
      for(let j=0;j<3;j++){
        const s=a+j*2.0943951;
        const knuckle=joint.clone().add(radial(s,.031,.009));
        blade(joint,s,.039,.012,.002,.003,leaf);
        for(let l=-1;l<=1;l++)blade(knuckle,s+.61*l,l?.039:.052,.012,.008,.01,leaf,.85+.3*rnd());
      }
      bloom(t,radial(a,.34+1.37*rnd(),1).normalize(),i===1?10:7,.026,i===1?[.196,.29,.88]:[.91,.889,.85]);
    }
  }else if(kind==='asphodel'){
    for(let i=0;i<17;i++){
      const age=rnd();
      blade(root,i*golden,.083+.26*age,.54-.407*age+.074*rnd(),.126,.013,[.053,.111,.047],.65+.51*rnd());
    }
    const apex=radial(.34,.119,.907);
    stalk(root,apex,.0064);
    // Flowers open first at the base of the raceme. Above them sit
    // short, tapering buds with a greenish brown rib.
    for(let i=0;i<22;i++){
      const a=i*golden,t=i/22;
      const stemBase=root.clone().lerp(apex,.62+.379*t);
      const bud=stemBase.clone().add(radial(a,.067-.055*t,.013+.029*t));
      stalk(stemBase,bud,.0028,[.217,.226,.069]);
      if(i<14)bloom(bud,radial(a,1,-.38+1.49*t).normalize(),6,.023,[.998,.963,.877]);
      else{
        const q=bud.clone().add(radial(a,.014*(1-t),.022-.016*t));
        stalk(bud,q,.0084-.003*t,[.841,.796,.562]);
      }
    }
  }else if(kind==='sage'){
    for(let i=0;i<4;i++){
      const a=i*golden,t=radial(a,.079+.113*rnd(),.372+.175*rnd());
      stalk(root,t,.0031);
      for(let j=0;j<6;j++){
        const s=a+j*1.570796;
        const b=root.clone().lerp(t,.136+.077*j);
        for(const k of [s,s+Math.PI])blade(b,k,.069+.043*rnd(),.044,.023,.019,[.088,.14,.067],.69+.38*rnd());
      }
      for(let j=0;j<5;j++){
        const loc=root.clone().lerp(t,.609+.097*j);
        for(let k=0;k<4;k++){
          const s=a+j*1.57+k*1.570796;
          const c:RGB=[.193,.153,.553];
          const m=point(loc,[.104,.094,.152]);
          point(loc.clone().add(radial(s-.42,.015,.013)),c);
          point(loc.clone().add(radial(s,.015,.022)),[.47,.411,.791]);
          point(loc.clone().add(radial(s+.42,.015,.013)),c);
          point(loc.clone().add(radial(s,.025,.004)),[.35,.312,.741]);
          index.push(m,m+1,m+2,m,m+2,m+3,m,m+3,m+4,m,m+4,m+1);
        }
      }
    }
  }else{
    // Curled leaves and paired, broken twigs on the litter layer.
    for(let i=0;i<22;i++){
      const b=radial(i*golden,.35*rnd(),-.002);
      blade(b,rnd()*6.283,.048+.064*rnd(),.004+.028*rnd(),.008+.017*rnd(),.011+.016*rnd(),
        i%3?[.137,.068,.018]:[.27,.191,.054],.56+.83*rnd());
    }
    const a=radial(.34,.201,.008),b=radial(3.27,.113,.016);
    stalk(a,b,.0067,[.125,.082,.041]);
    stalk(a.clone().lerp(b,.56),radial(2.42,.145,.041),.004,[.142,.1,.047]);
  }
  const mesh=new BufferGeometry();
  mesh.setIndex(index);
  mesh.setAttribute('position',new Float32BufferAttribute(pos,3));
  mesh.setAttribute('color',new Float32BufferAttribute(colour,3));
  mesh.computeVertexNormals();
  mesh.computeBoundingBox();
  return mesh;
}
