// Web-optimises the character GLB.
//   npm i --no-save @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp
//   node scripts/optimize-character.mjs <in.glb> <out.glb> [triangleBudget=90000]
//
// Pipeline: drop unused UV sets / emissive map -> merge to one draw call -> weld -> meshopt simplify to the budget
// (borders locked so UV seams survive) -> re-index -> bake hair/skirt/ribbon sway weights (_SWAY) -> quantisation ->
// WebP textures -> EXT_meshopt_compression.
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions'
import { dedup, join, weld, simplify, prune, quantize, textureCompress, reorder, flatten } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptSimplifier, MeshoptDecoder } from 'meshoptimizer'
import sharp from 'sharp'
import { statSync } from 'node:fs'
import { bakeSway } from './lib/sway-bake.mjs'

const [input, output, budgetArg] = process.argv.slice(2)
if (!input || !output) { console.error('usage: node scripts/optimize-character.mjs <in.glb> <out.glb> [triangleBudget]'); process.exit(1) }
const budget = Number(budgetArg ?? 90000)

await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready, MeshoptDecoder.ready])
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder,
})
const doc = await io.read(input)
const root = doc.getRoot()

const tris = () => root.listMeshes().reduce((n, m) => n + m.listPrimitives().reduce((k, p) => k + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3, 0), 0)
const before = tris()

// 1. Unused data: extra UV sets, emissive texture (the material is KHR_materials_unlit, so it is never shown).
for (const mesh of root.listMeshes()) for (const prim of mesh.listPrimitives()) {
  for (const sem of prim.listSemantics()) if (/^TEXCOORD_[1-9]$/.test(sem)) { prim.setAttribute(sem, null) }
}
for (const mat of root.listMaterials()) { mat.setEmissiveTexture(null); mat.setEmissiveFactor([0, 0, 0]) }

await doc.transform(
  dedup(),
  flatten(),
  join({ keepMeshes: false, keepNamed: false }), // 8 primitives sharing one material -> 1 draw call
  weld({ tolerance: 1e-6 }),
)

// 2. Simplify toward the triangle budget.
const afterJoin = tris()
const ratio = Math.min(1, budget / afterJoin)
await doc.transform(
  simplify({ simplifier: MeshoptSimplifier, ratio, error: 0.004, lockBorder: true }),
  reorder({ encoder: MeshoptEncoder }),
  prune(),
)

// 3. Bake secondary-motion weights (hair / skirt / ribbon) from geometry + texture colour. See lib/sway-bake.mjs.
const baseTex = root.listMaterials()[0].getBaseColorTexture()
const sway = await bakeSway(doc, baseTex.getImage())
console.log('sway weights (verts >0.2):', sway)

await doc.transform(
  quantize({ quantizePosition: 14, quantizeTexcoord: 14, quantizeNormal: 10 }),
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 88 }),
)

doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE })
await io.write(output, doc)

const after = tris()
console.log(`triangles ${before.toLocaleString()} -> ${Math.round(after).toLocaleString()} (ratio asked ${ratio.toFixed(3)})`)
console.log(`size ${(statSync(input).size / 1e6).toFixed(1)} MB -> ${(statSync(output).size / 1e6).toFixed(2)} MB`)
