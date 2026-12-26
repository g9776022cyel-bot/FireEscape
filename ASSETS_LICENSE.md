# Third-party assets

This is an educational game prototype; no paid assets are required.

| Asset | Author / provider | License | Usage |
|---|---|---|---|
| [Painted Plaster Wall](https://polyhaven.com/a/painted_plaster_wall) | Amal Kumar / Poly Haven | CC0 1.0 | Wall diffuse, GL normal, roughness |
| [Tiled Floor 001](https://polyhaven.com/a/tiled_floor_001) | Dimitrios Savva, Rob Tuytel / Poly Haven | CC0 1.0 | Floor diffuse, GL normal, roughness |
| [Oak Veneer 01](https://polyhaven.com/a/oak_veneer_01) | Jenelle van Heerden / Poly Haven | CC0 1.0 | Wooden door diffuse, GL normal, roughness |
| [Three.js r180](https://github.com/mrdoob/three.js/tree/r180) | Three.js contributors | MIT | Renderer; bundled license supplied with offline package |

[Poly Haven asset license](https://polyhaven.com/license) · [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) · [API terms](https://polyhaven.com/our-api)

From v0.0.9 all seven scenes use the same local WebGL lighting pass. Geometry, surface noise, wall and floor occlusion, reflections and the smoke volumes are generated in the game. No additional model or texture downloads are needed for this path. The B06 voice recording and exit pictograms are unchanged.

The previous Three.js renderer is loaded only if this pass is unavailable. It requests the fixed-resolution 1K maps from the provider's download CDN without live API calls by players. The optional bundled build resolves the files using a FireEscape-specific User-Agent, verifies upstream MD5 where provided and packs them locally. The original basic WebGL renderer remains a final fallback. No endorsement is implied.
