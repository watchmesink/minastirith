// Metres from the centre to each side, fore and aft, then full height.
// The same box contains both LODs, the stride and the trailing cloak.
// Take the maximum *scaled* dimensions of all travellers on a lane.
export type Envelope=readonly [halfWidth:number,halfLength:number,height:number];
const extents:Record<string,Envelope>={
  rider:[.46,1.64,2.78],cart:[1.072,3.25,2.77],wain:[1.072,3.27,2.78],
  horse:[.415,1.64,2.132],goat:[.278,.84,1.19],cow:[.544,1.68,1.37],
  dog:[.252,.81,.88],child:[.31,.422,1.54],guard:[.39,.90,2.23],
  soldier:[.39,.90,2.23],adult:[.424,.90,1.921]
};

// The potter can reach past the edge of the tray. Standing workers
// have no stride or cloak movement behind them.
export function envelope(kind:string,speed:number):Envelope{
  if(!speed&&kind!=='cow'&&kind!=='goat')return [.52,kind==='potter' ? .695 : .523,2.12];
  return extents[kind]??extents.adult;
}
