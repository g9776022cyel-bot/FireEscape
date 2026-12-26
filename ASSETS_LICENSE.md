# Third-party assets

This is an educational game prototype; no paid assets are required.

| Asset | Author / provider | License | Usage |
|---|---|---|---|
| [Painted Plaster Wall](https://polyhaven.com/a/painted_plaster_wall) | Amal Kumar / Poly Haven | CC0 1.0 | Wall diffuse, GL normal, roughness |
| [Tiled Floor 001](https://polyhaven.com/a/tiled_floor_001) | Dimitrios Savva, Rob Tuytel / Poly Haven | CC0 1.0 | Floor diffuse, GL normal, roughness |
| [Oak Veneer 01](https://polyhaven.com/a/oak_veneer_01) | Jenelle van Heerden / Poly Haven | CC0 1.0 | Wooden door diffuse, GL normal, roughness |
| [Three.js r180](https://github.com/mrdoob/three.js/tree/r180) | Three.js contributors | MIT | Renderer; bundled license supplied with offline package |

[Poly Haven asset license](https://polyhaven.com/license) · [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) · [API terms](https://polyhaven.com/our-api)

The standard branch deployment requests the fixed-resolution 1K texture files from the provider's download CDN. No live API calls by players. The offline build tool uses the API with a FireEscape-specific User-Agent to resolve exact files and check upstream MD5 where provided, then bundles the nine maps locally. The game acknowledges Poly Haven. Smoke sprites and geometry are original procedural content, not third-party models. No claim of endorsement.

Runtime fallback: if a texture cannot load, the renderer retains the base material; if Three.js cannot initialize, the original WebGL renderer remains available. The selection menu reports how many maps loaded for the six-stage course.

B06 (v0.0.8) uses an original local WebGL shader, generated noise, occlusion masks and batched geometry in both modes. Its lighting and materials do not download any additional models, photographs, fonts or textures. Its audio and exit pictograms are unchanged from v0.0.7.
