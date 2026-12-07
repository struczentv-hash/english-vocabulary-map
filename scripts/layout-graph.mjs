#!/usr/bin/env node
/**
 * Computes a stable force-directed layout for the vocabulary network and writes
 * src/data/layout.json ({ [entryId]: { x, y } }). Run after import-vocab.mjs:
 *
 *   node scripts/layout-graph.mjs
 *
 * The layout is seeded, so the same data always produces the same map. Nodes that are
 * missing from layout.json (e.g. newly added entries) are laid out in the browser.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import cytoscape from 'cytoscape'
import fcose from 'cytoscape-fcose'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const entries = JSON.parse(fs.readFileSync(path.join(root, 'src/data/entries.json'), 'utf8'))
const relationships = JSON.parse(fs.readFileSync(path.join(root, 'src/data/relationships.json'), 'utf8'))

// Seeded PRNG so fcose's randomised start is reproducible.
let seed = 20261206
Math.random = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296
  return seed / 4294967296
}

cytoscape.use(fcose)

const degree = new Map()
for (const r of relationships) {
  degree.set(r.source, (degree.get(r.source) ?? 0) + 1)
  degree.set(r.target, (degree.get(r.target) ?? 0) + 1)
}
const LENGTH = { morphological: 60, semantic: 95, topical: 130 }

const cy = cytoscape({
  headless: true,
  styleEnabled: true,
  elements: [
    ...entries.map((e) => {
      const d = degree.get(e.id) ?? 0
      // approximate the label footprint so labels do not collide
      const w = Math.max(40, Math.min(e.term.length, 28) * 6.2)
      return { data: { id: e.id, w, h: 26 + Math.sqrt(d) * 4 } }
    }),
    ...relationships.map((r) => ({
      data: { id: r.id, source: r.source, target: r.target, category: r.category, confidence: r.confidence },
    })),
  ],
  style: [{ selector: 'node', style: { width: 'data(w)', height: 'data(h)' } }],
})

const layout = cy.layout({
  name: 'fcose',
  quality: 'proof',
  randomize: true,
  animate: false,
  nodeDimensionsIncludeLabels: false,
  uniformNodeDimensions: false,
  packComponents: true,
  nodeRepulsion: () => 9000,
  idealEdgeLength: (edge) => LENGTH[edge.data('category')] ?? 100,
  edgeElasticity: (edge) => 0.2 + edge.data('confidence') * 0.5,
  nestingFactor: 0.1,
  gravity: 0.35,
  gravityRange: 3.2,
  numIter: 4000,
  nodeSeparation: 110,
  tile: true,
  tilingPaddingVertical: 24,
  tilingPaddingHorizontal: 24,
})
layout.run()

const out = {}
cy.nodes().forEach((n) => {
  const p = n.position()
  out[n.id()] = { x: Math.round(p.x), y: Math.round(p.y) }
})
fs.writeFileSync(path.join(root, 'src/data/layout.json'), JSON.stringify(out) + '\n')
console.log(`Laid out ${Object.keys(out).length} nodes.`)
process.exit(0)
