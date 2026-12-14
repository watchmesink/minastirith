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
  const viewer = asset ? (local?'./Minas-Tirith.html':'./') : local ? '../dist/Minas-Tirith.html' : '../';
  const label = n => String(n+1).padStart(2,'0');
  const quantity = value => Intl.NumberFormat('ru-RU',{maximumFractionDigits:2}).format(value);
  const metre = n => quantity(n)+' м';
  const pictures = id => asset ? asset(id) : here+id+'.webp';
  for(const a of document.querySelectorAll('[data-scene]')){
    if(local||asset)a.href=viewer+a.search;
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
    for(const b of times)b.setAttribute('aria-pressed',String(b===button));
  };

  const places=[
    ['Белая башня','throne','Книга V, глава 1 · Эскиз',
      'Башня поднимается над Залом королей. Внутри тринадцать ступеней ведут к трону под мраморным навесом. Чёрное кресло Наместника стоит внизу.'],
    ['Королевский дом','kings-house','Комментарий к эскизу Цитадели',
      'Резиденция расположена к западу от зала, ближе к горе. Глубина дома, его крылья и соединительные галереи выбраны для реконструкции.'],
    ['Меретронд','merethrond','Комментарий к эскизу Цитадели',
      'Большой пиршественный зал помещён к северу от Белой башни. Форма портика и тёмная двускатная кровля предположительны.'],
    ['Двор фонтана','tree','Книга V, глава 1',
      'Чаша фонтана и сухое Древо лежат на оси между воротами и башней. У Древа несут службу стражи. Размеры и овальная форма газона выбраны для модели.'],
    ['Седьмые ворота','seventh-gate','Книга V, глава 1 · Эскиз',
      'Верхние ворота выходят на восток. Над аркой вырезана голова в короне. Вплотную к воротам подходит одна из семи башен стены.'],
    ['Северный дом','north-room','Книга V, глава 1',
      'Лестница в пятьдесят ступеней ведёт к комнате с двумя постелями. Окна смотрят на север. Адрес дома выбран так, чтобы со скамьи открывался вид на реку.'],
    ['Помещения стражи','mess','Книга V, глава 1 · Место условно',
      'В книге у стражи есть своя трапезная. В этой версии она выходит в северный переулок. План помещения и его отделка реконструированы.'],
    ['Южная галерея','cloister','Архитектурная гипотеза',
      'На южной стороне двора оставлены крытые переходы между корпусами. Источники не указывают точное назначение зданий на этом участке.'],
    ['Северный переулок','north-way','Книга V, глава 1',
      'Узкий путь несколько раз поворачивает между высокими домами. Восстановлен характер прохода, а точные места поворотов продиктованы контурами соседних зданий.'],
    ['Северная дверь','stores','Книга V, глава 1',
      'У северной двери начинается спуск к кладовым. Нижний коридор освещён, в стене устроены раздаточные окна. Глубина коридора и число окон в книге не заданы.']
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
  const names=['Белая\nбашня','Королевский\nдом','Меретронд','Фонтан','Ворота'];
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
    picture('site-image',snap,i?title:'Зал королей под Белой башней','site-photo');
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
    ['Фонарщики и гостевой дом','tenements','Восток',
      'Четыре неполных ряда домов разделены улицами и проходами во дворы. В глубине кварталов помещаются 106 флигелей. С улицы к верхним комнатам ведут 43 наружные лестницы.'],
    ['Поворот на юг','second-gate','Юго-восток',
      'От Великих ворот путь к следующим воротам уходит на юг. На втором круге 96 домов образуют наружный ряд и 43 — внутренний. Во дворах 19 флигелей и три наружные лестницы.'],
    ['Торговая улица','market','Северо-восток',
      'Путь уходит на север, через скалу. В наружном ряду стоят 69 домов, во внутреннем — 28. Девять прилавков заняли расширение улицы. Местоположение рынка предположительно.'],
    ['Южные мастерские','fourth-street','Юго-восток',
      'Узкая застройка следует изгибу стены. С внешней стороны от улицы стоят 62 дома, с внутренней — 22. Лестницы и крытые галереи чередуются с высокими фасадами.'],
    ['У плеча горы','fifth-street','Северо-восток',
      'В наружном ряду 51 дом, во внутреннем — 13. В этом круге крыльца ближе всего подходят к оси главной улицы. На высоте пятой стены к горе отходит гребень с усыпальницами.'],
    ['Дома Врачевания','healing','Юго-восток',
      'На юге за стеной лечебницы виден сад. К западу расположена дверь на путь к усыпальницам. Над жилой улицей, по другую сторону проезда, стоят 17 служебных корпусов.']
  ];
  const roman=['I','II','III','IV','V','VI'];
  const keys=levels.map((_,i)=>{
    const key=document.createElement('button');
    key.type='button';
    key.textContent=roman[i];
    key.setAttribute('aria-label','Круг '+roman[i]);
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
      ['Жилых домов',homes],['Этажей',lo+'–'+hi],['Пустых усадеб',vacant],
      ['Отметка улицы',metre(up)],['Радиус стены',metre(radius)],['Ворота',direction]
    ]){
      const box=document.createElement('div');
      const dt=document.createElement('dt'),dd=document.createElement('dd');
      dt.textContent=term;
      dd.textContent=value;
      box.append(dt,dd);
      list.append(box);
    }
    picture('street',view,title+'. Круг '+roman[i],'street-photo');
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
  const gap=n=>'≥ '+quantity(Math.floor(n*1000+1e-8)/10)+' см';
  const titleFor=p=>(p.court?'Усадьба ':'Дом ')+p.id.split('-')[1];
  function representative(i){
    if(!i)return 293; // The second entrance shown in the I circle comparison.
    const withWing=plots.findIndex(p=>p.level===i+1&&p.wing);
    return withWing>=0?withWing:plots.findIndex(p=>p.level===i+1&&p.floors>=4);
  }
  for(const key of ['roof-sheet','plan-sheet'])byId(key).setAttribute('href',pictures('roofs'));
  for(const [index,p] of plots.entries()){
    const option=new Option(titleFor(p)+' · '+roman[p.level-1]+' круг',p.id);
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
    byId('map-title').textContent=titleFor(p)+'. Крыши квартала и подход с улицы';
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
    const room=p.court?'Пустующая усадьба с арочным въездом и двумя крыльями. В расчёт жилой площади не входит.':
      p.wing?'Флигель занимает часть двора. Его '+wing+' '+(wing===1?'этаж учтён':wing<5?'этажа учтены':'этажей учтены')+' отдельно.':
      p.stair?'С улицы можно подняться по наружной лестнице к отдельной двери верхнего этажа.':
      p.raised?'В доме '+(p.raised===1?'добавлен один жилой этаж.':'добавлены два жилых этажа.')+' Контур двора сохранён.':
      'Дверь выходит на улицу. На плане показан путь от середины проезда до порога.';
    byId('plot-note').textContent=room;
    byId('map-caption').textContent=titleFor(p)+' · '+roman[p.level-1]+' круг · Улица на отметке '+metre(levels[p.level-1][4]);
    const list=byId('plot-values');
    list.replaceChildren();
    for(const [name,value] of [
      ['Фасад',metre(w)],['Глубина',metre(d)],['Высота',metre(p.height)],
      ['Этажей',p.floors||'—'],['До соседей',gap(p.neighbour)],['До сооружений',gap(p.fixed)]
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
    byId('per-head').textContent=quantity(a)+' м²';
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
    button.setAttribute('aria-label','Разрез круга '+name);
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
    const name=cuts[index]+' круг';
    tierButtons.forEach((button,i)=>button.setAttribute('aria-pressed',i===index));
    for(const b of sides){
      b.disabled=full;
      b.setAttribute('aria-pressed',!full&&side===Number(b.value));
    }
    const middle=full?0:side*(half+next[2])/2;
    const w=full?206:112,h=w*9/16;
    const x=middle-w/2, y=full?-cut.top:-up-h+7;
    detail.setAttribute('viewBox',[x,y,w,h].join(' '));
    byId('cut-caption').textContent=name+(full?' · Цитадель':side<0?' · Север':' · Юг');
    byId('cut-up').textContent=metre(up);
    byId('cut-kind').textContent=full?'Диаметр круга':'Ширина по радиусу';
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
    'seventh-plan':['План Цитадели','За парадным двором появились жилые корпуса, переулки и крытые переходы. Фонтан и Древо занимают общий газон. Башни отмечают окружность стены с одинаковым угловым шагом.'],
    watch:['С плеча горы','На западе виден Королевский дом. За белым каменным мысом открывается Пеленнор с дорогами, садами, усадьбами и рекой на горизонте.'],
    'high-ledge':['С высокого уступа','Между склоном и стенами виден гребень с дорогой к усыпальницам. Изменились очертания галерей, домов и верхней стены.'],
    arrival:['У подножия Миндоллуина','Над тёмной внешней стеной различимы высокие жилые дома, подъёмы между кругами и светлые башни Цитадели.'],
    terraces:['Семь кругов','Сравните высоту крыш над первой стеной и глубину улиц у скалы. В нижних кварталах появились дополнительные жилые этажи.'],
    overhead:['План всего города','Круги I–V подходят к горе с двух сторон. Верхние два замыкаются с запада. Дорога с равнины входит в город с востока.'],
    front:['Со стороны ворот','Великие ворота стоят на восточной оси. За ними первая улица свободно проходит под остриём скалы.'],
    approach:['Восточная дорога','У дороги видны посадки, изгороди и отдельный путь для всадников. Над ними поднимается восточный склон горы.'],
    gate:['Великие ворота','За тёмными башнями виден проход в город. Камень внешней стены отражает небо, траву и деревья перед ней.'],
    tenements:['Наружные лестницы','Узкие верхние квартиры получили отдельные входы. На деревянных лестницах видны опоры, площадки и ограждения.'],
    'north-row':['Северный ряд','Из тесного двора к верхнему этажу ведёт второй вход. Один из таких участков на плане первого круга имеет номер 294.'],
    alley:['Переулок','Каменные фасады обращены к проходу. Свет от верхних этажей и мостовой отражается в узком промежутке между домами.'],
    guesthouse:['Старый гостевой дом','Жилой корпус выходит на улицу Фонарщиков. Перед ним оставлены место для посетителей и открытая галерея.'],
    market:['Рыночная улица','Прилавки стоят под полотняными навесами. Место для этой улицы выбрано на третьем круге.'],
    well:['Колодец','В глубоком проёме между домами видны деревянный ворот и каменный обод. На мостовой читаются отдельные плиты.'],
    healing:['Дома Врачевания','Сад и палаты расположены на юге шестого круга. Высокая стена отделяет газоны от улицы.'],
    ward:['Восточная палата','Глубина проёмов и высота подоконника выбраны с учётом вида на долину из самой комнаты.'],
    palace:['Верхний город','Вокруг башенного комплекса стоят высокие дома. Сквозь разрывы между ними проходят узкие улицы.'],
    'kings-house':['Королевский дом','Жилые крылья и галереи примыкают к резиденции с западной стороны Зала королей.'],
    'high-court':['Вход в Зал королей','За арками оставлен проход внутрь. Каменная резьба, тени под сводами и остекление меняются в зависимости от освещения.'],
    throne:['Зал королей','Свет падает между колоннами на мрамор с инкрустацией. У основания лестницы стоит отдельное кресло Наместника.'],
    tree:['Двор фонтана','Газон теперь единый. Форма ветвей и корней, положение Древа и отражение в чаше рассчитаны для одного пространства.'],
    'west-walls':['Западные стены','С этой стороны видна связь с плечом горы, дорога за закрытой дверью и переход к усыпальницам.'],
    stables:['Стойла и пастбище','Ограждения следуют неровностям склона. За ними продолжаются огороды и поля Пеленнора.'],
    riverbank:['Берег Андуина','В старой версии с этой точки берег не различим. Теперь в просветах травы видна галька, а рябь дробит отражения низкого неба и деревьев.']
  };
  const pairs=Object.keys(frames).filter(id=>paired.includes(id));
  picker('pairs','pair-back','pair-next',pairs.map(id=>frames[id][0]),i=>{
    const key=pairs[i], [title,note]=frames[key];
    picture('before','before-'+key,title+'. Версия 3019.20','raw-before');
    picture('after',key,title+'. Версия 3019.21','raw-after');
    byId('pair-link').href=viewer+'?view='+key;
    byId('pair-note').textContent=note;
  });
  const line=byId('divider');
  function divide(){
    const value=line.valueAsNumber;
    byId('pair').style.setProperty('--at',value+'%');
    line.setAttribute('aria-valuetext','Было '+value+' %, стало '+(100-value)+' %');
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
