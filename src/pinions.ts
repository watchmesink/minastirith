/** The high helms of the Citadel have white sea-bird wings rising
 * above the long cheek pieces (ROTK V.1). The particular arrangement
 * of the feathers, quills and folded coverts is a reconstruction.
 * Coordinates share the same pivot and animation as the head. */
type Vertex=(x:number,y:number,z:number,color:number,dyed?:boolean)=>void;

export function pinions(side:number,y:number,z:number,vertex:Vertex,count:()=>number,index:number[],detail=true):void {
  // One long row folds under two successively shorter fans. The curve
  // turns from the brow towards the nape. Its tangent and the direction
  // across the vane are orthogonal in the local sweep plane.
  for(let layer=0;layer<(detail?3:1);layer++){
    const n=layer===0?9:7;
    for(let j=0;j<n;j++){
      const u=j/(n-1),angle=.119+u*1.177+.069*layer;
      const s=Math.sin(angle),c=Math.cos(angle);
      const length=(.255-.054*u+.009*Math.sin(j*2.648))*[1,.643,.404][layer];
      const width=(.028-.003*u)*[1,.947,.716][layer];
      const levels=!detail?[0,.57,1]:layer===0?[0,.26,.473,.691,.832,.927,.984,1]:[0,.33,.66,.881,.974,1];
      const start=count();
      for(let row=0;row<levels.length;row++){
        const t=levels[row],rise=Math.sin(t*Math.PI);
        const spread=width*(.264*(1-t)+Math.pow(rise,.66)*(.61+.44*t)+.017);
        const turn=length*t;
        const lateral=.024*t+.009*rise;
        const lift=.016*layer*(.352+.68*rise)+.006*u;
        // Model both vanes and a narrow raised rachis. The outer edge
        // of one pinion passes behind the leading edge of the next.
        for(const [across,height,tint] of [
          [-1,-.39,0xb0b3a9],[-.068,.079,0xe5e5db],[0,.186,0xfffaea],
          [.083,.096,0xf6f4e8],[1,.123,0xd5dace],[.074,-.037,0xc1c7c3],[-.13,-.098,0xc9cdc5]
        ]){
          const trim=across*spread;
          const sweep=s*turn+trim*c-.016*rise+.018*t*t;
          const h=height*spread+lift;
          const dx=.113+.005*u+.35*sweep+lateral+.937*h;
          const dy=1.673-.027*u+turn*c-trim*s+.017*rise-.004*across*across*rise;
          const dz=.031-.044*u-.937*sweep-.047*t*t+.35*h;
          vertex(side*dx,y+dy,z+dz,tint);
        }
        if(!row)continue;
        for(let k=0;k<7;k++){
          const a=start+7*(row-1)+k,b=start+7*(row-1)+(k+1)%7;
          if(side>0)index.push(a,b,a+7,b,b+7,a+7);
          else index.push(b,a,a+7,b+7,b,a+7);
        }
      }
      // The tips are abruptly narrower than a millimetre.
      const top=start+(levels.length-1)*7;
      for(let k=1;k<6;k++) {
        if(side>0)index.push(top,top+k,top+k+1,start,start+k+1,start+k);
        else index.push(top,top+k+1,top+k,start,start+k,start+k+1);
      }
    }
  }
}
