// Labels and survey checks for the east-west section. The pale line over
// the saddle is the projection of the winding road, including its bends.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const round=n=>+n.toFixed(2);
function openings(f,contours){
  const spans=[];
  let start;
  for(let u=0;u<=contours.length;u++){
    if(contours[u]?.length>2){
      start??=u;
    }else if(start!==undefined){
      const cross=contours[Math.floor((start+u)/2)];
      const x=round(f.left+(start+u)/2/f.scale);
      // Count only openings with both jambs. The chipped eastern arris
      // can cross a vertical ray many times just before the pier ends.
      if(contours[start-1]?.length&&contours[u]?.length)
        spans.push({x,floor:round(cross[1]),vault:round(cross[2]),width:round((u-start)/f.scale)});
      start=undefined;
    }
  }
  assert.equal(spans.length,5,'Check the sections through the prow '+JSON.stringify(spans));
  return spans.reverse().map((span,i)=>{
    const level=i+1;
    const floor=f.rings[level][1];
    // The exported pier extends just below the paving.
    assert(Math.abs(span.floor+.4-floor)<.01&&span.vault>floor+12);
    assert(Math.abs(span.width-12.6)<=1/f.scale+.001);
    return {level:level+1,...span};
  });
}

function key(f,citadel,road,ru){
  const {left,top,width,height,scale}=f;
  const X=x=>round((x-left)*scale),Y=y=>round((top-y)*scale);
  const local=(en,other)=>ru?other:en;
  const metres=h=>String(h).replace('.',local('.',','))+local(' m',' м');
  const paper='#f8f6ef',ink='#213b37',muted='#465f58',accent='#95451e',gold='#ffd699';
  const lines=[];
  function text(x,y,value,size=41,color=ink,anchor='start',display=false,space=0){
    const family=display?'Georgia,serif':'Arial,sans-serif';
    lines.push(`<text x="${X(x)}" y="${Y(y)}" font-family="${family}" font-size="${size}" text-anchor="${anchor}" fill="${color}" letter-spacing="${space}">${value}</text>`);
  }
  function line(a,b,c,d,color=muted,weight=2.7){
    lines.push(`<path d="M${X(a)} ${Y(b)}L${X(c)} ${Y(d)}" stroke="${color}" stroke-width="${weight}"/>`);
  }
  function pin(x,y,tx,ty,caption,h){
    const end=ty-(h===undefined?4:17);
    line(x,y,x,end);
    if(tx!==x)line(x,end,tx,end);
    lines.push(`<circle cx="${X(x)}" cy="${Y(y)}" r="6" fill="${accent}"/>`);
    text(tx,ty,caption,46,ink,'middle',true);
    if(h!==undefined)text(tx,ty-12,metres(h),37,accent,'middle');
  }
  const {fenHollen,street}=road;
  const [tower]=citadel.stations.tower;
  text(-433,316,local('MINAS TIRITH     /     WEST TO EAST','МИНАС-ТИРИТ     /     С ЗАПАДА НА ВОСТОК'),35,accent,'start',false,5);
  text(-434,289,local('The Hill of Guard and Mindolluin','Холм Стражи и Миндоллуин'),83,ink,'start',true);
  text(-433,271,local('A section through the White Tower, looking north','Разрез через Белую башню. Вид на север'),40,muted);
  pin(-462,240,-395,245,local('Mindolluin','Миндоллуин'));
  pin(-342,168,-342,209,local('Rath Dínen','Рат Динен'),street.height);
  pin(fenHollen[0],183,-171,225,local('Fen Hollen','Фен Холлен'),fenHollen[1]);
  line(tower+6,citadel.summit,14,citadel.summit);
  text(19,302,local('White Tower','Белая башня'),47,ink,'start',true);
  text(19,290,metres(citadel.summit),37,accent);
  pin(160,citadel.court,160,255,local('The lookout','Дозорная площадка'),citadel.court);
  pin(f.rings[0][0],29,310,78,local('Great Gate','Великие ворота'),0);
  const path=road.road.line.map(([x,y])=>X(x)+','+Y(y)).join(' ');
  for(const [color,weight,dash] of [[paper,13,'none'],[accent,7,'15 9']]){
    lines.push(`<polyline points="${path}" fill="none" stroke="${color}" stroke-width="${weight}" stroke-dasharray="${dash}"/>`);
  }
  for(const {level,x,vault,floor} of f.tunnels){
    text(x-12,(vault+floor)/2-2.7,['II','III','IV','V','VI'][level-2],35,gold,'end',true);
  }
  text(-480,100,local('The shoulder','Плечо горы'),55,paper,'start',true);
  line(-479,88,-466,88,paper,13);
  for(let n=0;n<3;n++)line(-478+4*n,88,-475.5+4*n,88,accent,7);
  text(-459,85,local('Descent from the sixth circle','Спуск с шестого яруса'),37,paper);
  text(-480,69,local(`${metres(f.roadLength)} along the road   /   ${metres(f.drop)} fall`,
    `По дороге ${metres(f.roadLength)}   /   перепад ${metres(f.drop)}`),39,gold);
  text(-220,100,local('The Hill of Guard','Холм Стражи'),55,paper,'start',true);
  text(-220,85,local('The street of tombs lies level','Улица гробниц проходит на высоте'),37,paper);
  text(-220,74,local('with the crest of the fifth wall.','гребня пятой стены.'),37,paper);
  text(18,100,local('The pier of rock','Каменный выступ'),55,paper,'start',true);
  text(18,85,local('Five arches carry the streets','Сквозь скалу идут пять проездов'),37,paper);
  text(18,74,local('of circles II to VI through the rock.','со второго по шестой ярус.'),37,paper);
  for(const m of [0,50,100]){
    line(-480+m,25,-480+m,32,paper,3);
    text(-480+m,14,m===100?metres(m):String(m),33,paper,'middle');
  }
  line(-480,27,-380,27,paper,4);
  text(-333,23,local('Height and distance at the same scale','Единый масштаб высоты и расстояния'),37,paper);
  text(-61,23,local(`View extends ${metres(f.far)} north of the cut`,
    `Видны постройки в пределах ${metres(f.far)} к северу от среза`),37,paper);
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${lines.join('')}</svg>`);
}

export async function shoulderPlate(plate,f,citadel,road,bed,contours){
  f.direction='North along -Z. Stations run west to east.';
  f.tunnels=openings(f,contours);
  f.street=road.street.height;
  f.drop=round(road.road.from-road.road.to);
  f.roadLength=road.road.length;
  assert.equal(f.drop,round(f.rings[5][1]-f.street));
  assert.equal(f.street,round(f.rings[4][1]+8.4));
  const stations=[-500,-450,-410,-390,-350,-310,-270,-230,-180,-140];
  f.terrain=stations.map(x=>{
    const u=Math.floor((x-f.left)*f.scale);
    return [round(f.left+(u+.5)/f.scale),round(bed[u])];
  });
  const dir=new URL('../docs/comparisons/defences/',import.meta.url);
  await mkdir(dir,{recursive:true});
  const annotate=ru=>plate.clone().flatten({background:'#f8f6ef'}).composite([{input:key(f,citadel,road,ru)}]);
  for(const [suffix,ru] of [['',false],['-ru',true]]){
    const file=fileURLToPath(new URL('mindolluin-section'+suffix+'.webp',dir));
    await annotate(ru).webp({quality:96,effort:5}).toFile(file);
  }
  if(process.env.MINAS_SECTION_RU)await annotate(true).png().toFile(process.env.MINAS_SECTION_RU);
}
