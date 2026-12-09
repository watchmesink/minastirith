import { expect, it } from 'vitest';
import { summarizeFrames } from '../../src/benchmark';
it('reports a stable 60 fps trace',()=>{
  const result=summarizeFrames(Array(600).fill(1000/60),{fixture:true});
  expect(result.medianFps).toBe(60);expect(result.meanFps).toBe(60);
  expect(result.minimumOneSecondFps).toBe(60);expect(result.durationSeconds).toBe(10);
});
it('retains slow frames instead of claiming the median is the minimum',()=>{
  const result=summarizeFrames([...Array(120).fill(16.67),...Array(40).fill(40)],{});
  expect(result.medianFps).toBeCloseTo(59.99,1);expect(result.onePercentLowFps).toBe(25);
  expect(result.minimumOneSecondFps).toBe(25);expect(result.longestFrameMs).toBe(40);
});
