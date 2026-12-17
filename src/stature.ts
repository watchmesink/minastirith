import { MathUtils } from 'three';

// Metres in the standing bind pose. The limb meshes and the two shader
// passes use the same landmarks, before the instance's height is applied.
export const stature={
  ankle:.105, knee:.49, hip:.9,
  shoulder:1.36, elbow:1.073, elbowZ:-.024, wrist:.821, wristZ:.024,
  neck:1.42, child:.79,
} as const;

/** Fit the layers of the same pattern together, including the fastenings.
 * The skirt needs room for the stride even on a narrow frame. On horseback
 * keep the seat and the trailing edge of the cloak fitted to the saddle. */
export function fitClothes(pos:number[],first:number,halfSpan:number,rise:number,z:number){
  // The ungraded pattern measures 222 mm from the centre to the shoulder.
  const chest=halfSpan/.222;
  for(let i=first;i<pos.length;i+=3){
    const h=pos[i+1]-rise;
    const upper=MathUtils.smoothstep(h,.83,1.31);
    const body=MathUtils.smoothstep(h,.69,1.016);
    const width=MathUtils.lerp(.934,chest-.024*(1-upper),body);
    const depth=MathUtils.lerp(.965,chest+.046,body);
    const fit=rise?MathUtils.smoothstep(h,.82,1.07):1;
    pos[i]*=1+(width-1)*fit;
    // Raise the waist while letting the fabric slope from neck to arm.
    pos[i+1]+=fit*.039*MathUtils.smoothstep(h,.57,1.02)*(1-MathUtils.smoothstep(h,1.13,1.414))
      -.026*MathUtils.smoothstep(Math.abs(pos[i]),.086,.309)*MathUtils.smoothstep(h,1.14,1.398);
    pos[i+2]=z+(pos[i+2]-z)*(1+(depth-1)*fit);
  }
}
