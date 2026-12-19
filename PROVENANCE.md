# Source provenance

Scope: selected engine components from EV-LOONG release 1218-e2-rc71, not the entire application. Modules not listed here are intentionally omitted. The vendor prefix contains upstream Three.js r187 and its intact license.

| Extract | Origin in EV-LOONG | Extraction changes |
| --- | --- | --- |
| `src/physics/suspension.js` | `nord-ride.js` | Four-wheel path only; caller supplies vehicle and chassis properties. No bundled presets. |
| `src/physics/speed-envelope.js` | `nord-traffic.js:createNordTraffic` | The backward planning pass, extracted as a standalone function. |
| `src/physics/drainage.js` | `nord-wet-road.js` | Exported and renamed procedural drainage and rain emitter culling. |
| `src/effects/racing-line.js` | `c2/racing-line.js` | Explicit wheel spacing and branch flag. |
| Other `src/effects/*.js` | Same base path under `c2/` | Original modules with import path adjusted where needed. |
| `vendor/three/*` | `c2/lib/` | Unmodified. |

Verification against the shipping build: 2,160 fixed-step state comparisons across six four-wheel tunings and 400 curvature/grade speed-cap samples matched production output exactly. `npm test` covers the standalone source without using private fixtures or vehicle data. The example tests the effect of changing the synthetic bend radius, not lap AI or a driving game.
