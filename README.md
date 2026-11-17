# Poovizhi — interactive 3D portfolio

Single-page React + TypeScript + Vite + React Three Fiber portfolio. Projects (left), a transparent 3D scene with the
character, petals and a rippling floor (centre), About (right). Light "sky" and dark "night" themes.

```bash
npm install
npm run dev            # http://localhost:5173
npm run build          # tsc -b && vite build  (preview the real thing with: npm run preview)
npm run test:petals    # deterministic checks: petal physics, hover spiral, tornado, theme timeline
```

## Assets you supply

| File | Required | Notes |
| --- | --- | --- |
| `public/models/character.glb` | yes (included) | optimised build of `source-models/character.original.glb`, see below |
| `public/audio/ambient-theme.mp3` | **no — not included** | soft Japanese-inspired instrumental (piano, strings, ambience). Use music you have the rights to. Without it the music control simply doesn't appear. |

## Three layers of interaction

**1. Ambient life** — breathing, hair + skirt + ribbon secondary motion, floating petals, a swaying grass field at her feet.
**2. User interaction** — pointer breeze (speed- and proximity-scaled), hover/focus **floral spiral** on any control, click-the-ground **grass shock waves**.
**3. Cinematic** — the theme toggle plays a ~3.5 s **petal-tornado transition** (UI slides away → petals gather and spiral →
sky/ground/light change behind the tornado → petals disperse → UI slides back). Re-clicks during a transition are ignored.

### Animation state architecture (`src/anim/`)
One mutable object (`anim`) holds *envelopes* that the scene reads inside `useFrame` (no React state in the loop), so effects
blend instead of fighting. States (also exposed as `document.documentElement.dataset.anim` for QA):
`idle · pointer-breeze · hover-spiral · ground-ripple · theme-gather · theme-tornado · theme-transform · theme-reveal`.

- `timeline.ts` — pure maths of the transition (phases + envelopes), unit-tested.
- `controller.ts` — hover/focus tracking, click queue, the theme timeline, `data-tp` phases that drive the CSS slide, `inert`
  during the transition and focus restore afterwards. It runs its own rAF loop only while animating and has timer/visibility
  watchdogs, so it **works without WebGL** and can never leave the UI locked.
- Reduced motion → no tornado/slide: a short crossfade only; petals/grass/idle motion are frozen.

### Character: hair & cloth (`src/scene/charTheme.ts`, `scripts/lib/sway-bake.mjs`)
The GLB was inspected first: **one static mesh, no skeleton, no skin, no animation clips** — so there was nothing to reuse and a
bone/cloth sim wasn't possible. Instead the optimiser bakes a `_SWAY` vertex attribute (hair / skirt / ribbon weights from
geometry + texture colour: roots pinned, tips and hem free, legs/hands/face excluded, bouquet excluded) and a vertex shader
displaces by a few centimetres in world space (silhouette and hairstyle preserved). The drivers are damped springs on the CPU:
breeze + cursor breeze + body inertia + the spiral/tornado wind (hair softer/underdamped, cloth heavier). Low profile uses one
wave term instead of two; reduced motion turns it off. `?weights` (dev) paints the weights: R hair, G skirt, B ribbon.

### Petals (`src/scene/petalSim.ts`, `Petals.tsx`)
One `InstancedMesh` (≤170 instances), pure typed-array physics. Influences are blended per petal: ambient flow, cursor field,
orbit capture (`cap`, eased per petal so nearer petals join first), tornado funnel + extras that fly in from the boundary, and
a dispersal gust. Hover spiral: different radii, speeds, depths and directions (80 % share one), spring-damper steering so
trajectories curve and lag. Tornado: radius opens with height, petals swell and streak along their length (high only).

### Grass field (`src/scene/Ground.tsx`, `Meadow.tsx`, `field.ts`)
The ground is a **round grass field that starts at the character's feet** (`DISC` in `field.ts`: centre + radius) and fades out
radially, in the petal palette: pastel mint blades with pink flowers in the light theme, glowing sea-blue blades with blue flowers
at night (`grassBase/grassTip/meadow` in `palette.ts`; flowers reuse the petal colour). `Ground.tsx` draws the soft disc under the
blades (mown stripes, petal-coloured flecks, round alpha fade) and turns ground clicks into world positions.
`Meadow.tsx`: two instanced meshes (3200 blades + 170 flowers on high, 1100 + 55 on low) = two draw calls. Blades are short at the
feet, tallest mid-field and shrink/thin toward the rim. All motion is in the vertex shader: a travelling breeze, blades leaning away
from the cursor, a **shock wave rolling out from each ground click** (raycast onto the y = 0 plane, ring buffer of 16 uniforms, no
objects created per click), and a gale during the petal tornado. Clicks on links/buttons/inputs are ignored. "Still" freezes it.
Tune the size with `DISC.r`; the front half of the disc must fit above the bottom of the viewport (`r ≈ 2.2` at the current framing).

### Music (`src/audio/`)
Optional, WebGL-independent. A HEAD request checks the file without downloading it; the `<audio>` element is created on the first
click (never autoplay) and fades in/out. Play/pause, mute, volume (hover/focus to reveal; hidden on phones) and a small
equaliser indicator. Volume and mute persist; "playing" does not. Pauses when the tab is hidden.

## Character model
`public/models/character.glb`: 43.7 MB → **0.83 MB**, 889k → **90k triangles**, 8 draw calls → **1**, meshopt + WebP, plus the
`_SWAY` weights. Regenerate / change the triangle budget:

```bash
npm i --no-save @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp
node scripts/optimize-character.mjs source-models/character.original.glb public/models/character.glb 90000
```
Placement lives in [`src/config/assets.ts`](src/config/assets.ts). The bouquet is baked into the model, so it is recoloured to
blue in the dark theme by a small shader (hue/saturation-gated, boxed to the bouquet) instead of adding a second bouquet.

## Content & links
Edit [`src/config/site.ts`](src/config/site.ts) or set `.env.local` (see `.env.example`): `VITE_CONTACT_EMAIL`,
`VITE_GITHUB_URL`, `VITE_LINKEDIN_URL`, `VITE_PROFILE_URL`. Unset values fall back to **placeholders** — replace them.

## Performance design
- Start-up: the model downloads from the entry script, overlapping the lazy 3D chunk (≈276 kB gzip) and canvas start-up; the
  canvas fades in once the model is parsed. Meshopt + WebP only (no Draco/Basis). `dist/` ≈ 2.7 MB with fonts.
- Per frame: ~5 draw calls (ring ×2, ground disc, grass, flowers, character, petals) Typed-array
  physics, reused vectors, no allocation in loops, no React state in animation, theme blending via uniforms.
- No `backdrop-filter` anywhere; `contain` on the stage; static blurred corner flowers.
- **Quality profiles** (`src/lib/quality.ts`): *high* (70 petals + 100 tornado extras, DPR ≤ 1.5, 3200 grass blades,
  full hair/cloth, soft env light) and *low* (28 + 40, DPR 1, no env light, 1100 blades, simplified cloth, 30 fps cap).
  Conservative start (touch, small screens, ≤ 4 cores, ≤ 4 GB, data-saver, reduced-motion → low) plus a frame-time monitor that
  drops high → low below ~40 fps. The tornado runs at the low profile's 0.85× timeline.
- Rendering pauses off-screen / in hidden tabs. WebGL missing or a 3D error → static fallback with the **same working theme
  transition (UI slide + veil), music, and layout**.

Dev/QA switches: `?quality=high|low` (any build); dev only: `?motion=full` (ignore OS reduced-motion), `?webgl=off`, `?weights`,
and `window.dispatchEvent(new CustomEvent('portfolio:tick'))` to advance the transition when a host suspends rAF.
