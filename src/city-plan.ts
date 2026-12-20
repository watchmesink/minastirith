import { address, describe, floorArea, houseId, houseName, numerals, plan, plots, type Point, type SiteBox } from './districts';
import { assetURL, type SceneManifest } from './types';

// The first and last parts of an entry identify the geometry and the
// matching camera. The explanatory text distinguishes sources from choices.
interface Site {
  name:string;
  location:Point;
  view:string;
  text:string;
  source:string;
  shape?:string;
}
const atlas=import.meta.env.DEV?'./docs/seven-circles.html':'./Seven-Circles.html';
const book='The Return of the King · V.1';
const sketch='Sauron Defeated · Many Partings';
const inference='Reconstruction';
const nearby:Record<string,string>={
  'gate-gallery':'gate','bastion-watch':'bastions','playing-green':'guesthouse',
  'lamp-shop':'lampwrights',windlass:'well','gate-porter':'fen-hollen',
  'western-ramparts':'hallows','silent-way':'hallows','stewards-porch':'stewards',effigies:'stewards',
};
const sites:Site[]=[
  {name:'The Tower Hall',location:[-11,0],shape:'hall',view:'throne',source:book,
    text:'The Hall lies under the White Tower. Its doors open east towards the fountain. The tower rises fifty fathoms above the court.'},
  {name:'The King’s House',location:[-60,0],shape:'residence',view:'kings-house',source:sketch,
    text:'Christopher Tolkien’s account of the sketch places the residence west of the Tower Hall. The size of the house and its passage are inferred.'},
  {name:'Merethrond',location:[-15,-39],shape:'feast',view:'merethrond',source:sketch,
    text:'The great hall of feasts stands to the north of the Tower Hall in the account of the sketch. Its portico and roof are a reconstruction.'},
  {name:'Court of the Fountain',location:[38.5,0],shape:'lawn',view:'tree',source:book,
    text:'A dead White Tree hangs over the pool on a green sward surrounded by white paving. The shape of the lawn is inferred.'},
  {name:'The Seventh Gate',location:[89,0],shape:'gate',view:'seventh-gate',source:book+' · Many Partings',
    text:'A lamp-lit slope leads through the rock to the last gate. One of the seven wall towers stands by it. The gate looks east.'},
  {name:'Northern chamber',location:[-16,-65],shape:'chamber',view:'north-room',source:book,
    text:'Gandalf and Pippin reach their lodging by narrow ways. Its three windows face north. The exact address is inferred.'},
  {name:'The north windows',location:[-18.7,-72.75],view:'north-window',source:book,
    text:'A bench stands in the chamber. From above the deep sill, the upper Anduin can be seen beyond the wall. The position and height of the sill are inferred.'},
  {name:'The guard mess',location:[13,-64.46],shape:'mess',view:'mess',source:book,
    text:'The guard has its own mess. Here it occupies a small house off the street on the north side. Its size and position are inferred.'},
  {name:'South cloister',location:[0,58],shape:'cloister',view:'cloister',source:inference,
    text:'Three covered walks shelter a court beside the southern lodgings. The exact use of this side of the Citadel is unknown.'},
  {name:'The north way',location:[5,-28],view:'north-way',source:book,
    text:'From the hall, a narrow street leads north to the lodging and its stair. The bends follow gaps between reconstructed buildings.'},
  {name:'The buttery',location:[-8.75,-22.96],view:'stores',source:book,
    text:'A flight of steps from the north side of the Tower leads down to stores beneath it. The mark is on the entrance to the stair.'},
  {name:'The southern tower',location:[3.66,80.27],view:'wall-walk',source:sketch,
    text:'Seven equally spaced towers mark the curtain of the Citadel. Their dimensions, lanterns and the view towards the southern range are reconstructed.'},
  {name:'The upper battlement',location:[246.34,0],view:'lookout',source:book,
    text:'The rock rises to court level. A stone seat in an eastern embrasure overlooks the field and the roads to the Great Gate.'},
  {name:'The Prow Passage',location:[81.4,20.33],view:'prow-passage',source:inference,
    text:'The watch leaves the Court of the Fountain by a small gate south of the Seventh Gate. The path runs beside the open cutting and joins the central walk to the stone seat.'},
];

export const levels=[
  ['The first circle','The widest circle contains several streets. The Old Guesthouse stands on the broad approach to the Great Gate. Lanes pass under arches between the tenements.','tenements'],
  ['The paved way','The second gate faces partly south. The street crosses the rock through the first of five arched tunnels, then turns towards the northern ascent.','paved-way'],
  ['The market quarter','The third gate faces partly north. Market stalls occupy an opening on the street in this reconstruction. The location of the market is inferred.','market'],
  ['The fourth circle','The road turns south again. Shorter frontages leave room for the narrower street. Workshops and galleries occupy some of the space below the climb.','fourth-street'],
  ['The fifth circle','The gate faces north. At the back of the hill the shoulder reaches the height of this wall. The Hallows lie beyond the city.','fifth-street'],
  ['The sixth circle','The Houses of Healing and their lawns lie to the south. The stables serve the messengers. Fen Hollen opens westwards onto the road to the Hallows.','healing'],
  ['The Citadel','Seven towers stand within the circuit. Tolkien’s account and notes on his sketch fix the main buildings in relation to each other. Their outlines and distances are inferred.','seventh-plan'],
] as const;
const names=['First','Second','Third','Fourth','Fifth','Sixth','Seventh'];
function gateway(level:number):Site{
  const num=names[level-1],side=level%2?'north':'south';
  return {
    name:num+' Gate',location:plan.tiers[level-2].climb.at(-1)!,
    view:num.toLowerCase()+'-gate',source:book,
    text:`The gate faces partly ${side}. A rising road approaches it from the circle below. The height and architectural form are inferred.`,
  };
}
export const markers:Site[][]=[
  [{name:'The Great Gate',location:[316,0],view:'gate',source:book,text:'The Great Gate faces east in the smooth black outer wall. A broad open court lies behind it.'},
   {name:'The City Wall',location:[303.22,95.07],view:'outwall',source:'The Return of the King · V.4',text:'The outward face is dark and smooth. The rectangular towers and the pale stonework on the inside are inferred.'},
   {name:'Old Guesthouse',location:[280,15.8],view:'guesthouse',source:book,text:'Two wings enclose a narrow lawn and face Rath Celerdain. The position south of the street is inferred.'},
   {name:'Lampwrights’ Street',location:[287,-11],view:'lampwrights',source:book,text:'The broad street leads to the Great Gate. Its name is attested. The lampmaker’s display in the arcade is an interpretation.'},
   {name:'A divided house',location:[-106.66,-247.93],view:'north-row',source:inference,text:'An outer stair gives access to the upper rooms of House 294. This address is part of the model’s survey.'},
   {name:'A covered lane',location:[267,-68],view:'arcade',source:inference,text:'Cross lanes link two streets of the first circle. This arch carries a private gallery above a public way.'},
   {name:'The bastions',location:[324,36],view:'bastions',source:'The Return of the King · V.4',text:'Two projecting works guard the road at the gate. The open throats join the wall walk. The arrangement of the bastions is reconstructed.'}],
  [gateway(2),{name:'The northward ascent',location:[150,-151],view:'paved-way',source:book,
   text:'The ascent to the third gate is on the north side. The rate of climb and the vaults beside the ramp are inferred.'},
   {name:'The tower passage',location:plan.defences.drums[0].centre,view:'tower-passage',source:inference,
    text:'The wall walk continues beneath the upper chamber of the tower. Patrols turn towards the vault on either side.'}],
  [gateway(3),{name:'The market',location:[198.45,48.12],view:'market',source:inference,text:levels[2][1]},
   {name:'The stalls',location:[189.77,79.12],view:'stalls',source:inference,text:'Canvas shades the traders’ counters. The street and the space for carts are kept open.'},
   {name:'Street well',location:[162.665,121.111],view:'well',source:inference,text:'The well marks the end of the line of stalls, beside an opening to the third street.'}],
  [gateway(4),{name:'Southern shops',location:[108,132],view:'fourth-street',source:inference,text:levels[3][1]}],
  [gateway(5),{name:'The fifth street',location:[96,-110],view:'fifth-street',source:inference,text:levels[4][1]}],
  [{name:'Houses of Healing',location:[26,92],view:'healing',source:'The Return of the King · V.8',text:'The houses and gardens lie on the southern side. The taller ward has a chamber looking east across the fields.'},
   {name:'The riders’ lodgings',location:[-32,-91],view:'messengers',source:book,text:'The stables for errand-riders belong to the sixth circle. Their position on its northern street is inferred.'},
   {name:'Service court',location:[8.11,-100.35],view:'service-yards',source:inference,text:'A small wing opens onto a paved yard. A clear route leads from the street to the main door under the gallery. These wings are excluded from the housing estimate.'},
   {name:'Fen Hollen',location:[-134,0],view:'fen-hollen',source:'The Return of the King · V.4',text:'The Closed Door is in the rearward wall. The Silent Street lies down the winding way beyond it.'},
   gateway(6),
   {name:'The last ascent',location:[112,40],view:'viaduct',source:book,text:'The gradient towards the lamp-lit way within the rock is described. The approach on a viaduct and the two bends under the spur are inferred.'},
   {name:'The eastern chamber',location:[35,89],view:'ward',source:'The Return of the King · VI.5',text:'A chamber with a view to the east is provided at the Houses of Healing. Its exact position, furnishings and two windows are inferred.'},
   {name:'The greensward',location:[1,121],view:'greensward',source:'The Return of the King · VI.5',text:'Patients may walk in a garden here and look out from the wall. The paths, seats and choice of trees are a reconstruction.'},
   {name:'Rath Dínen',location:[-309,-3],view:'hallows',source:'The Return of the King · V.1, V.4, V.7',
    text:'The road leaves the sixth circle and descends from Fen Hollen to the height of the fifth wall. Here a second gate marks the threshold of the Silent Street. That gate is inferred.'},
   {name:'House of the Stewards',location:plan.defences.stewards,view:'stewards',source:'The Return of the King · V.4, V.7',
    text:'Across the court from the House of the Kings, the porch faces the road. The chamber and its marble tables follow the text. Its precise position, windows and ornament are reconstructed.'}],
  sites,
];
const svgNS='http://www.w3.org/2000/svg';
const round=(v:number)=>Number(v.toFixed(3));
const xy=(p:Point)=>p.map(round).join(' ');
const snap=(p:Point[])=>p.map(xy).join('L');
function siteKey(level:number,view:string){
  return markers[level-1].findIndex(s=>s.view===view);
}
const polygon=(p:Point[])=>'M'+p.map(xy).join('L')+'Z';
const radial=(r:number,a:number):Point=>[r*Math.cos(a),r*Math.sin(a)];
const arc=(r:number,a:number,b:number)=>`M${xy(radial(r,a))}A${r} ${r} 0 ${b-a>Math.PI?1:0} 1 ${xy(radial(r,b))}`;
function rect([x,z,w,d,yaw]:SiteBox,left=-w/2,back=-d/2,width=w,depth=d):string {
  const u=Math.cos(yaw),v=Math.sin(yaw);
  return polygon([[left,back],[left+width,back],[left+width,back+depth],[left,back+depth]]
    .map(([i,j]):Point=>[x+i*u+j*v,z-i*v+j*u]));
}

function homeShape(index:number):string {
  const p=plots[index],box=p.box,[,,w,d]=box;
  let body=rect(box);
  if(p.court){
    const [span,rear]=p.court;
    body+=rect(box,-span/2,rear-d/2,span,d-rear);
  }
  const base=`<path d="${body}" fill-rule="evenodd"/>`;
  let extra='';
  if(p.wing)extra=`<path class="plan-extension" d="${rect(box,-w/2,d/2,p.wing[0],p.wing[1])}"/>`;
  if(p.stair)extra=`<path class="plan-stair" d="${rect(box,-w/2,d/2,p.stair[0],p.stair[1])}"/>`;
  const style=p.court?'vacant':p.floors>=6?'high':p.floors>=4?'medium':'low';
  return `<g class="plan-house ${style}" data-plot="${index}"><title>${houseName(index)}</title>${base+extra}</g>`;
}

function upperPlate():string{
  const groups=Object.entries(plan.sites).map(([label,parts])=>{
    const id=sites.findIndex(a=>a.shape===label);
    return `<path d="${parts.map(polygon).join(' ')}" class="plan-building ${id>=0?'named':''}"${id>=0?' data-site="'+id+'"':''}/>`;
  });
  return groups.join('')+`
    <path class="plan-lane" d="M${plan.lane.map(xy).join('L')}"/>
    <path class="plan-lane" data-site="${sites.findIndex(s=>s.view==='prow-passage')}" d="M${plan.prowWalk.map(xy).join('L')}"/>
    <path class="plan-climb covered" d="M${plan.tunnel.map(xy).join('L')}"/>
    <path class="plan-climb" d="M${plan.cut.map(xy).join('L')}"/>
    <g data-site="3">
      <ellipse cx="38.5" rx="15.82" ry="12.66" class="plan-court"/>
      <ellipse cx="38.5" rx="11.42" ry="8.39" class="plan-lawn"/>
      <circle cx="42" r="3.21" class="plan-pool"/>
      <circle cx="36" r="1.9" class="plan-tree"/>
    </g>
    ${plan.towers.map(([x,z,r])=>`<circle cx="${x}" cy="${z}" r="${r}" class="plan-tower"/>`).join('')}
    <circle cx="-11" r="6.24" class="plan-tower" data-site="0"/>`;
}


function defences(manifest:SceneManifest,level:number):string{
  const {flanks,drums,tombs,ramparts,stewards}=plan.defences;
  const site=(name:string)=>`data-site="${siteKey(level,name)}"`;
  if(level===1){
    return `<path class="plan-building named" ${site('bastions')} d="${flanks.map(polygon).join(' ')}"/>`;
  }
  const towers=drums.filter(d=>d.level===level).map(({centre:[x,z],radius,passage},i)=>
    `<circle cx="${x}" cy="${z}" r="${radius}" class="plan-tower"
      ${level===2&&!i?site('tower-passage'):''}/><path class="plan-tunnel" d="M${snap(passage)}"/>`).join('');
  const shoulder=manifest.terrain?.rathDinen;
  if(level!==6||!shoulder)return towers;
  const lane=shoulder.road.line.map(([x,,z]):Point=>[x,z]);
  const [x,z]=stewards;
  const road:Point[]=[[shoulder.fenHollen[0],0],...lane,[shoulder.hallowsGate[0],0],...shoulder.street.line,
    [shoulder.street.west,0],[x,0]];
  return towers+`<path class="plan-climb" ${site('hallows')} d="M${snap(road)}"/>
    <path class="plan-lane" ${site('stewards')} d="M${x} 0V${z}"/>
    <path class="plan-wall-edge" d="M${ramparts.map(snap).join('M')}"/>
    ${tombs.map(box=>`<path class="plan-building named"
      ${site(box[0]===stewards[0]&&box[1]===stewards[1]?'stewards':'hallows')} d="${rect(box)}"/>`).join('')}`;
}

function plate(manifest:SceneManifest,level:number):string{
  const empty=plots.map((p,i)=>p.level===level?'':rect(p.box)).join(' ');
  const outside=manifest.levels[level-1].radius+1.9;
  const inside=manifest.levels[level]?.radius??0;
  const spur=polygon([...plan.spur.map(([x,w]):Point=>[x,-w]),...plan.spur.slice(0,-1).reverse()]);
  const relief=`<image x="-564" y="-336" width="900" height="672" href="${assetURL('textures/city-plan.webp')}"/>`;
  let layers=`<defs>
    <mask id="plan-plate-mask" maskUnits="userSpaceOnUse" x="-564" y="-336" width="900" height="672">
      <circle r="${outside}" fill="white"/>
      <path d="${spur}" fill="${level===7?'white':'black'}"/>
      ${inside?'<circle r="'+inside+'" fill="black"/>':''}
    </mask>
    </defs>
    <g class="plan-relief">${relief}</g>
    <g class="plan-contrast" mask="url(#plan-plate-mask)">${relief}</g>
    <path class="plan-background" d="${empty}"/>
    <path class="plan-axis" d="M-372 0H371M0 -362V362"/>`;
  for(const tier of manifest.levels){
    const {id,radius:r,gateAngle:a}=tier;
    const ends=manifest.terrain?.westernWalls?.filter(w=>w.level===id);
    const start=ends?.find(w=>w.side==='north')?.angle??-Math.PI;
    const end=ends?.find(w=>w.side==='south')?.angle??Math.PI;
    const gateWidth=(id===1?8.8:5.6)/r;
    const rc=r-2;
    const grade=id===level?'current':id===level+1?'next':'other';
    layers+=`<g class="plan-wall ${grade}">
      <path d="${arc(rc,start,a-gateWidth)+arc(rc,a+gateWidth,end)}" stroke-width="4"/>
      <path class="plan-wall-edge" d="${arc(r,start,a-gateWidth)+arc(r,a+gateWidth,end)}"/>
      <path d="${rect([...radial(rc,a),id===1?18:11.2,6.3,Math.PI/2-a])}" class="plan-gate"/>
    </g>`;
  }
  if(level===7)return layers+upperPlate();
  const tier=plan.tiers[level-1];
  const other=[...tier.spires,...tier.stores,...(tier.annexes??[]),...(tier.vaults??[])];
  layers+=defences(manifest,level);
  // Show the cross-street under the prow as a tunnel.
  const length=level===6?Math.PI:plan.arc;
  for(const r of [tier.walk,...tier.outer.map(t=>t[0])]){
    const gap=level===1?0:Math.asin((manifest.tunnels[level-2]?.exitHalfWidth??18)/r);
    if(tier.road){
      const limit=r*Math.sin(gap);
      const north=tier.road.filter(([x,z],i,road)=>x<0?i<road.length/2:z<=-limit);
      const south=tier.road.filter(([x,z],i,road)=>x<0?i>road.length/2:z>=limit);
      const tunnel=tier.road.slice(north.length-1,tier.road.length-south.length+1);
      layers+=`<path class="plan-street" d="M${snap(north)}M${snap(south)}"/>
        <path class="plan-tunnel" d="M${snap(tunnel)}"/>`;
    }else{
      layers+=`<path class="plan-street" d="${arc(r,-length,-gap)+arc(r,gap,length)}"/>`;
      if(gap)layers+=`<path class="plan-tunnel" d="${arc(r,-gap,gap)}"/>`;
    }
  }
  layers+=`<path class="plan-climb" d="M${snap(tier.climb)}"/>
    <path class="plan-building" d="${other.map(box=>rect(box)).join(' ')}"/>`;
  if(tier.stair)layers+=`<path class="plan-steps" d="M${snap(tier.stair)}"/>`;
  if(level===6)layers+=`<path class="plan-climb covered" d="M${snap(plan.tunnel)}"/>
    <path class="plan-climb" d="M${snap(plan.cut)}"/>`;
  if(tier.lanes&&tier.arches){
    layers+=`<path class="plan-street" d="M${tier.lanes.map(snap).join('M')}"/>
      <path class="plan-bridges" d="${tier.arches.map(box=>rect(box)).join(' ')}"/>`;
    layers+=`<path class="plan-street" d="M247 0H357"/>
      <path class="plan-building named" data-site="${siteKey(level,'guesthouse')}" d="M269.4 9V24.4H290.2V9H284.9V17.8H274.7V9Z"/>
      <rect class="plan-building named" data-site="${siteKey(level,'lampwrights')}" x="269.65" y="-12.45" width="22.7" height="4.59"/>`;
  }
  if(level===6)layers+=`<path class="plan-building named" data-site="0" d="${plan.wards.map(box=>rect(box)).join(' ')}"/>`;
  return layers+plots.map((p,i)=>p.level===level?homeShape(i):'').join('');
}

const get=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const fmt=new Intl.NumberFormat('en-GB',{maximumFractionDigits:0});
const point=(ev:PointerEvent|WheelEvent):Point=>[ev.clientX,ev.clientY];
const distance=([x,y]:Point,[a,b]:Point)=>Math.hypot(x-a,y-b);
const middle=([x,y]:Point,[a,b]:Point):Point=>[(x+a)/2,(y+b)/2];

/** An out-of-band survey. Panning the plate never moves the 3D camera. */
// The plan remains in metres, but labels need a fixed separation on screen.
// Separate colliding pairs and keep each surveyed anchor intact.
export function separateMarks(anchors:Point[],gap:number):Point[]{
  const points=anchors.map(([x,y]):Point=>[x,y]);
  for(let round=0;round<12;round++){
    let shifted=false;
    for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++){
      const p=points[i],q=points[j],d=distance(p,q);
      if(d>=gap-.0001)continue;
      const t=(gap-d)*.5;
      const dx=d?t*(p[0]-q[0])/d:t,dy=d?t*(p[1]-q[1])/d:0;
      p[0]+=dx;p[1]+=dy;q[0]-=dx;q[1]-=dy;shifted=true;
    }
    if(!shifted)break;
  }
  return points;
}

export class CityPlanDialog {
  private readonly svg=document.getElementById('plan-drawing') as unknown as SVGSVGElement;
  private readonly dialog=get<HTMLDialogElement>('plan-dialog');
  private readonly selector=get<HTMLSelectElement>('plan-choice');
  private readonly pointers=new Map<number,Point>();
  private gesture?:{id:number;start:Point;item:Element|null};
  private centre:Point=[0,0];
  private span=202;
  private level=7;
  private selected=-1;
  private landmark=-1;
  private scale=1;
  private location='';
  private readonly observer:ResizeObserver;

  constructor(private manifest:SceneManifest,go:(id:string)=>void,signal:AbortSignal){
    get<HTMLAnchorElement>('compare-atlas').href=atlas+'#compare';
    const controls=get('plan-circles');
    controls.innerHTML=numerals.map((r,i)=>`<button data-level="${i+1}" aria-label="${names[i]} circle">${r}</button>`).join('');
    const options={signal};
    controls.addEventListener('click',event=>{
      const index=Number((event.target as HTMLElement).closest<HTMLElement>('[data-level]')?.dataset.level);
      if(index)this.change(index);
    },options);
    get('plan-reset').addEventListener('click',()=>this.change(this.level),options);
    get('plan-shading').addEventListener('click',()=>{
      const plain=this.svg.classList.toggle('unmarked');
      get('plan-shading').setAttribute('aria-pressed',String(plain));
    },options);
    get('plan-in').addEventListener('click',()=>this.zoom(.54),options);
    get('plan-out').addEventListener('click',()=>this.zoom(1/.54),options);
    this.selector.addEventListener('change',()=>{
      const value=this.selector.value;
      if(!value)this.change(this.level);
      else this.pick(Number(value.slice(1)),value.startsWith('h'),true);
    },options);
    for(const id of ['plan-visit','plan-roof']){
      get(id).addEventListener('click',()=>{
        const place=this.selected>=0?houseId(this.selected)+(id==='plan-roof'?'-roof':''):
          this.landmark<0?levels[this.level-1][2]:markers[this.level-1][this.landmark].view;
        this.dialog.close();
        go(place);
      },options);
    }
    this.svg.addEventListener('wheel',e=>{
      e.preventDefault();
      this.zoom(Math.exp(Math.max(-.6,Math.min(.6,e.deltaY*(e.deltaMode ? .074 : .004)))),point(e));
    },{...options,passive:false});
    this.svg.addEventListener('pointerdown',e=>{
      if(e.button!==0)return;
      this.pointers.set(e.pointerId,point(e));
      this.gesture=this.pointers.size===1?{id:e.pointerId,start:point(e),item:(e.target as Element).closest('[data-plot],[data-site]')}:undefined;
      this.svg.setPointerCapture(e.pointerId);
      this.svg.classList.add('dragging');
    },options);
    this.svg.addEventListener('pointermove',e=>this.move(e),options);
    this.svg.addEventListener('pointerup',e=>{
      if(this.gesture?.id===e.pointerId){
        const node=this.gesture.item;
        if(node){
          const prop=node.hasAttribute('data-plot');
          this.pick(Number(node.getAttribute(prop?'data-plot':'data-site')),prop,false);
        }
      }
      this.release(e);
    },options);
    this.svg.addEventListener('pointercancel',e=>this.release(e),options);
    this.svg.addEventListener('lostpointercapture',e=>this.release(e),options);
    this.dialog.addEventListener('keydown',e=>{
      if(e.target===this.selector||e.ctrlKey||e.metaKey||e.altKey)return;
      if(/^[1-7]$/.test(e.key)){
        this.change(Number(e.key));
        get('plan-circles').querySelector<HTMLElement>('button[aria-pressed="true"]')?.focus({preventScroll:true});
      }
      else if(e.key==='+'||e.key==='=')this.zoom(.62);
      else if(e.key==='-')this.zoom(1/.62);
      else if(e.key==='0')this.change(this.level);
      else if(e.key.startsWith('Arrow')){
        this.pan(e.key==='ArrowLeft'?1:e.key==='ArrowRight'?-1:0,e.key==='ArrowUp'?1:e.key==='ArrowDown'?-1:0,56);
        this.frame();
      }else return;
      e.preventDefault();
    },options);
    this.observer=new ResizeObserver(()=>this.frame());
    this.observer.observe(this.svg);
    signal.addEventListener('abort',()=>{this.observer.disconnect();this.svg.replaceChildren();},{once:true});
  }

  show(view:string,requested=0):void{
    const index=address(view);
    if(requested>=1&&requested<=7)this.change(requested);
    else if(index>=0){
      this.change(plots[index].level);
      this.pick(index,true,true);
    }else if(!this.location||this.location!==view){
      const place=nearby[view]??view;
      const group=markers.findIndex(set=>set.some(s=>s.view===place));
      this.change(group<0?7:group+1);
      if(group>=0)this.pick(siteKey(group+1,place),false,false);
    }else this.frame();
    this.location=view;
    get('plan-circles').querySelector<HTMLElement>('button[aria-pressed="true"]')?.focus({preventScroll:true});
  }
  private release(e:PointerEvent):void{
    this.pointers.delete(e.pointerId);
    if(!this.pointers.size)this.svg.classList.remove('dragging');
    this.gesture=undefined;
  }
  private move(e:PointerEvent):void{
    const prev=this.pointers.get(e.pointerId);
    if(!prev)return;
    const next=point(e);
    if(this.gesture&&distance(next,this.gesture.start)>5)this.gesture=undefined;
    const peer=[...this.pointers].find(([id])=>id!==e.pointerId)?.[1];
    if(peer){
      const a=middle(prev,peer),b=middle(next,peer);
      this.pan(b[0]-a[0],b[1]-a[1]);
      this.zoom(Math.max(1,distance(prev,peer))/Math.max(1,distance(next,peer)),b);
    }else{
      this.pan(next[0]-prev[0],next[1]-prev[1]);
      this.frame();
    }
    this.pointers.set(e.pointerId,next);
  }
  private pan(dx:number,dy:number,step=1):void{
    this.centre[0]-=dx*this.scale*step;
    this.centre[1]-=dy*this.scale*step;
  }
  private zoom(ratio:number,at?:Point):void{
    const span=Math.max(27,Math.min(918,this.span*ratio));
    if(at){
      const r=this.svg.getBoundingClientRect();
      this.pan(at[0]-r.x-r.width/2,at[1]-r.y-r.height/2,span/this.span-1);
    }
    this.span=span;
    this.frame();
  }


  private change(level:number):void{
    this.level=level;
    this.selected=this.landmark=-1;
    this.centre=[0,0];
    this.span=this.manifest.levels[level-1].radius*2.34;
    this.svg.classList.remove('unmarked');
    get('plan-shading').setAttribute('aria-pressed','false');
    this.svg.innerHTML=plate(this.manifest,level);
    for(const [i,site] of markers[level-1].entries()){
      const node=document.createElementNS(svgNS,'g');
      node.setAttribute('class','plan-key');
      node.setAttribute('data-site',String(i));
      node.setAttribute('data-spot',site.view);
      node.innerHTML=`<path/><circle r="10"/><text y=".34em">${i+1}</text><title>${site.name}</title>`;
      this.svg.append(node);
    }
    for(const el of get('plan-circles').querySelectorAll<HTMLElement>('[data-level]')){
      el.setAttribute('aria-pressed',String(Number(el.dataset.level)===level));
    }
    const group=(name:string,options:string)=>options?`<optgroup label="${name}">${options}</optgroup>`:'';
    const homes=(empty:boolean)=>plots.map((p,i)=>p.level===level&&Boolean(p.court)===empty?
      `<option value="h${i}">${houseName(i)}${empty?'':' · '+p.floors+' floors'+(p.stair?' · stair':p.wing?' · wing':'')}</option>`:'').join('');
    this.selector.innerHTML=`<option value="">${names[level-1]} circle · overview</option>`+
      group('Places',markers[level-1].map((p,i)=>`<option value="s${i}">${i+1} · ${p.name}</option>`).join(''))+
      group('Silent houses',homes(true))+group('Residential plots',homes(false));
    get('plan-label').textContent=`${names[level-1]} circle   ·   ${this.manifest.levels[level-1].height.toFixed(2)} m`;
    get('plan-key-houses').hidden=level===7;
    get('plan-key-court').hidden=level!==7;
    this.describe();
    this.frame();
  }
  private pick(index:number,home:boolean,zoom:boolean):void{
    this.svg.classList.remove('unmarked');
    get('plan-shading').setAttribute('aria-pressed','false');
    this.selected=home?index:-1;
    this.landmark=home?-1:index;
    this.selector.value=(home?'h':'s')+index;
    this.describe();
    const site=markers[this.level-1][index];
    if(!home&&site.view==='prow-passage'){
      // Frame the whole walk, including the fountain and the seat beyond
      // the ends of the watch's patrol, even on a narrow portrait map.
      const start=plan.prowWalk[0][0],end=plan.prowWalk.at(-1)![0];
      this.centre=[(start+end)/2,0];
      this.span=end-start+68;
    }else if(!home&&site.view==='hallows'&&this.manifest.terrain?.rathDinen){
      const road=this.manifest.terrain.rathDinen;
      const end=road.fenHollen[0],start=plan.defences.stewards[0]-34;
      this.centre=[(start+end)/2,0];
      this.span=end-start+59;
    }else if(zoom||(!home&&['lookout','stewards'].includes(site.view))){
      const [x,z]=home?plots[index].box:site.location;
      this.centre=[x,z];
      this.span=home?76:this.level===7?139:123;
    }
    this.frame();
  }
  private describe():void{
    const k=this.level-1,house=plots[this.selected],site=markers[k][this.landmark];
    const count=plan.homes.filter(p=>p.level===this.level);
    const empty=plan.vacant.filter(p=>p.level===this.level).length;
    get('plan-name').textContent=house?houseName(this.selected):site?.name??levels[k][0];
    get('plan-reference').textContent=house?(house.court?book:inference):site?.source??(k===6?'Book V.1  ·  Many Partings':book);
    get('plan-explanation').textContent=house?describe(house):site?.text??levels[k][1];
    get('plan-visit-title').textContent=house?'At the entrance':'View in 3D';
    get('plan-roof').hidden=!house;
    const link=get<HTMLAnchorElement>('plan-atlas');
    link.href=atlas+(house?'?plot='+houseId(this.selected)+'#plots':k===6?'#citadel':'?circle='+this.level+'#levels');
    link.textContent=(house?'Plot measurements':k===6?'Citadel survey':'Circle survey')+' ↗';
    let stats=k===6?
      [['7','Wall towers'],['91.44 m','White Tower']]:
      [[String(count.length),'Houses'],[String(empty),'Silent courts'],[fmt.format(count.reduce((s,h)=>s+floorArea(h),0))+' m²','Gross floors']];
    let method:string|undefined;
    const shoulder=this.manifest.terrain?.rathDinen;
    if(house){
      stats=[[house.box[2].toFixed(1)+' m','Frontage'],[house.box[3].toFixed(1)+' m','Depth']];
      if(!house.court)stats.push([fmt.format(floorArea(house))+' m²','Gross floors']);
      method=house.court?'This court is excluded from residential capacity.':
        'The plot and number of storeys belong to the model. Floor area includes the wing where present.';
    }else if(site?.view==='stewards'&&shoulder){
      const [x,z]=plan.defences.stewards;
      const [,,w,d]=plan.defences.tombs.find(t=>t[0]===x&&t[1]===z)!;
      stats=[[w+' m','Frontage'],[d+' m','Depth'],[shoulder.street.height+' m','Court']];
      method='The plan follows the outer faces of the chamber. The steps and porch project into the court.';
    }else if(shoulder&&(site?.view==='hallows'||site?.view==='fen-hollen')){
      const {road,tombs}=shoulder;
      stats=[[road.length.toFixed(1)+' m','Descent'],[(road.from-road.to).toFixed(2)+' m','Drop'],[String(tombs),'Tombs']];
      method='The descent is measured between the two gates. The paved street continues west to the court below the mountain.';
    }else if(site?.view==='bastions'){
      const {flanks}=plan.defences;
      const projection=Math.max(...flanks[0].map(([x,z])=>Math.hypot(x,z)))-this.manifest.levels[k].radius;
      stats=[[String(flanks.length),'Bastions'],[projection.toFixed(1)+' m','Projection']];
      method='Projection measures how far the platform extends beyond the outer face of the wall.';
    }else if(site?.view==='tower-passage'){
      const {radius}=plan.defences.drums[0];
      stats=[[(2*radius).toFixed(1)+' m','Diameter'],[String(plan.defences.drums.length),'Towers']];
      method='The dashed line crosses the tower at wall-walk level. The count covers the forward towers of circles two through six.';
    }
    get('plan-figures').innerHTML=stats.map(([v,k])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    get('plan-method').textContent=method??(k===6?
      'The contours include projecting roofs. Dotted paths lead to the northern lodging and the prow.':
      'Choose a house on the drawing or in the list to see its frontage and roof. Plot lines follow the model’s wall faces.');
    this.svg.querySelectorAll('.selected').forEach(n=>n.classList.remove('selected'));
    this.svg.querySelector('#plan-ring')?.remove();
    if(house){
      this.svg.querySelector('[data-plot="'+this.selected+'"]')?.classList.add('selected');
      const ring=document.createElementNS(svgNS,'circle');
      ring.setAttribute('id','plan-ring');
      this.svg.append(ring);
    }else if(site)this.svg.querySelectorAll('[data-site="'+this.landmark+'"]').forEach(n=>n.classList.add('selected'));
  }
  private frame():void{
    if(!this.dialog.open)return;
    const {width,height}=this.svg.getBoundingClientRect();
    if(width<2||height<2)return;
    const s=this.scale=this.span/Math.min(width,height);
    const x=Math.min(348,Math.max(-448,this.centre[0]));
    const y=Math.min(348,Math.max(-348,this.centre[1]));
    this.centre=[x,y];
    this.svg.setAttribute('viewBox',[x-width*s/2,y-height*s/2,width*s,height*s].join(' '));
    const keys=markers[this.level-1];
    const size=width<440 ? .881 : 1;
    const gap=24*s*size;
    const east=x+s*(width/2-21);
    const seat=keys.findIndex(k=>k.view==='lookout');
    const beyond=seat>=0&&east>80&&keys[seat].location[0]>east;
    // Keep the two destinations beyond Fen Hollen visible while the
    // drawing is still framed on the inhabited part of the sixth circle.
    const west=x-s*(width/2-23);
    const behind=(site:Site)=>this.level===6&&west< -90&&site.location[0]<west&&
      (site.view==='hallows'||site.view==='stewards');
    const anchors=keys.map((site,i):Point=>{
      if(beyond&&i===seat)return [east,Math.min(0,(east-89-gap)*1.17)];
      if(behind(site))return [west,(site.view==='hallows'?-1:1)*1.58*gap];
      return site.location;
    });
    const marks=separateMarks(anchors,gap);
    this.svg.querySelectorAll<SVGGElement>('.plan-key').forEach((node,i)=>{
      const [px,py]=marks[i],unit=s*size;
      const pointer=node.querySelector('path')!;
      if(i===seat&&beyond){
        pointer.setAttribute('d','M11 0h7m-3 -3 3 3-3 3');
      }else if(behind(keys[i])){
        pointer.setAttribute('d','M-11 0h-7m3 -3-3 3 3 3');
      }else{
        const [nx,ny]=anchors[i];
        pointer.setAttribute('d',distance(marks[i],anchors[i])<unit*10?'':`M0 0l${(nx-px)/unit} ${(ny-py)/unit}`);
      }
      node.setAttribute('transform',`translate(${px} ${py}) scale(${unit})`);
    });
    const ring=this.svg.querySelector<SVGCircleElement>('#plan-ring');
    if(ring){
      const [x,z,w,d]=plots[this.selected].box;
      ring.setAttribute('cx',String(x));ring.setAttribute('cy',String(z));
      ring.setAttribute('r',String(Math.max(.5*Math.hypot(w,d)+1,13*s)));
    }
    const metres=[1,2,5,10,20,50,100,200].filter(n=>n<=s*width*.225).pop()??1;
    get('plan-bar').style.width=(metres/s)+'px';
    get('plan-distance').textContent=metres+' m';
  }
}
