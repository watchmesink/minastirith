import { CatmullRomCurve3, Vector3 } from 'three';
import type { Vec3 } from './types';

export const BENCHMARK_ROUTE: { position: Vec3; target: Vec3 }[] = [
  { position:[1100,485,940], target:[-40,104,0] },
  { position:[760,300,500], target:[60,112,0] },
  { position:[570,130,150], target:[390,20,0] },
  { position:[485,48,25], target:[410,12,0] },
  { position:[461,8,0], target:[405,9,0] },
  { position:[420,7,0], target:[381,8,0] },
  { position:[394,7,0], target:[381,8,20] },
  { position:[381,7,30], target:[376,9,62] },
  { position:[376,8,62], target:[361,24,112] },
  { position:[365,45,110], target:[320,76,145] },
  { position:[420,140,175], target:[95,135,0] },
  { position:[302,103,65], target:[100,165,0] },
  { position:[300,110,115], target:[60,197,0] },
  { position:[535,180,365], target:[80,120,0] },
  { position:[267,325,240], target:[0,211,0] },
  { position:[90,270,80], target:[-18,240,-4] },
  { position:[76,230,36], target:[-18,246,-4] },
  { position:[80,242,-38], target:[-14,264,-29] },
  { position:[68,270,-75], target:[-14,264,-29] },
  { position:[1,980,.1], target:[0,40,0] },
  { position:[890,440,-760], target:[0,134,0] },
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
