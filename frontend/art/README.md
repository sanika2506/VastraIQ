# From a single thread to a masterpiece

SilaiAI plays an original silent film once in each new tab session. To watch again, open the site directly in a fresh tab. Skip intro and Escape go straight to the homepage. Visitors who prefer reduced motion, arrive through a fragment link or block session storage go straight to the page.

## Direction and rendering

The opening strand follows a moving 3D curve. Each strip expands along the screen normal after projection. The fragment shader adds braided highlights and defocus. The burgundy cloth passes across the lens and hides the change from macro photography to the full gallery. A dolly moves between eight garment styles and ends on the presser foot. The final cloth shader uses the actual Playfair Display wordmark and the site's scissors geometry as its embroidery mask. The alpha edge reveals the live DOM underneath.

The master GSAP timeline in src/app/intro/Intro.tsx drives the renderer and homepage entrance. Full duration is 16.65 seconds. Narrow screens, touch tablets and data-saver connections get a 4.23-second canvas version with thread, cloth and logo only. Scene geometry loads in parallel. GLB failures, lost WebGL contexts and timeouts release the page. The first-paint gate also expires independently of React.

## Assets

Run these commands from frontend after npm ci.

```sh
node art/salon.mjs
node art/workroom.mjs
node art/proof.mjs 1 2.7 4.2 6 9.8 12.9 15
```

The first two scripts rebuild public/atelier/*.glb. The last uses Playwright with Edge on Windows or Chromium elsewhere to save JPEG proofs in test-results/proofs. It needs no running server. The three models use indexed meshes, quantized positions and normals, and a custom four-byte _SURFACE attribute for base colour and material ID. The app shares the geometry across bays. Baking the materials into image textures is unnecessary.

## Checks

Run npm run lint and npm run build, then npm test. Set FILM_TEST=1 to include the full desktop WebGL run. TEST_PORT can be set to a free port for an isolated production server. The optional desktop test requires WebGL 2. The scene adapts drawing resolution and lens sampling when frame times rise. Measure actual frame rate on target devices before release.
