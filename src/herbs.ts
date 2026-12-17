import { BufferGeometry, Float32BufferAttribute } from 'three';

/** A small clump of early flowers and leaves. Each of the five stems
 * has a different lean. Distances are metres before instance scaling. */
export function floweringHerbs():BufferGeometry {
  const position:number[]=[],color:number[]=[],indices:number[]=[];
  const add=(x:number,y:number,z:number,r:number,g:number,b:number)=>{
    position.push(x,y,z);color.push(r,g,b);
    return position.length/3-1;
  };
  for(let j=0;j<5;j++){
    const a=j*2.4,dx=Math.cos(a),dz=Math.sin(a);
    const x=dx*.14,z=dz*.14;
    const h=.31+.14*Math.sin(3.87*j);
    const k=add(x*.55,-.02,z*.55,.021,.033,.006);
    add(x*.55+dz*.008,-.02,z*.55-dx*.008,.053,.092,.017);
    add(x+dz*.004,h,z-dx*.004,.17,.25,.035);
    add(x,h,z,.14,.23,.023);
    indices.push(k,k+1,k+2,k,k+2,k+3);
    for(const side of [-1,1]){
      const u=side*dz,v=-side*dx;
      const root=add(x*.61,h*.15,z*.61,.031,.094,.019);
      add(x+u*.061+dx*.037,h*.38,z+v*.061+dz*.037,.091,.21,.045);
      add(x+u*.134,h*.54,z+v*.134,.185,.32,.074);
      add(x+u*.061-dx*.037,h*.38,z+v*.061-dz*.037,.118,.25,.048);
      indices.push(root,root+1,root+2,root,root+2,root+3);
    }
    const centre=add(x,h,z,.91,.44,.035);
    for(let i=0;i<5;i++){
      const b=i*1.256637+a;
      const at=(f:number,w:number)=>add(x+Math.cos(f)*w,h+.011+.006*Math.cos(f-a),
        z+Math.sin(f)*w,.94,.91,.82);
      const q=at(b-.41,.026);
      at(b,.033);at(b+.41,.026);
      indices.push(centre,q,q+1,centre,q+1,q+2);
    }
  }
  const g=new BufferGeometry();
  g.setIndex(indices);
  g.setAttribute('position',new Float32BufferAttribute(position,3));
  g.setAttribute('color',new Float32BufferAttribute(color,3));
  g.computeVertexNormals();
  return g;
}

/** A wintered sedge tuft. The pale seed stems rise above shorter bent
 * leaves. The stems and their mirrored silhouettes share the same mesh. */
export function riverSedge():BufferGeometry {
  const position:number[]=[],colors:number[]=[],indices:number[]=[];
  for(let i=0;i<19;i++){
    const a=i*2.39996,u=Math.cos(a),v=Math.sin(a);
    const seed=i%6===0;
    const bend=seed?.11+.057*u:.18+.22*(1+Math.sin(i*3.17+.3));
    const height=(seed?1.04:.78)+.15*Math.cos(i*13.8);
    const w=seed?.007:.012+.007*v;
    const warm=seed||i%3===1;
    const k=position.length/3;
    for(let j=0;j<5;j++){
      const t=j*.25;
      const r=.108+bend*t*t;
      const light=.24+.76*t;
      const y=-.106+t*(height+.106)-(seed?0.:bend*.78*t**3);
      const width=w*(seed?(j===4?.49:1):1-.96*t*t);
      for(const side of [-1,1]){
        position.push(u*r-v*width*side,y,v*r+u*width*side);
        colors.push(light*(warm?.58:.23),light*(warm?.365:.322),light*(warm?.119:.072));
      }
      if(j){
        const m=k+j*2;
        indices.push(m-2,m-1,m,m,m-1,m+1);
      }
    }
    if(seed){
      const x=(.108+bend)*u,z=(.108+bend)*v;
      // Seed heads catch low sunlight even when the stems are edge-on.
      for(let j=0;j<2;j++){
        const f=position.length/3;
        const dx=j?u:v,dz=j?v:-u;
        position.push(x,height-.041,z, x+.019*dx,height+.031,z+.019*dz,
          x+.034*u,height+.176,z+.034*v,x-.019*dx,height+.041,z-.019*dz);
        colors.push(.17,.082,.032,.39,.21,.083,.76,.53,.26,.46,.31,.088);
        indices.push(f,f+1,f+2,f,f+2,f+3);
      }
    }
  }
  const g=new BufferGeometry();
  g.setIndex(indices);
  g.setAttribute('position',new Float32BufferAttribute(position,3));
  g.setAttribute('color',new Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  return g;
}

/** Dry blades spreading from a close basal rosette. The moss cushions sit
 * on the outward facing surface of an actual slab. Only the tips of the
 * older leaves curve back to the ground. Colour is in linear space. */
export function fellGrass():BufferGeometry {
  const p:number[]=[],col:number[]=[],tri:number[]=[];
  let seed=97432;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  for(let i=0;i<62;i++){
    const a=2.399963*i+.4*rnd(),u=Math.cos(a),v=Math.sin(a);
    const age=rnd(),stem=i%14===0;
    const h=stem?.42+.18*rnd():.15+.193*rnd()+.067*(1.-age);
    const bend=stem?.046+.041*rnd():.058+.23*age+.058*rnd();
    const width=stem?.004:.005+rnd()*.008;
    const root=.036*rnd();
    const twist=rnd()*1.2-.6;
    const green=!stem&&rnd()>.71;
    const light=.49+rnd()*.73;
    const tint=green?[.185,.225,.057]:[.424+.18*age,.315,.094+.054*age];
    for(let j=0;j<=4;j++){
      const t=.25*j, w=width*(1.-(stem?.33:.973)*t*t);
      const f=root+bend*t*(.35+.65*t);
      const y=-.049+(h+.049)*t-(stem?0.:age*h*.76*t*t*t);
      const gain=(.129+1.18*t)*light;
      const x=f*u+.024*t*t,z=f*v;
      const k=p.length/3;
      for(const sign of [-1,1]){
        p.push(x-sign*w*(v-twist*u*t),y+sign*w*twist*t,z+sign*w*(u+twist*v*t));
        col.push(gain*tint[0],gain*tint[1],gain*tint[2]);
      }
      if(j)tri.push(k-2,k-1,k,k,k-1,k+1);
      if(stem&&j===4){
        // Two rows of spikelets on the central culm.
        for(let q=0;q<7;q++){
          const b=q*2.39996,dx=Math.cos(b),dz=Math.sin(b),k=p.length/3;
          const start=h-.029+.0039*q;
          p.push(x,start,z,x+.009*dx-.004*dz,start+.019,z+.009*dz+.004*dx,
            x+.021*dx,start+.059,z+.021*dz,x+.009*dx+.004*dz,start+.019,z+.009*dz-.004*dx);
          col.push(.168,.112,.035,.48,.34,.109,.76,.58,.23,.33,.22,.061);
          tri.push(k,k+1,k+2,k,k+2,k+3);
        }
      }
    }
  }
  const g=new BufferGeometry();
  g.setIndex(tri);
  g.setAttribute('position',new Float32BufferAttribute(p,3));
  g.setAttribute('color',new Float32BufferAttribute(col,3));
  g.computeVertexNormals();
  return g;
}

/** Short irregularly cut leaves. Each patch covers about one sixth of
 * a square metre and grows from the negative side of the soil plane. */
export function shortGrass():BufferGeometry {
  const position:number[]=[],color:number[]=[],indices:number[]=[];
  let seed=673;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  for(let j=0;j<79;j++){
    const a=2.399963*j,d=.227*Math.sqrt((j+random())/79);
    const x=d*Math.cos(a),z=d*Math.sin(a),u=6.283185*random();
    const h=.034+.057*random(),w=.0014+.0027*random();
    const tipWidth=random()<.68?.58:.17;
    const r=.012+.037*random(),lean=.011*random(),dry=random()>.889;
    const k=position.length/3;
    const tint=.82+.37*random(),dx=Math.cos(u),dz=Math.sin(u);
    for(let step=0;step<3;step++){
      const v=step*.5,run=r*v*v;
      const value=tint*(step===0?.21:step===1?.75:1.42);
      for(const side of [-1,1]){
        const b=w*side*(step===2?tipWidth:1-.25*v);
        position.push(x+run*dx-b*dz+lean*v,h*v-.006,z+run*dz+b*dx);
        color.push(value*(dry?.297:.132),value*(dry?.251:.22),value*(dry?.08:.039));
      }
    }
    indices.push(k,k+1,k+2,k+2,k+1,k+3,k+2,k+3,k+4,k+4,k+3,k+5);
  }
  const g=new BufferGeometry();
  g.setIndex(indices);
  g.setAttribute('position',new Float32BufferAttribute(position,3));
  g.setAttribute('color',new Float32BufferAttribute(color,3));
  g.computeVertexNormals();
  return g;
}

/** A patch spans several roots. Each blade grows along a simple bending
 * curve, narrowing and twisting towards the tip. Sparse winter seed heads
 * lean with the stem. The caller varies the span and height separately. */
export function meadowGrass():BufferGeometry {
  const pos:number[]=[],col:number[]=[],tri:number[]=[];
  let seed=877;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  for(let root=0;root<11;root++){
    const angle=root*2.39996323;
    const run=.391*Math.sqrt((root+rand())/11);
    const x=run*Math.cos(angle),z=run*Math.sin(angle);
    const growth=.46+.64*rand(),age=rand();
    for(let i=0;i<6;i++){
      const a=i*2.4+angle+.47*rand(),dx=Math.cos(a),dz=Math.sin(a);
      const head=i===0&&root%4===0;
      const straw=head||age>.83||rand()>.848;
      const r=.084*rand(),tip=head?.11+.053*rand():.075+.213*rand();
      const h=growth*(head?1.04:.346+.429*rand());
      const fall=head?.034:.114+.47*rand();
      const width=head?.0027:.0025+.0045*rand();
      const twirl=1.84*(rand()-.5);
      const tint=straw?[.437,.339,.142]:[.129+.048*age,.232+.046*age,.037+.026*age];
      const tone=.57+.78*rand();
      for(let j=0;j<=4;j++){
        const t=j/4,along=r+tip*(.214*t+.786*t*t);
        const s=Math.sin(a+twirl*t),c=Math.cos(a+twirl*t);
        const y=-.058*(1.-t)+h*t*(1.-fall*t*t);
        const w=width*(1.-(head?.56:.967)*t*t);
        const g=tone*(.094+1.23*t*(1.39-.47*t));
        const u=x+dx*along,v=z+dz*along;
        const k=pos.length/3;
        for(const sign of [-1,1]){
          pos.push(u-sign*w*s,y,v+sign*w*c);
          col.push(g*tint[0],g*tint[1],g*tint[2]);
        }
        if(j)tri.push(k-2,k-1,k,k,k-1,k+1);
        if(head&&j===4){
          for(let m=0;m<6;m++){
            const start=pos.length/3,l=m*.0125,side=m%2?1:-1;
            const tx=u+l*dx*.243,tz=v+l*dz*.243;
            const w=side*(.015-.0012*m);
            pos.push(tx,y+l,tz,
              tx+dx*.008-dz*w*.64,y+l+.016,tz+dz*.008+dx*w*.64,
              tx+dx*.005-dz*w,y+l+.034,tz+dz*.005+dx*w,
              tx-dx*.006-dz*w*.64,y+l+.015,tz-dz*.006+dx*w*.64);
            col.push(.26,.177,.054,.51,.363,.16,.71,.582,.31,.566,.403,.141);
            tri.push(start,start+1,start+2,start,start+2,start+3);
          }
        }
      }
    }
  }
  const mesh=new BufferGeometry();
  mesh.setIndex(tri);
  mesh.setAttribute('position',new Float32BufferAttribute(pos,3));
  mesh.setAttribute('color',new Float32BufferAttribute(col,3));
  mesh.computeVertexNormals();
  return mesh;
}
