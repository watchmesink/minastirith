// The plates and coordinates come from scripts/plates.mjs. Keep this a
// classic script so a local reader can open the survey without a server.
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const here = 'comparisons/3019.21/';
  const {levels,stations,towers,net,paired} = window.sevenCircles;
  const query=new URLSearchParams(location.search);
  const local = location.protocol === 'file:';
  const asset=window.sevenCircles.asset;
  const viewer = asset ? (local?'./Minas-Tirith.html':'./') :
    local ? '../dist/Minas-Tirith.html' : document.body.dataset.viewer||'../';
  const label = n => String(n+1).padStart(2,'0');
  const quantity = value => Intl.NumberFormat('en-GB',{maximumFractionDigits:2}).format(value);
  const metre = n => quantity(n)+' m';
  const pictures = id => asset ? asset(id) : here+id+'.webp';
  for(const a of document.querySelectorAll('[data-scene]')){
    if(local||asset||document.body.dataset.viewer)a.href=viewer+a.search;
  }
  function picture(id,name,alt,link) {
    const img=byId(id);
    img.alt=alt;
    img.src=pictures(name);
    if(link)byId(link).href=img.src;
  }
  // Native range, buttons and selects keep the same controls for
  // keyboard, pointer and touch. Never navigate while browsing a list.
  function picker(name,prev,next,items,change) {
    const field=byId(name);
    items.forEach((item,i)=>field.add(new Option(label(i)+'   '+item,i)));
    const set=i=>{
      field.selectedIndex=(i+items.length)%items.length;
      change(field.selectedIndex);
    };
    field.onchange=()=>change(field.selectedIndex);
    byId(prev).onclick=()=>set(field.selectedIndex-1);
    byId(next).onclick=()=>set(field.selectedIndex+1);
    set(0);
    return set;
  }

  const times=byId('sun').querySelectorAll('button');
  for(const button of times)button.onclick=()=>{
    const mode=button.dataset.mode;
    byId('cover').src=pictures(mode==='daylight'?'watch':mode+'-watch');
    byId('open-city').href=viewer+'?view=arrival&light='+mode;
    document.querySelector('.hero .cta').href=viewer+'?tour=1&hud=off'+(mode==='night'?'&light=night':'');
    for(const b of times)b.setAttribute('aria-pressed',String(b===button));
  };

  const places=[
    ['White Tower','throne','Book V, chapter 1 · Sketch',
      'The White Tower rises over the Hall of the Kings. Inside, thirteen steps lead to the throne under a marble canopy. The Steward’s black chair stands below.'],
    ['King’s House','kings-house','Commentary on the Citadel sketch',
      'The residence stands west of the hall, towards the mountain. Its depth, wings and connecting galleries are inferred.'],
    ['Merethrond','merethrond','Commentary on the Citadel sketch',
      'The great feast hall stands north of the White Tower. The shape of its portico and the dark gabled roof are conjectural.'],
    ['Court of the Fountain','tree','Book V, chapter 1',
      'The fountain basin and the dead Tree lie between the gate and the tower. Guards keep watch beside the Tree. The model supplies the size and oval shape of the lawn.'],
    ['Seventh Gate','seventh-gate','Book V, chapter 1 · Sketch',
      'The upper gate faces east. A crowned head is carved above the arch. One of the seven wall towers stands beside the gate.'],
    ['Northern house','north-room','Book V, chapter 1',
      'Fifty steps lead to a room with two beds. The windows face north. From the bench in this house, a visitor can see the bend in the river.'],
    ['Guard quarters','mess','Book V, chapter 1 · Inferred location',
      'The guards have their own mess in the book. Here it opens onto a northern lane. The layout and finishes are reconstructed.'],
    ['South gallery','cloister','Architectural interpretation',
      'Covered passages link the buildings south of the court. The sources leave their exact purpose open.'],
    ['Northern lane','north-way','Book V, chapter 1',
      'A narrow route turns several times between tall houses. The positions of the turns follow the walls of the buildings in this model.'],
    ['North door','stores','Book V, chapter 1',
      'A stair descends from the north door to the stores. A lit passage below has serving windows. The book gives neither a depth nor a window count.']
  ];
  const plate=byId('plate');
  const svg=byId('leaders');
  function position(element,x,y) {
    element.style.setProperty('--x',x/19.2+'%');
    element.style.top=y/12+'%';
    plate.append(element);
  }
  // Relate the landmarks in the published description, using the same
  // projection as the photo. These lines are not streets or boundaries.
  const names=['White\nTower','King’s\nHouse','Merethrond','Fountain','Gate'];
  const axes=document.createElementNS(svg.namespaceURI,'path');
  axes.setAttribute('class','axes');
  axes.setAttribute('d','M'+[1,0,3,4].map(i=>stations[i].join(' ')).join('L')+
    'M'+stations[0].join(' ')+'L'+stations[2].join(' '));
  svg.append(axes);
  const pins=stations.map(([x,y],i)=>{
    const pin=document.createElement('button');
    pin.type='button';
    pin.className='pin';
    pin.textContent=i+1;
    pin.title=places[i][0];
    if(i<names.length)pin.dataset.label=names[i];
    pin.setAttribute('aria-label',(i+1)+'. '+pin.title);
    pin.onclick=()=>visit(i);
    // Offset two neighbouring entries, with a leader to the exact pixel.
    const [dx,dy]=i===8?[108,-38]:i===9?[-186,2]:[0,0];
    if(dx||dy){
      const line=document.createElementNS('http://www.w3.org/2000/svg','path');
      line.setAttribute('d',`M${x} ${y}l${dx} ${dy}`);
      svg.append(line);
    }
    position(pin,x+dx,y+dy);
    return pin;
  });
  for(const [x,y] of towers) {
    const ring=document.createElement('span');
    ring.className='turret';
    position(ring,x,y);
  }
  const scheme=byId('scheme');
  function showRelations(active){
    scheme.setAttribute('aria-pressed',String(active));
    plate.classList.toggle('relations',active);
    byId('scheme-note').hidden=!active;
    for(let i=names.length;i<pins.length;i++)pins[i].hidden=active;
  }
  function showTowers(active){
    plate.classList.toggle('show-towers',active);
    byId('towers').setAttribute('aria-pressed',String(active));
  }
  byId('towers').onclick=()=>showTowers(!plate.classList.contains('show-towers'));
  const visit=picker('sites','site-back','site-next',places.map(p=>p[0]),i=>{
    if(i>=names.length)showRelations(false);
    const [title,snap,source,text]=places[i];
    picture('site-image',snap,i?title:'The Hall of the Kings under the White Tower','site-photo');
    byId('site-source').textContent=source;
    byId('site-text').textContent=text;
    byId('site-link').href=viewer+'?view='+snap;
    pins.forEach((pin,k)=>pin.setAttribute('aria-pressed',String(i===k)));
  });

  scheme.onclick=()=>{
    const active=!plate.classList.contains('relations');
    if(active&&byId('sites').selectedIndex>=names.length)visit(0);
    showRelations(active);
  };
  if(query.get('scheme')==='1'){
    showRelations(true);
    showTowers(true);
  }
  const landmark=places.findIndex(p=>p[1]===query.get('site'));
  if(landmark>=0)visit(landmark);

  const districts=[
    ['Lampwrights and the guesthouse','tenements','East',
      'Streets and paths into courtyards divide four partial rows of houses. Behind the street fronts are 106 wings. From the street, 43 external stairs lead to upper rooms.'],
    ['The turn south','second-gate','South-east',
      'From the Great Gate the next stage of the climb leads south. The second circle has 96 houses in the outer row and 43 in the inner row. The courtyards contain 19 wings and three outdoor stairs.'],
    ['Market Street','market','North-east',
      'The route turns north through the rock. The outer row has 69 houses and the inner row 28. Nine stalls occupy a widening in the street. The market location is conjectural.'],
    ['Southern workshops','fourth-street','South-east',
      'Narrow plots follow the curve of the wall. The street has 62 houses on the outside and 22 on the inside. Stairs and covered galleries break up the tall façades.'],
    ['At the mountain shoulder','fifth-street','North-east',
      'There are 51 houses in the outer row and 13 in the inner one. Porches here come closest to the centre line of the main street. The ridge carrying the tombs meets the mountain at the height of the fifth wall.'],
    ['Houses of Healing','healing','South-east',
      'A garden lies behind the enclosure wall to the south. The door to the tombs lies to the west. Across the road 17 service buildings stand above the residential street.']
  ];
  const roman=['I','II','III','IV','V','VI'];
  const keys=levels.map((_,i)=>{
    const key=document.createElement('button');
    key.type='button';
    key.textContent=roman[i];
    key.setAttribute('aria-label','Circle '+roman[i]);
    key.onclick=()=>district(i);
    byId('rings').append(key);
    return key;
  });
  function district(i,chooseHouse=true){
    const [title,view,direction,text]=districts[i];
    const [homes,vacant,lo,hi,up,radius]=levels[i];
    keys.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)));
    byId('street-name').textContent=title;
    byId('street-text').textContent=text;
    const list=byId('figures');
    list.replaceChildren();
    for(const [term,value] of [
      ['Houses',homes],['Storeys',lo+'–'+hi],['Vacant estates',vacant],
      ['Street level',metre(up)],['Wall radius',metre(radius)],['Gate',direction]
    ]){
      const box=document.createElement('div');
      const dt=document.createElement('dt'),dd=document.createElement('dd');
      dt.textContent=term;
      dd.textContent=value;
      box.append(dt,dd);
      list.append(box);
    }
    picture('street',view,title+'. Circle '+roman[i],'street-photo');
    byId('district-link').href=viewer+'?plan='+(i+1);
    byId('street-link').href=viewer+'?view='+view;
    if(chooseHouse)pickAddress(representative(i),false);
  }

  // The relief was baked from the original upper faces of every plot.
  // Addresses, door stations and the projection are all in world metres.
  const plots=window.sevenCircles.plots;
  const catalogue=byId('plot-select');
  const map=byId('plot-map');
  const overlays=byId('plot-shapes');
  const ns='http://www.w3.org/2000/svg';
  const gap=n=>'≥ '+quantity(Math.floor(n*1000+1e-8)/10)+' cm';
  const titleFor=p=>(p.court?'Estate ':'House ')+p.id.split('-')[1];
  function representative(i){
    if(!i)return 293; // The second entrance shown in the first circle comparison.
    const withWing=plots.findIndex(p=>p.level===i+1&&p.wing);
    return withWing>=0?withWing:plots.findIndex(p=>p.level===i+1&&p.floors>=4);
  }
  for(const key of ['roof-sheet','plan-sheet'])byId(key).setAttribute('href',pictures('roofs'));
  for(const [index,p] of plots.entries()){
    const option=new Option(titleFor(p)+' · Circle '+roman[p.level-1],p.id);
    catalogue.add(option);
  }
  function rectPath(u,v,w,h){
    return 'M'+u+' '+v+'h'+w+'v'+h+'h'+(-w)+'Z';
  }
  function footprint(p,index,active){
    const [x,z,w,d,yaw]=p.box;
    const g=document.createElementNS(ns,'g');
    g.setAttribute('transform','translate('+x+' '+z+') rotate('+(-yaw*180/Math.PI)+')');
    g.setAttribute('class',active?'lot selected':'lot');
    g.setAttribute('data-index',index);
    const title=document.createElementNS(ns,'title');
    title.textContent=titleFor(p);
    g.append(title);
    function area(d,style){
      const path=document.createElementNS(ns,'path');
      path.setAttribute('fill-rule','evenodd');
      path.setAttribute('class',style);
      path.setAttribute('d',d);
      g.append(path);
    }
    let outline=rectPath(-w/2,-d/2,w,d);
    if(p.court)outline+=rectPath(-p.court[0]/2,p.court[1]-d/2,p.court[0],d-p.court[1]);
    area(outline,'main');
    const aux=p.wing||p.stair;
    if(aux)area(rectPath(-w/2,d/2,aux[0],aux[1]),'extra');
    return g;
  }
  function pickAddress(index,update=true){
    index=(index+plots.length)%plots.length;
    const p=plots[index];
    if(update&&keys[p.level-1].getAttribute('aria-pressed')!=='true')district(p.level-1,false);
    catalogue.selectedIndex=index;
    const [x,z,w,d]=p.box;
    map.setAttribute('viewBox',[x-48,z-30,96,60].join(' '));
    byId('locator').setAttribute('cx',x);
    byId('locator').setAttribute('cy',z);
    byId('map-title').textContent=titleFor(p)+'. Rooftops and access from the street';
    const [u,v,a,b]=p.entry;
    const [line,start,end]=map.querySelector('.approach').children;
    line.setAttribute('d','M'+u+' '+v+'L'+a+' '+b);
    start.setAttribute('cx',u);start.setAttribute('cy',v);
    end.setAttribute('cx',a);end.setAttribute('cy',b);
    const pieces=document.createDocumentFragment();
    for(const [j,q] of plots.entries()){
      if(j===index||Math.abs(q.box[0]-x)>66||Math.abs(q.box[1]-z)>48)continue;
      pieces.append(footprint(q,j,false));
    }
    pieces.append(footprint(p,index,true));
    overlays.replaceChildren(pieces);
    const wing=p.wing?.[2];
    const room=p.court?'Vacant estate with an arched entrance and two wings. Its floor area is excluded from the housing estimate.':
      p.wing?'A wing occupies part of the courtyard. Its '+wing+' '+(wing===1?'storey is counted':'storeys are counted')+' separately.':
      p.stair?'An outside stair rises from the street to a separate upper-floor door.':
      p.raised?'This house '+(p.raised===1?'gained one residential storey.':'gained two residential storeys.')+' The courtyard footprint is unchanged.':
      'The door faces the street. The line runs from the centre of the roadway to the threshold.';
    byId('plot-note').textContent=room;
    byId('map-caption').textContent=titleFor(p)+' · Circle '+roman[p.level-1]+' · Street elevation '+metre(levels[p.level-1][4]);
    const list=byId('plot-values');
    list.replaceChildren();
    for(const [name,value] of [
      ['Frontage',metre(w)],['Depth',metre(d)],['Height',metre(p.height)],
      ['Storeys',p.floors||'—'],['Nearest house',gap(p.neighbour)],['Structure gap',gap(p.fixed)]
    ]){
      const term=document.createElement('dt'),number=document.createElement('dd');
      term.textContent=name;number.textContent=value;
      const field=document.createElement('div');
      field.append(term,number);list.append(field);
    }
    byId('front-link').href=viewer+'?view='+p.id;
    byId('roof-link').href=viewer+'?view='+p.id+'-roof';
  }
  catalogue.onchange=()=>pickAddress(catalogue.selectedIndex);
  byId('plot-back').onclick=()=>pickAddress(catalogue.selectedIndex-1);
  byId('plot-next').onclick=()=>pickAddress(catalogue.selectedIndex+1);
  overlays.onclick=e=>{
    const shape=e.target.closest('[data-index]');
    if(shape)pickAddress(Number(shape.dataset.index));
  };
  const target=plots.findIndex(p=>p.id===query.get('plot'));
  const circle=Number(query.get('circle'));
  if(target>=0)pickAddress(target);
  else district(Number.isInteger(circle)&&circle>=1&&circle<=levels.length?circle-1:0);
  const area=byId('area');
  function count(){
    const a=area.valueAsNumber;
    byId('residents').value=quantity(Math.round(net/a));
    byId('per-head').textContent=quantity(a)+' m²';
    area.setAttribute('aria-valuetext',byId('per-head').textContent);
  }
  area.oninput=count;
  byId('base').onclick=()=>{area.value='6.5';count();};
  count();

  // X is fixed at the White Tower. In section coordinates u = Z
  // (north to south), v = -Y (upwards). No perspective correction.
  const cut=window.sevenCircles.section;
  const cutLines=byId('cut-lines'),detail=byId('cut-detail');
  const cutImage=byId('cut-image');
  const planView=[cut.left,-cut.top,cut.width/cut.scale,cut.height/cut.scale];
  cutLines.setAttribute('viewBox',planView.join(' '));
  const diagram=detail.querySelector('image');
  for(const [i,key] of ['x','y','width','height'].entries())diagram.setAttribute(key,planView[i]);
  diagram.setAttribute('href',cutImage.src);
  const cuts=[...roman,'VII'];
  const sides=Array.from(document.querySelectorAll('.cut-sides button'));
  let selectedCut=0,side=-1;
  const tierButtons=cuts.map((name,i)=>{
    const button=document.createElement('button');
    button.type='button';
    button.textContent=name;
    button.setAttribute('aria-label','Section through circle '+name);
    button.onclick=()=>showCut(i);
    byId('cut-level').append(button);
    return button;
  });
  for(const button of sides)button.onclick=()=>{
    side=Number(button.value);
    showCut(selectedCut);
  };
  function showCut(index){
    selectedCut=index;
    const [radius,up,half]=cut.rings[index];
    const next=cut.rings[index+1];
    const full=!next;
    const name='Circle '+cuts[index];
    tierButtons.forEach((button,i)=>button.setAttribute('aria-pressed',i===index));
    for(const b of sides){
      b.disabled=full;
      b.setAttribute('aria-pressed',!full&&side===Number(b.value));
    }
    const middle=full?0:side*(half+next[2])/2;
    const w=full?206:112,h=w*9/16;
    const x=middle-w/2, y=full?-cut.top:-up-h+7;
    detail.setAttribute('viewBox',[x,y,w,h].join(' '));
    byId('cut-caption').textContent=name+(full?' · Citadel':side<0?' · North':' · South');
    byId('cut-up').textContent=metre(up);
    byId('cut-kind').textContent=full?'Circle diameter':'Radial width';
    byId('cut-reach').textContent=metre(full?radius*2:radius-next[0]);
    byId('cut-link').href=viewer+'?plan='+(index+1);
    cutLines.replaceChildren();
    function mark(tag,attrs,caption){
      const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
      for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);
      if(caption)node.textContent=caption;
      cutLines.append(node);
    }
    // Labels sit below each floor on the hatched ground, never on a roof.
    for(const [i,[,floor,extent]] of cut.rings.entries()){
      const label=cuts[i]+'   ·   '+metre(floor);
      const base=-floor+6;
      const d=extent-6;
      mark('path',{d:'M'+(-d)+' '+base+'H-45M45 '+base+'H'+d,class:i===index?'chosen':''});
      mark('text',{x:0,y:base,class:i===index?'chosen':''},label);
    }
    mark('path',{d:'M4 '+(-cut.summit)+'H36',class:'altitude'});
    mark('text',{x:42,y:-cut.summit,class:'altitude'},metre(cut.summit));
    mark('rect',{x,y,width:w,height:h});
  }
  // The same choice is available from the labelled keyboard controls.
  // On the silhouette, choose the band by its position along the ground.
  cutLines.addEventListener('click',event=>{
    const bounds=cutLines.getBoundingClientRect();
    const z=cut.left+(event.clientX-bounds.left)/bounds.width*planView[2];
    side=z<0?-1:1;
    const h=cut.top-(event.clientY-bounds.top)/bounds.height*planView[3];
    const byWidth=cut.rings.filter(([,,half])=>Math.abs(z)<=half).length-1;
    const byLabel=cut.rings.findIndex(([,floor])=>Math.abs(floor-h-6)<13);
    showCut(Math.abs(z)<=45&&byLabel>=0?byLabel:Math.max(0,byWidth));
  });
  showCut(Number.isInteger(circle)&&circle>=1&&circle<=cuts.length?circle-1:0);

  const frames={
    'seventh-plan':['Plan of the Citadel','Living quarters, narrow lanes and covered passages fill the space beyond the court. The fountain and Tree share a lawn. Seven towers are evenly spaced around the wall.'],
    watch:['From the mountain shoulder','The King’s House stands to the west. Beyond the pale stone prow, the roads, orchards and estates of the Pelennor lead the eye to the river on the horizon.'],
    'high-ledge':['From the high ledge','The ridge with the road to the tombs lies between the slope and the walls. Compare the outlines of the galleries, houses and upper wall.'],
    arrival:['At the foot of Mindolluin','Tall houses, ramps between the circles and the pale towers of the Citadel rise above the dark outer wall.'],
    terraces:['The seven circles','Compare the roofline above the first wall and the depth of the streets against the rock. Additional storeys rise over the lower wards.'],
    overhead:['City plan','Circles I–V reach the mountain on either side. The two upper circles close on the west. The road from the plain enters from the east.'],
    front:['Facing the gates','The Great Gate stands on the eastern axis. Just inside, the first street passes beneath the tip of the rock.'],
    approach:['The eastern road','Hedges, planting and a separate track for riders line the road. The eastern face of the mountain rises behind them.'],
    gate:['The Great Gate','The entrance runs between the dark towers. The stone of the outer wall reflects the sky, grass and trees.'],
    tenements:['External stairs','Narrow upper dwellings have separate entrances. Look for the wooden supports, landings and railings.'],
    'north-row':['The northern row','A second entrance leads from the narrow yard to the upper floor. Find one example at plot 294 on the first circle plan.'],
    alley:['The alley','Stone façades face the passage. Light bounces between the upper floors and paving in the narrow gap between the houses.'],
    guesthouse:['The old guesthouse','The residential wing faces Lampwrights’ Street. An open gallery and a forecourt make room for visitors.'],
    market:['The market','Canvas awnings shelter the stalls. This reconstruction places the market in the third circle.'],
    well:['The well','A timber windlass and stone rim stand in a deep opening between the houses. Individual paving slabs are visible underfoot.'],
    healing:['Houses of Healing','The garden and wards stand in the southern part of the sixth circle. A tall wall separates the lawns from the street.'],
    ward:['The eastern ward','The depth of the window openings and height of the sill allow a view of the valley from inside the room.'],
    palace:['The upper city','Tall houses stand around the base of the tower. Narrow streets pass through the gaps between them.'],
    'kings-house':['King’s House','Residential wings and galleries flank the residence on the west side of the Hall of the Kings.'],
    'high-court':['Entrance to the Hall of the Kings','The arches open onto a passage into the hall. Carved stone, vaulted shadows and glazing respond to the light.'],
    throne:['Hall of the Kings','Light falls between the columns onto inlaid marble. The Steward has a separate chair at the foot of the stairs.'],
    tree:['Court of the Fountain','A single lawn surrounds the pool. The shape and position of the roots and branches match the reflection of the Tree in the water.'],
    'west-walls':['The western walls','This view shows the mountain shoulder, the road behind the closed door and the approach to the tombs.'],
    stables:['Stables and pasture','The fences follow the slope. Vegetable gardens and the fields of the Pelennor stretch beyond.'],
    riverbank:['Banks of the Anduin','The bank was out of view in the old scene. Pebbles now show between the grasses and ripples break up reflections of the low sky and trees.']
  };
  const pairs=Object.keys(frames).filter(id=>paired.includes(id));
  picker('pairs','pair-back','pair-next',pairs.map(id=>frames[id][0]),i=>{
    const key=pairs[i], [title,note]=frames[key];
    picture('before','before-'+key,title+'. Revision 3019.20','raw-before');
    picture('after',key,title+'. Revision 3019.21','raw-after');
    byId('pair-link').href=viewer+'?view='+key;
    byId('pair-note').textContent=note;
  });
  const line=byId('divider');
  function divide(){
    const value=line.valueAsNumber;
    byId('pair').style.setProperty('--at',value+'%');
    line.setAttribute('aria-valuetext','Before '+value+'%, after '+(100-value)+'%');
    byId('pair').classList.toggle('one',value<16);
    byId('pair').classList.toggle('two',value>84);
  }
  line.oninput=divide;
  divide();
  const loupe=byId('loupe');
  for(const a of document.querySelectorAll('a.zoom, .raw a')){
    a.onclick=event=>{
      if(!loupe.showModal||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
      event.preventDefault();
      const img=a.querySelector('img')||byId(a.id.replace('raw-',''));
      byId('enlarged').alt=img.alt;
      byId('enlarged').src=a.href;
      loupe.showModal();
    };
  }
  loupe.onclick=event=>{if(event.target===loupe||event.target===byId('enlarged'))loupe.close();};
  loupe.onclose=()=>byId('enlarged').removeAttribute('src');
})();
