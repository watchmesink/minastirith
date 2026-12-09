# Performance improvement plan

## Current state

The existing 45-second, 2560 × 1440 Balanced route on revision 3019.10 measured 59.68 mean FPS in native Chrome, but its slowest second fell to 49 FPS and one frame took 83.3 ms. Its peak workload was 634 draw calls and 14.76 million drawn triangles across all passes. These figures are a reference, not a direct before/after comparison with a new run.

District detail streams in with a roughly 600 ms dithered fade. The geometry is static during that fade. `SectorStreamer.update()` currently calls `onChange()` on every intermediate fade update, and the viewer maps that callback to `sun.shadow.needsUpdate = true`. This rerenders the large directional shadow map repeatedly even when only the color-pass fade uniform changed.

## Change

1. Record a fresh baseline with the existing fixed route and keep its output separate from the historical validation files.
2. Invalidate the shadow map when a district's low or high mesh changes visibility, or when a district is attached or removed. Do not invalidate it for intermediate changes to the dither uniform. Preserve the existing fade and the shadow refresh at both endpoints.
3. Record total draw calls, drawn triangles and shadow-refresh requests during the route, then repeat it with the same browser mode, quality and render size. Compare those totals alongside mean FPS, slowest-second FPS, longest frame and peak workload. Treat frame-time differences as directional because browser scheduling and streaming vary between runs.

## Success criteria

- The transition still reveals detailed districts and restores the distant district on fade-out.
- Shadow updates occur at visibility boundaries and when scene content changes, rather than at every fade step.
- The route shows reduced redundant draw work across the full flight; any frame-time claim is supported by the measured before/after records.

## Result (5 October 2026)

The same headless Chrome route ran before and after the change at 2560 × 1440, Balanced quality and 100% rendering scale. The native Chrome window became hidden and cancelled its recording, so these two complete runs are compared only with each other. Raw records: [before](validation/performance-shadow-before.json) and [after](validation/performance-shadow-after.json).

| Measure | Before | After |
| --- | ---: | ---: |
| Shadow-refresh requests | 386 | 114 |
| Draw calls per rendered frame | 299.8 | 294.7 |
| Drawn triangles per rendered frame | 6.78 million | 6.68 million |
| Mean FPS | 56.75 | 57.47 |
| Slowest second | 16 FPS | 41 FPS |
| Longest frame | 216.6 ms | 183.3 ms |

Shadow-refresh requests fell by 70%. The draw-work averages include route warmup and differ slightly in frame count (2,552 before; 2,590 after). Total drawn triangles across the whole route were effectively flat, and both runs reached the same peak workload. The frame-time improvement in this pair is not conclusive because headless browser scheduling produced large stalls. The change targets repeated GPU shadow work during fades without reducing geometric detail or the rendering resolution.
