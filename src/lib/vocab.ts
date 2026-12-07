/**
 * Vocabulary data module — the single place the UI reads vocabulary from.
 *
 * Data is produced by `scripts/import-vocab.mjs` (deck → entries/relationships) and
 * `scripts/layout-graph.mjs` (stable map positions). A later milestone swaps these JSON
 * imports for Netlify Database queries; keep the exported shapes stable.
 */
import entriesJson from '@/data/entries.json'
import relationshipsJson from '@/data/relationships.json'
import layoutJson from '@/data/layout.json'

export type Category = 'morphological' | 'semantic' | 'topical'
export type VocabType = 'word' | 'phrase' | 'phrasal-verb' | 'idiom' | 'structure'

export interface Entry {
  id: string
  sourceId: string
  term: string
  deck: { front: string; back: string[]; tags: string[]; file: string }
  pronunciation?: string
  context?: string
  meaningVi: string[]
  definitionEn: string[]
  examples: { en: string; vi?: string }[]
  notes: { label: string; text: string }[]
  /** Part of speech as recorded in the deck (tags / front hints). */
  pos: string[]
  type: VocabType
  /** Terminology domains from deck tags, e.g. "medical". */
  domains: string[]
  /** AI-generated layer. Never mixed into deck fields. */
  ai: {
    pos?: string[]
    posNote?: string
    type?: boolean
    topics: string[]
    spelling?: string
    note?: string
  }
}

export interface Relationship {
  id: string
  source: string
  target: string
  category: Category
  subtype?: string
  confidence: number
  explanation: string
  origin: 'ai' | 'manual'
}

export const entries = entriesJson as unknown as Entry[]
export const relationships = relationshipsJson as unknown as Relationship[]
export const layout = layoutJson as unknown as Record<string, { x: number; y: number }>

export const entryById = new Map(entries.map((e) => [e.id, e]))

/** Adjacency: entry id → relationships touching it. */
export const relationsByEntry = new Map<string, Relationship[]>()
for (const r of relationships) {
  for (const id of [r.source, r.target]) {
    const list = relationsByEntry.get(id) ?? []
    list.push(r)
    relationsByEntry.set(id, list)
  }
}

export const CATEGORIES: {
  key: Category
  label: string
  short: string
  priority: number
  color: string
  description: string
}[] = [
  {
    key: 'morphological',
    label: 'Morphological',
    short: 'Form',
    priority: 1,
    color: '#c2410c',
    description: 'Shared roots, derivation, prefixes & suffixes, variants of one expression',
  },
  {
    key: 'semantic',
    label: 'Semantic',
    short: 'Meaning',
    priority: 2,
    color: '#2b4fa3',
    description: 'Synonyms, near-synonyms, antonyms and closely related concepts',
  },
  {
    key: 'topical',
    label: 'Topical',
    short: 'Topic',
    priority: 3,
    color: '#4d7c2a',
    description: 'Shared subject matter and real-world associations — not synonyms',
  },
]
export const categoryMeta = Object.fromEntries(CATEGORIES.map((c) => [c.key, c])) as Record<
  Category,
  (typeof CATEGORIES)[number]
>

export const TYPES: { key: VocabType; label: string; shape: string }[] = [
  { key: 'word', label: 'Word', shape: 'ellipse' },
  { key: 'phrase', label: 'Phrase / collocation', shape: 'round-rectangle' },
  { key: 'phrasal-verb', label: 'Phrasal verb', shape: 'round-triangle' },
  { key: 'idiom', label: 'Idiom', shape: 'round-diamond' },
  { key: 'structure', label: 'Grammatical structure', shape: 'round-hexagon' },
]
export const typeMeta = Object.fromEntries(TYPES.map((t) => [t.key, t])) as Record<
  VocabType,
  (typeof TYPES)[number]
>

export const TOPICS: Record<string, string> = {
  health: 'Health & medicine',
  nature: 'Nature & science',
  feelings: 'Feelings & moods',
  mind: 'Thinking & perception',
  communication: 'Speech, argument & truth',
  character: 'Character & conduct',
  society: 'Society, law & relationships',
  history: 'History, conflict & trade',
  work: 'Work, effort & progress',
  description: 'Description & everyday life',
  language: 'Language & grammar',
  risk: 'Risk, chance & danger',
  knowledge: 'Knowledge & academia',
  arts: 'Arts & media',
}

export const POS_OPTIONS = ['noun', 'verb', 'adjective', 'adverb', 'pronoun', 'none'] as const

/** Part of speech for filtering: deck value, falling back to the AI suggestion. */
export function effectivePos(e: Entry): string[] {
  const p = e.ai.pos?.length ? e.ai.pos : e.pos
  return p.length ? p : ['none']
}

export const SUBTYPE_LABEL: Record<string, string> = {
  variant: 'Same expression',
  derivation: 'Derivation',
  compound: 'Compound / collocation',
  'shared-root': 'Shared root',
  affix: 'Shared affix only',
  lexical: 'Shared word',
  synonym: 'Synonym',
  'near-synonym': 'Near-synonym',
  antonym: 'Antonym / contrast',
  related: 'Related concept',
}

export function strength(confidence: number): 'strong' | 'moderate' | 'weak' {
  if (confidence >= 0.75) return 'strong'
  if (confidence >= 0.5) return 'moderate'
  return 'weak'
}

export function otherEnd(r: Relationship, id: string) {
  return r.source === id ? r.target : r.source
}

/** Lowercase, strip Vietnamese and Latin diacritics so "kinh tom" finds "kinh tởm". */
export function fold(s: string) {
  return s
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
}

const searchIndex = entries.map((e) => ({
  e,
  term: fold([e.term, e.ai.spelling ?? ''].join(' ')),
  vi: fold(e.meaningVi.join(' ')),
  en: fold(e.definitionEn.join(' ')),
  meta: fold(
    [...e.pos, ...(e.ai.pos ?? []), typeMeta[e.type].label, e.type, ...e.ai.topics.map((t) => TOPICS[t] ?? t)].join(
      ' ',
    ),
  ),
}))

export interface SearchHit {
  entry: Entry
  field: 'term' | 'vi' | 'en' | 'meta'
}

export function searchEntries(query: string, limit = 12): SearchHit[] {
  const q = fold(query.trim())
  if (!q) return []
  const scored: { hit: SearchHit; score: number }[] = []
  for (const row of searchIndex) {
    let score = -1
    let field: SearchHit['field'] = 'term'
    if (row.term.startsWith(q)) score = 100 - row.term.length / 100
    else if (new RegExp(`\\b${escapeRe(q)}`).test(row.term)) score = 80
    else if (row.term.includes(q)) score = 60
    else if (row.vi.includes(q)) {
      score = 40
      field = 'vi'
    } else if (row.en.includes(q)) {
      score = 30
      field = 'en'
    } else if (row.meta.includes(q)) {
      score = 10
      field = 'meta'
    }
    if (score >= 0) scored.push({ hit: { entry: row.e, field }, score: score + degreeOf(row.e.id) / 100 })
  }
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.hit)
}

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function degreeOf(id: string) {
  return relationsByEntry.get(id)?.length ?? 0
}

/** Relationships of an entry, sorted by category priority then confidence. */
export function relatedOf(id: string) {
  return [...(relationsByEntry.get(id) ?? [])].sort(
    (a, b) => categoryMeta[a.category].priority - categoryMeta[b.category].priority || b.confidence - a.confidence,
  )
}

export const stats = {
  entries: entries.length,
  relationships: relationships.length,
  byCategory: Object.fromEntries(
    CATEGORIES.map((c) => [c.key, relationships.filter((r) => r.category === c.key).length]),
  ) as Record<Category, number>,
  connected: relationsByEntry.size,
}

/** Good starting points for a first exploration: the best-connected entries. */
export const featured = [...entries]
  .sort((a, b) => degreeOf(b.id) - degreeOf(a.id))
  .slice(0, 8)
