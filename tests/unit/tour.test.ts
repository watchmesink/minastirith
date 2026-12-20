import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { frameView } from '../../src/camera-path';
import { compose, defences, runtime, sequence, Tour } from '../../src/tour';
import type { Viewpoint } from '../../src/types';
import viewpoints from '../../assets/source/viewpoints.json';

const views=viewpoints as Viewpoint[];

describe('guided tour',()=>{
  it('holds actions for loading and pause, and starts the same gesture again on a return visit',()=>{
    const film=new Tour(views,()=>{},defences);
    const choose=(delta:number)=>{
      film.skip(delta);
      film.update(.02,1.8,true,false);
      film.update(.02,1.8,true,false);
    };
    expect(new Tour(views,()=>{}).moment).toBeUndefined();
    const n=defences.findIndex(s=>s.id==='tower-passage');
    choose(n);
    const start=film.moment!;
    expect(start).toBe(defences[n].moment);
    for(let i=0;i<40;i++)film.update(.025,1.8,false,false);
    expect(film.moment).toBe(start);
    for(let i=0;i<20;i++)film.update(.025,1.8,true,false);
    expect(film.moment).toBeCloseTo(start+.5);
    film.paused=true;
    for(let i=0;i<10;i++)film.update(.05,1.8,true,false);
    expect(film.moment).toBeCloseTo(start+.5);
    choose(1);
    expect(film.moment).toBe(defences[n+1].moment);
    choose(-1);
    expect(film.moment).toBe(start);
  });
  it('visits the full second route without changing the original tour or its timing',()=>{
    const visits:string[]=[];
    const film=new Tour(views,v=>visits.push(v.id),defences);
    let done=false;
    for(let i=0;i<4000&&!done;i++)done=film.update(1/30,.47,true,false);
    expect(done).toBe(true);
    expect(film.progress).toBe(1);
    expect(visits).toEqual(defences.map(s=>s.id));
    expect(visits).toHaveLength(20);
    expect(defences.reduce((t,s)=>t+s.seconds,0)).toBe(86.5);
    expect([sequence.length,runtime]).toEqual([16,96]);
  });
  it('prints the outgoing shot first and holds it while the new district is loading',()=>{
    const changes:string[]=[];
    const tour=new Tour(views,v=>changes.push(v.id));
    tour.update(1/60,1.6,false,false);
    expect(tour.dissolve).toBe(0);
    expect(changes).toEqual([]);
    for(let i=0;i<100;i++)tour.update(1/60,1.6,false,false);
    expect(changes).toEqual([sequence[0].id]);
    expect(tour.dissolve).toBeGreaterThan(0);
    expect(tour.dissolve).toBeLessThan(.001);
    expect(tour.progress).toBe(0);
    for(let i=0;i<45;i++)tour.update(1/60,1.6,true,false);
    expect(tour.progress).toBeGreaterThan(0);
    tour.paused=true;
    const elapsed=tour.elapsed;
    tour.update(6,1.6,true,false);
    expect(tour.elapsed).toBe(elapsed);
    expect(tour.dissolve).toBe(-1);
    tour.skip(1);
    for(let i=0;i<5;i++)tour.update(1/60,1.6,true,false);
    expect(changes).toEqual([sequence[0].id,sequence[1].id]);
    expect(tour.paused).toBe(false);
  });
  it('can finish after optional download failures and land exactly on the last authored shot',()=>{
    const changes:string[]=[];
    const tour=new Tour(views,(v,light)=>changes.push(v.id+'-'+light));
    const eye=new Vector3(),aim=new Vector3();
    let finished=false,previous=0;
    for(let i=0;i<30*(runtime+40)&&!finished;i++){
      finished=tour.update(1/30,.46,false,false);
      if(tour.progress<previous)throw Error('Progress went backwards');
      previous=tour.progress;
    }
    expect(finished).toBe(true);
    expect(tour.progress).toBe(1);
    expect(changes).toEqual(sequence.map(s=>s.id+'-'+s.light));
    const v=views.find(v=>v.id===sequence.at(-1)!.id)!;
    const final=frameView(v,.46);
    expect(tour.frame(eye,aim)).toBeCloseTo(final.fov,6);
    expect(eye.distanceTo(final.position)).toBeLessThan(.0001);
    expect(aim.distanceTo(final.target)).toBeLessThan(.0001);
  });
  it('uses still compositions when reduced motion is enabled',()=>{
    for(const shot of [...sequence,...defences]){
      const view=views.find(v=>v.id===shot.id)!;
      const {start,end}=compose(shot,view,1.7,true);
      expect(start).toEqual(end);
    }
  });
});
