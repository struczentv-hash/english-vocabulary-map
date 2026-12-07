import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import type { Core, ElementDefinition, NodeSingular, StylesheetJson } from 'cytoscape'
import {
  categoryMeta,
  degreeOf,
  entries,
  entryById,
  layout,
  relationships,
  typeMeta,
  type Category,
  type Entry,
  type Relationship,
} from '@/lib/vocab'

export type MapMode = 'network' | 'focus'

export interface GraphHandle {
  zoomIn: () => void
  zoomOut: () => void
  fit: () => void
  centerSelected: () => void
}

export interface EdgeHover {
  rel: Relationship
  x: number
  y: number
}

interface Props {
  selectedId: string | null
  mode: MapMode
  depth: 1 | 2
  categories: Set<Category>
  minConfidence: number
  nodeFilter: (e: Entry) => boolean
  hideIsolated: boolean
  onSelect: (id: string | null) => void
  onHoverEdge: (hover: EdgeHover | null) => void
  onReady?: () => void
}

const INK = '#23201c'
const PAPER = '#f6f1e7'

function buildElements(): ElementDefinition[] {
  const nodes: ElementDefinition[] = entries.map((e) => {
    const d = degreeOf(e.id)
    return {
      group: 'nodes',
      data: {
        id: e.id,
        label: e.term,
        shape: typeMeta[e.type].shape,
        size: 12 + Math.sqrt(d) * 6,
        fs: Math.min(15, 10.5 + Math.sqrt(d) * 1.1),
        deg: d,
      },
      position: layout[e.id] ? { ...layout[e.id] } : undefined,
    }
  })
  const edges: ElementDefinition[] = relationships.map((r) => ({
    group: 'edges',
    data: {
      id: r.id,
      source: r.source,
      target: r.target,
      category: r.category,
      confidence: r.confidence,
      color: categoryMeta[r.category].color,
      w: 0.8 + r.confidence * 2.6 + (r.category === 'morphological' ? 0.8 : 0),
      hw: 2 + r.confidence * 3 + (r.category === 'morphological' ? 1 : 0),
      op: 0.18 + r.confidence * 0.42,
    },
  }))
  return [...nodes, ...edges]
}

const stylesheet = [
  {
    selector: 'node',
    style: {
      'background-color': INK,
      shape: 'data(shape)' as never,
      width: 'data(size)',
      height: 'data(size)',
      'border-width': 2,
      'border-color': PAPER,
      label: 'data(label)',
      'font-family': 'Be Vietnam Pro, ui-sans-serif, system-ui, sans-serif',
      'font-size': 'data(fs)',
      'font-weight': 500,
      color: INK,
      'text-valign': 'bottom',
      'text-halign': 'center',
      'text-margin-y': 4,
      'text-wrap': 'wrap',
      'text-max-width': '150px',
      'text-background-color': PAPER,
      'text-background-opacity': 0.82,
      'text-background-padding': '2px',
      'text-background-shape': 'roundrectangle',
      'min-zoomed-font-size': 8,
      'transition-property': 'opacity, background-color, border-color, border-width',
      'transition-duration': 220,
    },
  },
  { selector: 'node[deg = 0]', style: { 'background-color': '#a39a8c' } },
  {
    selector: 'node.hover',
    style: { 'underlay-color': '#e8a317', 'underlay-opacity': 0.25, 'underlay-padding': 6, 'min-zoomed-font-size': 0, 'z-index': 20 },
  },
  {
    selector: 'node.neighbor',
    style: { 'font-weight': 600, 'min-zoomed-font-size': 0, 'z-index': 15, 'text-background-opacity': 0.95 },
  },
  {
    selector: 'node.focus',
    style: {
      'background-color': INK,
      'border-color': '#e8a317',
      'border-width': 4,
      'underlay-color': '#e8a317',
      'underlay-opacity': 0.3,
      'underlay-padding': 10,
      'font-size': 17,
      'font-weight': 700,
      'min-zoomed-font-size': 0,
      'text-margin-y': 7,
      'z-index': 30,
    },
  },
  { selector: 'node.faded', style: { opacity: 0.13, 'text-opacity': 0 } },
  {
    selector: 'edge',
    style: {
      width: 'data(w)',
      'line-color': 'data(color)',
      opacity: 'data(op)' as never,
      'curve-style': 'bezier',
      'control-point-step-size': 16,
      'line-cap': 'round',
      'transition-property': 'opacity, width',
      'transition-duration': 220,
    },
  },
  { selector: 'edge[category = "topical"]', style: { 'line-style': 'dashed', 'line-dash-pattern': [6, 5] } },
  { selector: 'edge.hl', style: { opacity: 0.95, width: 'data(hw)', 'z-index': 12 } },
  { selector: 'edge.hover', style: { opacity: 1, width: 'data(hw)', 'z-index': 25, 'underlay-color': '#e8a317', 'underlay-opacity': 0.2, 'underlay-padding': 4 } },
  { selector: 'edge.faded', style: { opacity: 0.04 } },
  { selector: '.is-hidden', style: { display: 'none' } },
] as unknown as StylesheetJson

/** Radial "mind map" positions around the selected entry, grouped by category. */
function radialPositions(cy: Core, centerId: string, depth: 1 | 2) {
  const center = cy.getElementById(centerId) as unknown as NodeSingular
  const visibleEdges = (n: NodeSingular) => n.connectedEdges().filter((e) => !e.hasClass('is-hidden'))
  const pos: Record<string, { x: number; y: number }> = { [centerId]: { x: 0, y: 0 } }

  // best (highest-priority, most confident) link to each neighbour
  const ring1 = new Map<string, { cat: Category; conf: number }>()
  visibleEdges(center).forEach((e) => {
    const other = e.source().id() === centerId ? e.target().id() : e.source().id()
    const cat = e.data('category') as Category
    const conf = e.data('confidence') as number
    const prev = ring1.get(other)
    if (!prev || categoryMeta[cat].priority < categoryMeta[prev.cat].priority) ring1.set(other, { cat, conf })
  })
  const r1 = [...ring1.entries()].sort(
    (a, b) => categoryMeta[a[1].cat].priority - categoryMeta[b[1].cat].priority || b[1].conf - a[1].conf,
  )
  const R1 = Math.max(190, (r1.length * 105) / (2 * Math.PI))
  const angle1 = new Map<string, number>()
  r1.forEach(([id, { conf }], i) => {
    const a = -Math.PI / 2 + (i / Math.max(1, r1.length)) * Math.PI * 2
    const r = R1 * (1.22 - 0.32 * conf) // stronger links sit closer
    angle1.set(id, a)
    pos[id] = { x: Math.cos(a) * r, y: Math.sin(a) * r }
  })

  if (depth === 2) {
    const ring2 = new Map<string, number[]>()
    for (const [id] of r1) {
      visibleEdges(cy.getElementById(id) as unknown as NodeSingular).forEach((e) => {
        const other = e.source().id() === id ? e.target().id() : e.source().id()
        if (other === centerId || ring1.has(other)) return
        const list = ring2.get(other) ?? []
        list.push(angle1.get(id)!)
        ring2.set(other, list)
      })
    }
    const r2 = [...ring2.entries()]
      .map(([id, angles]) => {
        const x = angles.reduce((s, a) => s + Math.cos(a), 0)
        const y = angles.reduce((s, a) => s + Math.sin(a), 0)
        return { id, a: Math.atan2(y, x) }
      })
      .sort((a, b) => a.a - b.a)
    const R2 = Math.max(R1 * 1.25 + 170, (r2.length * 85) / (2 * Math.PI))
    // spread evenly but keep each node near its parent's angle
    const minGap = (Math.PI * 2) / Math.max(r2.length, 1)
    let last = -Infinity
    r2.forEach((n, i) => {
      let a = n.a
      if (i > 0 && a - last < minGap * 0.85) a = last + minGap * 0.85
      last = a
      pos[n.id] = { x: Math.cos(a) * R2, y: Math.sin(a) * R2 }
    })
  }
  return pos
}

export const VocabGraph = forwardRef<GraphHandle, Props>(function VocabGraph(props, ref) {
  const containerRef = useRef<HTMLDivElement>(null)
  const cyRef = useRef<Core | null>(null)
  const [ready, setReady] = useState(false)
  const propsRef = useRef(props)
  useEffect(() => {
    propsRef.current = props
  })

  // ---- init (client only) ----
  useEffect(() => {
    let destroyed = false
    ;(async () => {
      const cytoscape = (await import('cytoscape')).default
      const fcose = (await import('cytoscape-fcose')).default
      const reg = cytoscape as unknown as { __fcose?: boolean }
      if (!reg.__fcose) {
        cytoscape.use(fcose)
        reg.__fcose = true
      }
      if (destroyed || !containerRef.current) return
      const elements = buildElements()
      const cy = cytoscape({
        container: containerRef.current,
        elements,
        style: stylesheet,
        layout: { name: 'preset', fit: true, padding: 40 },
        minZoom: 0.12,
        maxZoom: 3,
        boxSelectionEnabled: false,
        selectionType: 'single',
        autoungrabify: false,
        pixelRatio: 'auto',
      })
      cyRef.current = cy

      // Entries without a precomputed position (e.g. newly imported) get a live layout.
      const missing = cy.nodes().filter((n) => !layout[n.id()])
      if (missing.length) {
        cy.layout({ name: 'fcose', randomize: missing.length === cy.nodes().length, animate: false, packComponents: true } as never).run()
      }
      cy.nodes().forEach((n) => {
        n.scratch('_home', { ...n.position() })
      })

      cy.on('tap', 'node', (evt) => propsRef.current.onSelect(evt.target.id()))
      cy.on('tap', (evt) => {
        if (evt.target === cy) propsRef.current.onSelect(null)
      })
      cy.on('mouseover', 'node', (evt) => {
        evt.target.addClass('hover')
        if (containerRef.current) containerRef.current.style.cursor = 'pointer'
      })
      cy.on('mouseout', 'node', (evt) => {
        evt.target.removeClass('hover')
        if (containerRef.current) containerRef.current.style.cursor = ''
      })
      cy.on('mouseover', 'edge', (evt) => {
        evt.target.addClass('hover')
        const rel = relationships.find((r) => r.id === evt.target.id())
        const p = evt.renderedPosition
        if (rel) propsRef.current.onHoverEdge({ rel, x: p.x, y: p.y })
      })
      cy.on('mouseout', 'edge', (evt) => {
        evt.target.removeClass('hover')
        propsRef.current.onHoverEdge(null)
      })
      // dragging a node in network mode moves its "home" too
      cy.on('dragfree', 'node', (evt) => {
        if (propsRef.current.mode === 'network') evt.target.scratch('_home', { ...evt.target.position() })
      })
      setReady(true)
      propsRef.current.onReady?.()
    })()
    return () => {
      destroyed = true
      cyRef.current?.destroy()
      cyRef.current = null
    }
  }, [])

  const { selectedId, mode, depth, categories, minConfidence, nodeFilter, hideIsolated } = props

  // ---- visibility, highlighting and layout ----
  useEffect(() => {
    const cy = cyRef.current
    if (!cy || !ready) return
    const selectedOk = selectedId && entryById.has(selectedId) ? selectedId : null

    cy.batch(() => {
      cy.elements().removeClass('is-hidden faded neighbor focus hl')
      // 1. node filters
      const passes = new Set(entries.filter(nodeFilter).map((e) => e.id))
      if (selectedOk) passes.add(selectedOk)
      // 2. edge filters
      cy.edges().forEach((e) => {
        const ok =
          categories.has(e.data('category')) &&
          e.data('confidence') >= minConfidence &&
          passes.has(e.source().id()) &&
          passes.has(e.target().id())
        if (!ok) e.addClass('is-hidden')
      })
      cy.nodes().forEach((n) => {
        const hasEdge = n.connectedEdges().some((e) => !e.hasClass('is-hidden'))
        if (!passes.has(n.id()) || (hideIsolated && !hasEdge && n.id() !== selectedOk)) n.addClass('is-hidden')
      })
      // 3. focus mode: only the ego network
      if (mode === 'focus' && selectedOk) {
        const keep = new Set<string>([selectedOk])
        let frontier = [selectedOk]
        for (let d = 0; d < depth; d++) {
          const next: string[] = []
          for (const id of frontier) {
            cy.getElementById(id)
              .connectedEdges()
              .filter((e) => !e.hasClass('is-hidden'))
              .forEach((e) => {
                for (const n of [e.source().id(), e.target().id()]) {
                  if (!keep.has(n)) {
                    keep.add(n)
                    next.push(n)
                  }
                }
              })
          }
          frontier = next
        }
        cy.nodes().forEach((n) => {
          if (!keep.has(n.id())) n.addClass('is-hidden')
        })
        cy.edges().forEach((e) => {
          if (e.source().hasClass('is-hidden') || e.target().hasClass('is-hidden')) e.addClass('is-hidden')
        })
      }
      // 4. highlight
      if (selectedOk) {
        const node = cy.getElementById(selectedOk)
        node.addClass('focus')
        const links = node.connectedEdges().filter((e) => !e.hasClass('is-hidden'))
        links.addClass('hl')
        links.connectedNodes().not(node).addClass('neighbor')
        cy.elements()
          .not(node)
          .not(links)
          .not(links.connectedNodes())
          .filter((el) => !el.hasClass('is-hidden'))
          .addClass('faded')
      }
    })

    const visible = cy.elements().filter((el) => !el.hasClass('is-hidden'))
    if (mode === 'focus' && selectedOk) {
      const pos = radialPositions(cy, selectedOk, depth)
      visible
        .layout({
          name: 'preset',
          positions: (n: NodeSingular) => pos[n.id()] ?? n.position(),
          animate: true,
          animationDuration: 550,
          animationEasing: 'ease-in-out-cubic',
          fit: true,
          padding: 70,
        } as never)
        .run()
    } else {
      // restore the stable map, then frame the selection
      const moved = cy.nodes().filter((n) => {
        const h = n.scratch('_home')
        const p = n.position()
        return h && (Math.abs(h.x - p.x) > 0.5 || Math.abs(h.y - p.y) > 0.5)
      })
      const frame = () => {
        if (selectedOk) {
          const node = cy.getElementById(selectedOk)
          const hood = node.closedNeighborhood().filter((el) => !el.hasClass('is-hidden'))
          cy.animate(
            { fit: { eles: hood, padding: 90 } },
            {
              duration: 500,
              easing: 'ease-in-out-cubic',
              complete: () => {
                if (cy.zoom() > 1.6) cy.animate({ zoom: { level: 1.6, position: node.position() } }, { duration: 200 })
              },
            },
          )
        }
      }
      if (moved.length) {
        cy.layout({
          name: 'preset',
          positions: (n: NodeSingular) => n.scratch('_home') ?? n.position(),
          animate: true,
          animationDuration: 500,
          fit: !selectedOk,
          padding: 40,
          stop: frame,
        } as never).run()
      } else frame()
    }
  }, [ready, selectedId, mode, depth, categories, minConfidence, nodeFilter, hideIsolated])

  useImperativeHandle(ref, () => ({
    zoomIn: () => {
      const cy = cyRef.current
      if (!cy) return
      cy.animate({ zoom: { level: cy.zoom() * 1.3, renderedPosition: { x: cy.width() / 2, y: cy.height() / 2 } } }, { duration: 200 })
    },
    zoomOut: () => {
      const cy = cyRef.current
      if (!cy) return
      cy.animate({ zoom: { level: cy.zoom() / 1.3, renderedPosition: { x: cy.width() / 2, y: cy.height() / 2 } } }, { duration: 200 })
    },
    fit: () => {
      const cy = cyRef.current
      if (!cy) return
      cy.animate({ fit: { eles: cy.elements().filter((el) => !el.hasClass('is-hidden')), padding: 40 } }, { duration: 400 })
    },
    centerSelected: () => {
      const cy = cyRef.current
      const id = propsRef.current.selectedId
      if (!cy || !id) return
      const node = cy.getElementById(id)
      cy.animate({ fit: { eles: node.closedNeighborhood().filter((el) => !el.hasClass('is-hidden')), padding: 90 } }, { duration: 450 })
    },
  }))

  return <div ref={containerRef} className="absolute inset-0" aria-label="Vocabulary network map" role="application" />
})
