import { CatmullRomCurve3, Vector3 } from 'three';
import type { Vec3 } from './types';

export const BENCHMARK_ROUTE: { position: Vec3; target: Vec3 }[] = [
  // Revision 3019.17: the first wall stands at 316 m; the route enters the Great Gate,
  // follows the first circle's inner street and climbs past the ramps to the Citadel.
  { position:[815,390,705], target:[-30,100,0] },
  { position:[560,230,380], target:[40,100,0] },
  { position:[420,100,110], target:[270,20,0] },
  { position:[350,40,20], target:[280,12,0] },
  { position:[322,8,0], target:[275,9,0] },
  { position:[292,7,0], target:[262,8,0] },
  { position:[262,7,4], target:[259,8,30] },
  { position:[260,7,30], target:[254,9,62] },
  { position:[255,8,62], target:[236,10,110] },
  { position:[246,30,110], target:[200,60,150] },
  { position:[330,120,160], target:[80,120,0] },
  { position:[222,95,60], target:[90,150,0] },
  { position:[215,110,90], target:[50,190,0] },
  { position:[420,170,280], target:[60,120,0] },
  { position:[267,325,240], target:[0,211,0] },
  { position:[90,270,80], target:[-18,240,-4] },
  { position:[76,230,36], target:[-18,246,-4] },
  // Pass inside the wall tower beside the Seventh Gate.
  { position:[67,242,-38], target:[-11,264,0] },
  { position:[68,270,-75], target:[-11,264,0] },
  { position:[1,980,.1], target:[0,40,0] },
  { position:[680,340,-580], target:[0,134,0] },
];
export interface BenchmarkResult {
  schema: 1;
  capturedAt: string;
  durationSeconds: number;
  frames: number;
  medianFps: number;
  meanFps: number;
  onePercentLowFps: number;
  minimumOneSecondFps: number;
  p95FrameMs: number;
  longestFrameMs: number;
  frameTimesMs: number[];
  metadata: Record<string, unknown>;
}

export function summarizeFrames(samples: number[], metadata: Record<string,unknown>): BenchmarkResult {
  const sorted=[...samples].sort((a,b)=>a-b);
  const percentile=(p:number)=>sorted[Math.min(sorted.length-1,Math.floor(p*sorted.length))] || 0;
  let sum=0,minimum=Infinity,left=0;
  for(let right=0;right<samples.length;right++) {
    sum+=samples[right];
    while(sum-samples[left]>=1000) sum-=samples[left++];
    if(sum>=950) minimum=Math.min(minimum,(right-left+1)*1000/sum);
  }
  const total=samples.reduce((a,b)=>a+b,0);
  return {
    schema:1,capturedAt:new Date().toISOString(),durationSeconds:+(total/1000).toFixed(3),frames:samples.length,
    medianFps:+(1000/Math.max(.01,percentile(.5))).toFixed(2),
    meanFps:+(samples.length*1000/Math.max(.01,total)).toFixed(2),
    onePercentLowFps:+(1000/Math.max(.01,percentile(.99))).toFixed(2),
    minimumOneSecondFps:Number.isFinite(minimum)?+minimum.toFixed(2):0,
    p95FrameMs:+percentile(.95).toFixed(3),longestFrameMs:+(sorted.at(-1)||0).toFixed(3),
    frameTimesMs:samples.map(n=>+n.toFixed(3)),metadata,
  };
}

export class BenchmarkFlight {
  readonly positionCurve=new CatmullRomCurve3(BENCHMARK_ROUTE.map(v=>new Vector3().fromArray(v.position)),false,'centripetal');
  readonly targetCurve=new CatmullRomCurve3(BENCHMARK_ROUTE.map(v=>new Vector3().fromArray(v.target)),false,'centripetal');
  readonly samples:number[]=[];
  started=0;
  constructor(readonly duration:number,readonly finish:(samples:number[])=>void) {}
  update(now:number,dt:number,position:Vector3,target:Vector3):boolean {
    if(!this.started)this.started=now;
    const elapsed=now-this.started;
    const fraction=Math.min(1,elapsed/this.duration);
    this.positionCurve.getPoint(fraction,position);
    this.targetCurve.getPoint(fraction,target);
    if(elapsed>750)this.samples.push(dt);
    if(fraction===1){this.finish(this.samples);return true;}
    return false;
  }
}
