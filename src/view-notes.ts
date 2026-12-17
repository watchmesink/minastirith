import { address, describe, floorArea, plots } from './districts';
import type { Viewpoint } from './types';

// Distinguish what fixes an object's location from choices made to finish it.
const notes:Record<string,string>={
  'north-row':'Two flights reach the upper household of House 294. This is one of 46 outside stairs distributed between lower dwellings. Their locations are reconstructed.',
  stalls:'Nine small traders face the street. The position of the stalls, the goods and the striped awnings are inferred.',
  well:'The stone curb and wooden winding drum stand at the southern end of the market. Their position and the arrangement of the winding gear are inferred.',
  'wall-walk':'Seven towers stand at equal intervals along the wall in the account of the manuscript plan. This view looks towards one of them from the southern walk. The form of the tower and the lodgings inside the wall are inferred.',
  'high-ledge':'From the north face of Mindolluin the Citadel stands clear of the mountain. The White Tower rises above the seven towers of its wall. The ledge and the farmland in the distance are reconstructed.',
  'service-yards':'Here the houses of the sixth circle face a row of enclosed yards across the street. The yards and their service wings are inferred. They contribute no floor area to the housing estimate.',
  outwall:'The outer face of the wall is black and smooth. The pale stone on the wall walk, the form of its towers and their spacing are a reconstruction.',
  'lampwrights':'In the first circle, Rath Celerdain leads straight to the Great Gate. Its name is the Street of Lampwrights. The workshop, sign and lanterns are conjectural.',
  'arcade':'The stone houses of Minas Tirith are described as tall, with narrow streets between them. The galleries across the lanes are one way to fit dwellings over a public passage.',
  'second-gate':'The second gate faces towards the south. The upward street then crosses the rock through the first of five arched passages. The flag, doors and landing are inferred.',
  'third-gate':'The third gate faces towards the north. The next stretch of the street rises on the other side of the rock. The door leaves and jambs are a reconstruction.',
  'fourth-gate':'Above the third gate the road alternates from side to side. The orientation of this gate follows that sequence. The precise angle and the housing below it are inferred.',
  'fourth-street':'The main street continues between a gate in the south and the next ascent in the north. The row of shops in the fourth circle is an interpretation.',
  'fifth-gate':'The fifth gate is turned towards the north in the alternating sequence. At the rear of the city, the height of its wall corresponds to the shoulder of rock.',
  'fifth-street':'The fifth street passes through the rock on its way to the sixth gate. The stone façades, shops and openings are reconstructed.',
  'sixth-gate':'The sixth gate faces towards the south. The Houses of Healing are on this side of the city. The arches that carry the rising road above the street are inferred.',
  greensward:'The greensward of the Houses of Healing lies behind the south wall, overlooking the Anduin. The walks, stone seats, lamps and tree species are inferred.',
  'ward':'The Houses of Healing have a room from which a patient may look east. The two stone arches, chair, table and view from this particular floor are a reconstruction.',
  'viaduct':'The last stretch of the climb enters the rock and is lit by lamps. The supporting arches and two bends under the paved summit are inferred.',
  'seventh-plan':'The plan described in Sauron Defeated, “Many Partings” (p. 67), has seven towers at equal intervals. The court is seven hundred feet above the plain. The hall below the White Tower, the residence to the west and the hall of feasts to the north follow the text and the sketch described in Sauron Defeated. The other plots are inferred.',
  'merethrond':'Christopher Tolkien describes a sketch in which the hall of feasts lies north of the Tower Hall. The dimensions of Merethrond, its buttresses and the roof lantern are inferred.',
  'cloister':'The lodgings and covered walks south of the Tower Hall give a second approach to the forecourt. The form and use of this court are conjectural.',
  'north-way':'The way from the Tower Hall to the northern lodging runs between high stone buildings and ends at a stair. The route here is reconstructed between the actual doorways.',
  'mess':'The Guard has its own mess. It occupies a small building near the northern lodging in this reconstruction. Its exact address is unknown.',
  'north-window':'Three high windows look north over the bend of the Anduin. The deep sill hides the view from a small observer on the floor. Hold Z to look towards the river. The distance to this reach is inferred from the map.',
  'north-room':'The lodging is reached by a stair and has three deep windows towards the north. The beds, curtains, table and chairs follow the room described in Book V. The floor plan is inferred.',
  'stores':'A long stair leads down from a door on the north side of the Tower. Below it, a wide lamp-lit passage has hatches opening into stores. The spacing of the vaults is inferred.',
  'five-leagues':'Seen from above the eastern gate, the river at Osgiliath is about five leagues away. The line of sight follows the working map. Hold Z for a closer look at the broken crossing.',
  'woods':'Across the Anduin, Ithilien lies between the river and the mountains. The groves in this valley are inferred from the geography and descriptions of the wooded land.',
  arrival:'The city stands on the Hill of Guard below Mindolluin. Frodo sees the pennons from Amon Hen in The Fellowship of the Ring, Book II, chapter 10. Their colours are inferred.',
  ridge:'The Hill of Guard is joined to Mindolluin by a narrow shoulder at the level of the fifth wall. The rock ledge above it and the bends in the road are reconstructed.',
  watch:'The western shoulder carries the road to the houses of the dead. Across the fields, the Anduin bends towards the Harlond. The exact slopes are reconstructed.',
  afterglow:'The plain white standard belongs to the Stewards. The many-sided lantern and crystal point are a reading of the tower seen by Pippin.',
  ascent:'An ancient way climbs Mindolluin from its southern foot. The path here follows the grade of the model. Its turns and individual stone steps are inferred.',
  'high-field':'The Kings went to a high field below the mountain snows. The view down to the towers and the position on the southern spur inform this reconstruction of its edge.',
  seedling:'In the stony waste a single young White Tree will be found and taken to the City. This March scene imagines its appearance before the flowering. Its position in the field is conjectural.',
  mindolluin:'The White Mountains run west from Mindolluin. The relief, snow line and shape of the surrounding peaks are imagined.',
  townlands:'Pippin sees cultivated fields, orchards, drying kilns, granaries, livestock pens and cattle sheds. The layout of this working yard and its buildings is a reconstruction.',
  brook:'Many small streams descend from the uplands through the Pelennor to Anduin. Their courses, the bridge on this road and the openings through the outer wall are inferred.',
  'south-road':'Covered wains use the paving. To the east runs a green riding strip, then a low wall. The widths of the two lanes and the pattern of traffic are inferred.',
  tenements:'An outside stair gives access to a separate upper dwelling. The upper rooms, extensions and stair layouts are part of the housing estimate. Tolkien gives no census for the city.',
  vaults:'These sheltered yards occupy the reconstructed western ends of the lower circles. Their buildings are outside the estimate for residential floor area.',
  approach:'Pippin and Gandalf see farmland, folds and orchards inside the Rammas. This approach follows the road from Osgiliath.',
  gate:'The outer face of the first wall is dark, smooth and hard. The Great Gate faces east. Iron doors roll open on steel posts. The paired towers, carved figures and silver relief are a reconstruction.',
  threshold:'The first circle passes across the foot of the great rock. Only the five higher streets enter tunnels. The ironwork follows the description of the doors in Book V, chapter 4.',
  lookout:'A stone seat stands below the sill at the eastern end of the battlement. From this height the Great Gate and the three roads draw together below the viewer.',
  terraces:'The second gate faces partly south, the third partly north. The way alternates as it ascends, cutting through the rock. The gradients and exact turns are inferred.',
  citadel:'The Court of the Fountain lies before the doors of the Tower Hall. The plan described in Sauron Defeated, “Many Partings”, places seven towers at equal intervals around the highest circle, one beside the gate.',
  palace:'The arrangement follows the text and published accounts of Tolkien’s rough Citadel plan. The exact building footprints and the profiles of the roofs are inferred.',
  'high-court':'A guard stands at either side of the Hall entrance. The book describes the guards and the great doors. The arcaded porch is reconstructed.',
  anor:'The secret room beneath the summit has narrow windows. Unfinished Tales, Part IV, “The Palantíri”, describes low round tables of black marble with a hollow for the stone. The vault, floor hatch and size of this stone are inferred.',
  throne:'The empty throne is raised above the plain black seat of the Steward. Figures of the kings stand between black marble pillars. Many-coloured strands cross the white pavement beneath the gold vault (V.1, corrected text).',
  'kings-house':'The royal residence stands behind the Tower Hall. Merethrond lies north of it. The roof lantern, windows and small courts are interpretations.',
  tree:'The old White Tree still stands by the fountain, leafless, with a broken branch over the water. The new sapling comes later, in Book VI, chapter 5.',
  'seventh-gate':'The east-facing gate bears the head of a crowned king. The carving here borrows the swept wings and high crown from Tolkien’s sketch in Letter 211.',
  'prow-passage':'Follow the dark bands through the arch south of the Seventh Gate. They lead around the cutting to the stone seat at the prow. The position and form of this small gate are inferred.',
  prow:'The edge of the rock projects east like a ship’s keel. Five lower streets pass through it. The first circle remains open across its foot.',
  healing:'The wards and their lawns lie on the south of the sixth circle, close to the Citadel gate. The garden looks south and east, as in Book VI, chapter 5.',
  hallows:'The Silent Street runs west among pale domes and stone figures. The House of the Stewards has a great dome. The ribbing and the individual tomb sites are inferred.',
  'fen-hollen':'A porter keeps the Closed Door in the rear wall of the sixth circle. Beyond it, a winding road descends towards the tombs.',
  shoulder:'The neck joining the city hill to the mountain rises to the height of the fifth wall. Its exposed rock faces and the turns of the road are reconstructed.',
  'west-walls':'The upper two walls close behind the Citadel. The lower five end against the hill in this interpretation of the western slope.',
  'south-walls':'The south side reveals the staggered gates and rising streets. The spacing of buildings and height of each intermediate terrace are estimates.',
  track:'A farm lane winding through the townlands of Minas Tirith. The groves and orchards follow the description of the Pelennor. The wheel tracks and the bend in the lane are imagined.',
  orchard:'Pippin sees orchards, pastures and homesteads within the outer defences. The planting, track and individual farms are reconstructed.',
  riverbank:'The crossing at Osgiliath lies northeast of Minas Tirith. The width of the river, gravel bars and trees are inferred.',
  pelennor:'The wall around the Pelennor encloses an inhabited landscape. Its course follows the working map and the distances in the opening of Book V.',
  anduin:'Osgiliath occupies both banks of the Anduin. The city is shown after the loss of the last bridge in 3018. The street plan is reconstructed.',
  causeway:'The road from Osgiliath passes between two towers in the Rammas Echor. The model puts them four leagues from the Great Gate.',
  osgiliath:'Boromir recalls the destruction of the last bridge. Broken approaches and surviving piers are inferred. The Dome of Stars had already fallen centuries earlier.',
  harlond:'The port lies outside the southern wall of the Pelennor, where the river runs closest to the city. Its wharves, hoists and boats are reconstructed.',
  overhead:'Seven walls ascend towards the Citadel. The level of the highest court and the rise of the White Tower follow the text. The radii are estimates.',
  front:'The Great Gate faces east. The keel divides the circles above the first and reaches from the Citadel towards the opening in the outer wall.',
  alley:'This street is an example of how narrow houses with shared walls, upper dwellings, court wings and outdoor stairs could fit inside the first circle.',
  market:'The shops and stalls are an imagined market in the third circle. The arches leave the route between gates clear.',
  potters:'The workshops and their wares are an interpretation of everyday life in the city. Their location is conjectural.',
  fountain:'A reconstructed wayside basin on the lower avenue. The fountain beside the White Tree stands much higher, inside the Citadel.',
  'paved-way':'The second gate faces partly south, the third partly north. This view follows the climb to the third gate. The vaulted shops and chambers under the stairs are inferred.',
  stables:'These country stables are reconstructed from the description of the Pelennor. The stalls used by the riders in Book V are inside the sixth circle.',
  guesthouse:'The Old Guesthouse stands on Lampwrights’ Street in the first circle. The two wings embrace a small lawn. The proportions of the court are inferred.',
  messengers:'Shadowfax is taken to the sixth-circle stables, near the lodgings for messengers. Their precise location along this street is inferred.',
};

export function sourceNote(view:Viewpoint):[string,string]{
  const chapter=view.reference.match(/^(ROTK|FOTR|TTT)-([IV]+)\.(\d+)$/);
  const reference=chapter
    ? (chapter[1]==='ROTK'?'The Return of the King':chapter[1]==='TTT'?'The Two Towers':'The Fellowship of the Ring')+
       ' · Book '+chapter[2]+', chapter '+chapter[3]
    : view.reference==='HoME-IX'?'Sauron Defeated · Many Partings'
    : view.reference==='tolkien-1948'?'Tolkien’s working map of Gondor':'Reconstructed location';
  const home=plots[address(view.id)];
  if(home)return [reference,home.court?describe(home):describe(home)+'. The model gives this plot '+Math.round(floorArea(home))+' m² of gross floor area. Its address and form are inferred.'];
  return [reference,notes[view.id]??view.subtitle];
}

export const searchText=(value:string)=>value.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim();
