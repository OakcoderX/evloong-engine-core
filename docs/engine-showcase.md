# How EV-LOONG’s AI starts braking before a corner

An apex speed limit only tells the car how slow it needs to be *at* the bend. It doesn’t tell the car what to do on the straight. The [planner in EV-LOONG Engine Core](../src/physics/speed-envelope.js) starts with the local curvature caps and works backward around the loop to calculate a speed the car can still brake from. The pass wraps across the start/finish seam. It uses the track’s grade when estimating the available deceleration.

## Try it without WebGL

From the repository root, run `python3 -m http.server 8080 --bind 127.0.0.1` and open `http://127.0.0.1:8080/examples/`. The slider changes the curvature of a bend on a synthetic road. Here’s what the actual released planner returned on the same flat, 120-sample fixture (samples 6 m apart):

| Bend curvature | Speed cap at the bend | Speed cap 60 m before it |
| --- | ---: | ---: |
| 0.010 m⁻¹ | 127 km/h | 171 km/h |
| 0.038 m⁻¹ | 65 km/h | 132 km/h |
| 0.060 m⁻¹ | 52 km/h | 125 km/h |

These are game-model speed caps on synthetic data, not braking telemetry or guidance for real driving. The MIT preview includes this planner and other selected engine components, not the full steering/controller stack, the game, or its assets.

## Reproduce a corner just after the start/finish line

This synthetic track has one tight bend at sample 2. A car passing sample 119 is still 18 m before that bend. Does the cap begin dropping *before* the lap counter resets? Run this from the repository root using the published preview:

```sh
node --input-type=module <<'JS'
import { buildSpeedEnvelope } from './src/physics/speed-envelope.js';
const track = Array.from({ length: 120 }, (_, i) => ({
  curve: i === 2 ? 0.038 : 0,
  grade: 0,
}));
const caps = buildSpeedEnvelope(track, 6);
const offset = 37;
const rotated = track.slice(offset).concat(track.slice(0, offset));
const rotatedCaps = buildSpeedEnvelope(rotated, 6);
for (const i of [112, 119, 0, 2]) {
  const metresToBend = ((122 - i) % 120) * 6;
  console.log(i, metresToBend, Math.round(caps[i] * 3.6));
}
const maxDelta = Math.max(...Array.from(caps, (v, i) =>
  Math.abs(v - rotatedCaps[(i + 120 - offset) % 120])));
console.log('Maximum change after moving the lap seam:', maxDelta, 'm/s');
JS
```

| Sample | Distance to bend | Game-model cap |
| ---: | ---: | ---: |
| 112 | 60 m | 132 km/h |
| 119 | 18 m | 90 km/h |
| 0 | 12 m | 83 km/h |
| 2 | 0 m | 65 km/h |

For this fixture, shifting the lap seam by 37 samples changed none of the 120 caps after aligning the indices. This checks that the cap is already falling before the line and that this particular fixture does not depend on where the lap starts. It does not test steering, the full opponent controller, or actual braking distance.

中文：把弯放在起跑线后 12 米，车在过线之前就已经降速。将起跑线平移后对齐采样点，这个样例的 120 个限速值都不变。只验证开源限速算法，不代表整车实测。

Got a small synthetic case where the cap behaves unexpectedly, such as a tight bend spanning the lap seam? [Share the shortest reproduction you can in issue #1](https://github.com/OakcoderX/evloong-engine-core/issues/1).

[Play EV-LOONG](https://evloong.crdc95k4nj.chatgpt.site/?lang=en) · [Download the MIT engine-core preview](https://github.com/OakcoderX/evloong-engine-core/releases/tag/v0.1.0-preview.1) · If you find the game interesting, [I’d love your support on YC’s Astra Games](https://astra-games.ycombinator.com/g/ev-loong-electric-racing-ji).

中文速读：弯里的限速还不够，AI 要从弯心往回算，在直道上提前减速。上表用开源代码、相同虚构赛道采样，只改弯道曲率。示例不需要 WebGL，也不包含完整赛车游戏。

**Also by SoloPup:** [SoloPup Memory](https://github.com/OakcoderX/solopup-memory) is a separate open-source DSH workspace-memory plugin. It is not used by the game or required to run the engine demo.
