import { Color, Vector2, type Material, type MeshBasicMaterial } from 'three'
import { assets } from '../config/assets'

interface Shader { uniforms: Record<string, unknown>; vertexShader: string; fragmentShader: string }

/**
 * Shader layer for the (unlit, texture-baked, un-rigged) character. One patched material gives us:
 *
 *  1. Theme: uTint multiplies the texture (cool cast at night) and uBlue recolours *flower-coloured* pixels inside the
 *     bouquet box to blue (hue + saturation gated, so skin, hair, hat, daisies, leaves and ribbon stay untouched).
 *  2. Secondary motion: the GLB has no skeleton / skin / animation, so hair, skirt and ribbon move through a vertex
 *     displacement driven by per-vertex weights baked offline into the `_SWAY` attribute (scripts/lib/sway-bake.mjs):
 *       x hair   (0 at the roots, 1 at the tips)  y skirt (0 at the waist, 1 at the hem)  z ribbon  w random phase.
 *     Displacements are small (a few cm in scene units) and applied in world space after the model matrix, so the silhouette
 *     and original proportions are preserved. The *drivers* (wind, pointer, spiral) are damped springs evaluated on the CPU.
 *
 * All uniforms are shared objects: theme and wind changes are plain number writes per frame, never recompiles.
 */
export interface CharUniforms {
  uTint: { value: Color }
  uBlue: { value: number }
  uTime: { value: number }
  uHair: { value: Vector2 }
  uCloth: { value: Vector2 }
  uAmp: { value: number }
  uDetail: { value: number }
  uDebug: { value: number }
}

export const createCharUniforms = (): CharUniforms => ({
  uTint: { value: new Color(1, 1, 1) }, uBlue: { value: 0 },
  uTime: { value: 0 }, uHair: { value: new Vector2() }, uCloth: { value: new Vector2() },
  uAmp: { value: 1 }, uDetail: { value: 1 }, uDebug: { value: 0 },
})

export function patchCharacterMaterial(material: Material, uniforms: CharUniforms) {
  const mat = material as MeshBasicMaterial
  if (!(mat as { isMeshBasicMaterial?: boolean }).isMeshBasicMaterial && !(mat as { isMeshStandardMaterial?: boolean }).isMeshStandardMaterial) return
  const r = assets.character.bouquetRegion
  const f = (n: number) => n.toFixed(3)

  mat.onBeforeCompile = (shader: Shader) => {
    for (const k of Object.keys(uniforms) as (keyof CharUniforms)[]) shader.uniforms[k] = uniforms[k]

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec4 _sway;
        uniform float uTime; uniform vec2 uHair; uniform vec2 uCloth; uniform float uAmp; uniform float uDetail;
        varying vec3 vCharPos; varying vec3 vSway;`)
      .replace('#include <project_vertex>', `
        vec4 wp0 = modelMatrix * vec4(transformed, 1.0);
        vec3 wp = wp0.xyz;
        float wH = _sway.x, wC = _sway.y, wR = _sway.z, ph = _sway.w;
        vSway = _sway.xyz;
        vCharPos = wp0.xyz;
        if (uAmp > 0.0 && (wH + wC + wR) > 0.001) {
          float t = uTime;
          // hair: roots stay pinned (weight ~0), tips follow the sprung wind; each strand flutters out of phase
          float hw = wH * wH * (3.0 - 2.0 * wH);
          vec3 d = vec3(uHair.x, 0.0, uHair.y) * 0.085 * hw;
          d.x += sin(t * 1.9 + ph * 6.2831 + wp.y * 2.5) * 0.010 * hw;
          d.z += sin(t * 1.5 + ph * 5.1 + wp.y * 2.0) * 0.006 * hw;
          d.x += sin(t * 3.7 + ph * 12.0) * 0.004 * hw * uDetail;
          d.y -= (abs(uHair.x) + abs(uHair.y)) * 0.02 * hw; // tips dip as they swing so the strand keeps its length
          // skirt: damped lateral sway plus a travelling fold wave that grows toward the hem
          float cw = wC * wC * (3.0 - 2.0 * wC) * 0.6 + wC * 0.4;
          vec2 rad = normalize(wp.xz + vec2(1e-4));
          float ang = atan(wp.z, wp.x);
          float wave = sin(t * 1.5 + ang * 2.0 + wp.y * 4.0 + ph * 1.5) * 0.012 * cw;
          wave += sin(t * 2.6 + ang * 5.0 - wp.y * 7.0) * 0.006 * cw * uDetail;
          d += vec3(uCloth.x, 0.0, uCloth.y) * 0.06 * cw;
          d += vec3(rad.x, -0.35, rad.y) * wave;
          // ribbon: loose fabric, moves more freely
          d += (vec3(uCloth.x, 0.0, uCloth.y) * 0.16 + vec3(sin(t * 2.4 + ph * 6.2831 + wp.y * 6.0) * 0.03, 0.0, cos(t * 2.0 + ph * 4.0) * 0.02)) * wR;
          wp += d * uAmp;
        }
        vec4 mvPosition = viewMatrix * vec4(wp, 1.0);
        gl_Position = projectionMatrix * mvPosition;`)

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
         varying vec3 vCharPos; varying vec3 vSway;
         uniform vec3 uTint; uniform float uBlue; uniform float uDebug;`)
      .replace('#include <map_fragment>', `#include <map_fragment>
         {
           vec3 s = pow(max(diffuseColor.rgb, vec3(0.0)), vec3(1.0 / 2.2));      // approx sRGB for hue/sat tests
           float mx = max(s.r, max(s.g, s.b));
           float mn = min(s.r, min(s.g, s.b));
           float sat = (mx - mn) / max(mx, 1e-3);
           // hue in sextants (0..6 = 0..360deg): flowers are orange/red/pink/purple/blue-violet; blonde hair (~40-50deg),
           // greens, the teal ribbon and skin (low saturation) fall outside this gate.
           float dlt = max(mx - mn, 1e-4);
           float h6 = (mx == s.r) ? mod((s.g - s.b) / dlt, 6.0) : (mx == s.g) ? 2.0 + (s.b - s.r) / dlt : 4.0 + (s.r - s.g) / dlt;
           float hueOk = max(1.0 - smoothstep(0.50, 0.62, h6), smoothstep(3.7, 4.2, h6));
           float flower = smoothstep(0.36, 0.50, sat) * hueOk * smoothstep(0.12, 0.25, mx);
           float inBox = (1.0 - smoothstep(${f(r.x)} - 0.12, ${f(r.x)}, abs(vCharPos.x)))
                       * smoothstep(${f(r.y[0])} - 0.1, ${f(r.y[0])}, vCharPos.y)
                       * (1.0 - smoothstep(${f(r.y[1])}, ${f(r.y[1])} + 0.1, vCharPos.y))
                       * smoothstep(${f(r.zMin)} - 0.05, ${f(r.zMin)} + 0.05, vCharPos.z);
           float lum = dot(s, vec3(0.299, 0.587, 0.114));
           vec3 blueS = mix(vec3(0.14, 0.32, 0.86), vec3(0.66, 0.83, 1.0), smoothstep(0.25, 0.9, lum));
           diffuseColor.rgb = mix(diffuseColor.rgb, pow(blueS, vec3(2.2)), flower * inBox * uBlue);
           diffuseColor.rgb *= mix(vec3(1.0), uTint, uBlue);
           if (uDebug > 0.5) diffuseColor.rgb = mix(diffuseColor.rgb * 0.35, vSway, 0.85 * step(0.02, max(vSway.x, max(vSway.y, vSway.z))));
         }`)
  }
  mat.customProgramCacheKey = () => 'charShader-v2'
  mat.needsUpdate = true
}
