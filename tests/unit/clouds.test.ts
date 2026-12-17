import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { columns, rows, gutter, shadowCells as cells, shadowSpan } from '../../assets/source/cumulus.json';
import sun from '../../assets/source/sun.json';

// Decode and inspect both large WebP atlases on machines with busy CPU cores.
describe('Horizon volume',{timeout:30000},()=>{
  it('joins both half panoramas throughout the footprint of a rough reflection',async()=>{
    const {info,data}=await sharp('public/textures/cumulus.webp').ensureAlpha().raw().toBuffer({resolveWithObject:true});
    const stride=columns/2+2*gutter;
    expect([info.width,info.height]).toEqual([stride,rows*2]);
    // The highest usable mip must end on a whole row at the equator.
    expect(Math.log2(gutter)%1).toBe(0);
    expect(rows%gutter).toBe(0);
    expect(stride%gutter).toBe(0);
    const covered=[0,0], colour=[0,0,0];
    let mismatched=0,clipped=0;
    for(let i=0;i<rows*2;i++){
      const row=4*i*stride,other=4*((i+rows)%(2*rows))*stride;
      for(let j=0;j<stride;j++){
        const a=row+4*j;
        if(j<gutter||j>=stride-gutter){
          const b=other+4*(j<gutter?j+columns/2:j-columns/2);
          // WebP discards hidden RGB where opacity is zero.
          if((data[a+3]||data[b+3])&&data.readUInt32LE(a)!==data.readUInt32LE(b))mismatched++;
        }else if(data[a+3]){
          if(i%rows===0||i%rows===rows-1)clipped++;
          if(data[a+3]>192){
            covered[Number(i>=rows)]++;
            for(let c=0;c<3;c++)colour[c]+=Math.abs(data[a+c]-data[a+(c+1)%3]);
          }
        }
      }
    }
    expect(mismatched).toBe(0);
    expect(clipped).toBe(0);
    expect(Math.min(...covered)).toBeGreaterThan(columns*rows*.05);
    expect(Math.min(...colour)/(covered[0]+covered[1])).toBeGreaterThan(1);
  });

  it('casts each channel of the same volume away from its own sun',async()=>{
    const {info,data}=await sharp('public/textures/cumulus-shade.webp').removeAlpha().raw().toBuffer({resolveWithObject:true});
    expect([info.width,info.height,info.channels]).toEqual([cells,cells,3]);
    const centres=[sun.morning,sun.daylight,sun.evening].map((angles,k)=>{
      let sum=0,x=0,z=0;
      for(let i=0;i<cells*cells;i++){
        const a=data[3*i+k];
        x+=a*(i%cells+.5-cells/2);
        z+=a*(Math.floor(i/cells)+.5-cells/2);
        sum+=a;
      }
      expect(sum/(255*cells*cells)).toBeGreaterThan(.1);
      const [az,el]=angles.map(a=>a*Math.PI/180);
      const f=shadowSpan/(cells*sum);
      return {x:x*f,z:z*f,dx:-Math.cos(az)/Math.tan(el),dz:-Math.sin(az)/Math.tan(el)};
    });
    // The unknown horizontal cloud centroid cancels out on subtraction.
    // The inferred effective height is between the base and the crowns.
    for(const [i,s] of centres.entries()){
      const t=centres[(i+1)%3];
      const x=s.x-t.x,z=s.z-t.z,u=s.dx-t.dx,v=s.dz-t.dz;
      const travel=(x*u+z*v)/Math.hypot(u,v);
      expect(travel/Math.hypot(x,z)).toBeGreaterThan(.98);
      const height=travel/Math.hypot(u,v);
      expect(height).toBeGreaterThan(1070);
      expect(height).toBeLessThan(4000);
    }
  });
});
