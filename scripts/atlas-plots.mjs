import assert from 'node:assert/strict';
import { readFile, writeFile, copyFile } from 'node:fs/promises';

// Keep addresses and scale identical in the interactive 3D plan and in
// the illustrated catalogue. Embed the list for file:// access as well.
export async function writeAtlas(data, survey, out){
  const section=JSON.parse(await readFile('docs/validation/section-3019.21.json','utf8'));
  assert.equal(section.rings.length,data.levels.length+1);
  assert.equal(section.pinnacle,survey.citadel.summit);
  assert.equal(section.axis,survey.citadel.stations.tower[0]);
  for(const [i,[,,,,up,radius]] of data.levels.entries())
    assert.deepEqual(section.rings[i].slice(0,2),[radius,up]);
  data.section=section;
  const {homes,vacant}=JSON.parse(await readFile('assets/source/ward-plan.json','utf8'));
  const plots=[...homes,...vacant].map((p,index)=>{
    const number=index<homes.length?'house-'+String(index+1).padStart(3,'0'):
      'estate-'+String(index-homes.length+1).padStart(2,'0');
    const ring=survey.circles[p.level-1];
    const fixed=ring.fixedWorks[number],neighbour=ring.adjoining[number];
    assert(fixed>0&&neighbour>0,'Missing verified clearances at '+number);
    assert.equal(homes.length>index,p.floors>0);
    assert(p.height>0&&p.entry.length===4&&p.box.length===5);
    return {...p,id:number,fixed,neighbour};
  });
  for(const ring of survey.circles)assert.equal(
    plots.filter(p=>p.level===ring.circle).length,ring.buildings+ring.unoccupied);
  await copyFile('public/textures/city-plan.webp',out+'/roofs.webp');
  await writeFile('docs/seven-circles-data.js',
    '// Generated from the model and the capture cameras by scripts/plates.mjs.\n'+
    'window.sevenCircles = '+JSON.stringify(data,null,2)+';\n'+
    'window.sevenCircles.plots = [\n  '+plots.map(p=>JSON.stringify(p)).join(',\n  ')+'\n];\n');
}
