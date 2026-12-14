import { Box3, BufferAttribute, BufferGeometry, InstancedMesh, Mesh, Sphere, Vector3 } from 'three';

/** Separate index buffers reference the same attributes. The eye, the
 * reflected camera and each light frustum can reject a different subset.
 * The original mesh retains its transform, tags and group visibility.
 */
export function splitDrawCells(mesh:Mesh):void {
  const source=mesh.geometry;
  const ends:unknown=source.userData.drawCells;
  const index=source.index;
  if(!Array.isArray(ends)||ends.length<2||!index||mesh instanceof InstancedMesh||
      source.groups.length||Array.isArray(mesh.material)||ends.at(-1)!==index.count)return;
  if(!ends.every((end,i)=>Number.isInteger(end)&&!(end%3)&&end>(i?ends[i-1]:0)))return;
  const point=new Vector3(),position=source.getAttribute('position');
  let start=0;
  for(const end of ends){
    const geometry=new BufferGeometry();
    for(const key of Object.keys(source.attributes))geometry.setAttribute(key,source.getAttribute(key));
    const slice=index.array.subarray(start,end);
    geometry.setIndex(new BufferAttribute(slice,1));
    // computeBoundingSphere scans *all* shared vertices. Bound by the
    // indexed vertices instead, including those on the edge of a cell.
    const bounds=new Box3();
    for(let i=0;i<slice.length;i++)bounds.expandByPoint(point.fromBufferAttribute(position,slice[i]));
    geometry.boundingBox=bounds;
    geometry.boundingSphere=bounds.getBoundingSphere(new Sphere());
    if(start===0)mesh.geometry=geometry;
    else{
      const cell=new Mesh(geometry,mesh.material);
      cell.name=mesh.name+' · '+start;
      cell.layers.mask=mesh.layers.mask;
      cell.renderOrder=mesh.renderOrder;
      cell.castShadow=mesh.castShadow;
      cell.receiveShadow=mesh.receiveShadow;
      mesh.add(cell);
    }
    start=end;
  }
}
