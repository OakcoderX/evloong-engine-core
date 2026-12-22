# EV-LOONG Engine Core

[简体中文](README.zh-CN.md) · [Play the game](https://evloong.crdc95k4nj.chatgpt.site/?lang=en) · [Astra Games showcase](https://astra-games.ycombinator.com/g/ev-loong-electric-racing-ji)

An **engine core preview** extracted from EV-LOONG, SoloPup's browser racing game. It is not the complete game or a turnkey engine. It releases reusable pieces, not branded vehicles, geographic circuit files, voice recordings, music, textures, or the online service.

- Four-wheel spring/damper and anti-roll simulation, with load transfer, road grade and bank, aero load and airborne transitions.
- AI braking preview: a backward pass over circuit curvature and grade that starts braking before the limiting corner.
- Procedural drainage, wrapped visual tyre history, water displacement and particle / brake heat helpers.
- Three.js r187 for visual effects only; suspension, braking and drainage require no graphics API or npm dependencies.

## Try it or help test

**EV-LOONG** is the playable game. **EV-LOONG Engine Core** is the MIT-licensed collection of reusable components extracted from it. **Astra Games** is the YC showcase for that same game. SoloPup is the maker; [SoloPup Memory](https://github.com/OakcoderX/solopup-memory) is a separate project, not part of the game or engine.

- **Players:** [Open the browser game](https://evloong.crdc95k4nj.chatgpt.site/?lang=en). If you enjoy it, you can leave a like on the [Astra Games showcase](https://astra-games.ycombinator.com/g/ev-loong-electric-racing-ji). Curious what worked or didn’t? [Tell us about your first run](https://github.com/OakcoderX/evloong-engine-core/issues/2).
- **Developers:** [Download the engine-core preview](https://github.com/OakcoderX/evloong-engine-core/releases/tag/v0.1.0-preview.1) and [try the no-WebGL braking example or share a reproducible case](https://github.com/OakcoderX/evloong-engine-core/issues/1).

**Also by SoloPup:** [EV Loong: Dongchuan Off-Road](https://astra-games.ycombinator.com/g/ev-loong-dongchuan-off-road-xy) is a separate game: a 6.89 km off-road course through Yunnan’s red-earth hills, with river crossings and changing weather. This repository documents the original circuit racer, not the Dongchuan game.

[Engineering walkthrough: why the AI brakes before the bend](docs/engine-showcase.md).

## Run

Node 22+ and Python 3:

```sh
npm test
python3 -m http.server 8080 --bind 127.0.0.1
```

Open http://127.0.0.1:8080/examples/ for the synthetic AI braking visualization. Drag the slider and compare the corner cap and the cap 60 metres earlier. No WebGL is needed for this example. [Play the full EV-LOONG game](https://evloong.crdc95k4nj.chatgpt.site/) in a WebGL-capable browser.

Library entry: `src/index.js`. Physics units: metres, seconds, metres per second, radians. The canonical game uses a 120 Hz physics step. Braking uses uniformly spaced samples (fixed gap in metres) with curvature in inverse metres and dimensionless grade. The last point wraps to the first. This is game tuning, not a model for real-world vehicle design, control, or safety.

## Provenance and scope

EV-LOONG build `1218-e2-rc71`, Engine API `2.0.0-rc.1`. Public-preview numbering here is separate. The simulation algorithms came from the actual game: car/tuning presets were removed from the four-wheel suspension, the braking planning pass was separated from the larger AI controller, and visual tyre spacing is passed in rather than looked up by vehicle name. Dry/wet rendering effects are still integration primitives. The full renderer, collision / driving loop and opponent controller remain tied to the game; do not assume that this preview reproduces the whole live game. The test suite validates CPU semantics and shader source transformation, not GPU rendering or mobile performance.

Three.js is redistributed under its original MIT notice in `vendor/three/LICENSE`. The original engine code and documentation in this repository are available under the [MIT license](LICENSE). This does not license assets, names or materials in the separately hosted game or linked showcase.
