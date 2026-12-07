#!/usr/bin/env node
/**
 * Vocabulary import pipeline.
 *
 *   node scripts/import-vocab.mjs [path/to/deck.tsv|csv ...]
 *
 * Reads one or more deck exports (default: data/source/*.tsv / *.csv),
 * parses each card into a structured entry, merges the AI annotation layer
 * (data/annotations.json) and the relationship layers
 * (data/relationships.ai.json + data/relationships.manual.json), and writes:
 *
 *   src/data/entries.json        – vocabulary entries (deck data + AI layer kept separate)
 *   src/data/relationships.json  – merged relationship records
 *
 * Accepted file formats
 *   - TSV/CSV with a header row containing at least `front` and `back`
 *     (optional: `id`, `tags`, `pos`, `meaning_vi`, `definition_en`).
 *   - Anki "Notes in Plain Text" export (front<TAB>back<TAB>tags, `#` header lines).
 *
 * Manual relationship records always win over AI records for the same
 * (pair, category), and `"status": "rejected"` manual records suppress an AI link.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const r = (...p) => path.join(root, ...p)

// ---------- file parsing ----------

function parseDelimited(text, delimiter) {
  const rows = []
  let row = []
  let field = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"'
        i++
      } else if (c === '"') quoted = false
      else field += c
    } else if (c === '"' && field === '') quoted = true
    else if (c === delimiter) {
      row.push(field)
      field = ''
    } else if (c === '\n') {
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else if (c !== '\r') field += c
  }
  if (field !== '' || row.length) {
    row.push(field)
    rows.push(row)
  }
  return rows.filter((x) => x.some((f) => f.trim() !== ''))
}

function readDeckFile(file) {
  const text = fs.readFileSync(file, 'utf8').replace(/^﻿/, '')
  const lines = text.split('\n')
  const directives = lines.filter((l) => l.startsWith('#'))
  const body = lines.filter((l) => !l.startsWith('#')).join('\n')
  let delimiter = file.endsWith('.csv') ? ',' : '\t'
  const sep = directives.find((d) => d.startsWith('#separator:'))
  if (sep) {
    const v = sep.slice(11).trim().toLowerCase()
    delimiter = { tab: '\t', comma: ',', semicolon: ';', pipe: '|' }[v] ?? v
  }
  const rows = parseDelimited(body, delimiter)
  const header = rows[0].map((h) => h.trim().toLowerCase())
  let records
  if (header.includes('front') && header.includes('back')) {
    records = rows.slice(1).map((cells) => Object.fromEntries(header.map((h, i) => [h, cells[i] ?? ''])))
  } else {
    // Anki plain-text export: front, back, tags
    records = rows.map((cells) => ({ front: cells[0] ?? '', back: cells[1] ?? '', tags: cells[2] ?? '' }))
  }
  return records.map((rec) => ({ ...rec, file: path.relative(root, file) }))
}

// ---------- text helpers ----------

const VI = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i

function htmlToLines(html) {
  const text = html
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/?(div|p|li)[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  return text
    .normalize('NFKC') // turns Anki "monospace" math letters into plain ASCII
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => l && l !== '|')
}

const slugify = (s) =>
  s
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/'/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

const POS_HINT = { adj: 'adjective', v: 'verb', n: 'noun', adv: 'adverb' }
const POS_TAGS = ['noun', 'verb', 'adjective', 'adverb']

function parseFront(html) {
  let lines = htmlToLines(html)
  let pronunciation
  let context
  let posHint
  lines = lines.filter((l) => {
    if (/^\/.+\/$/.test(l)) {
      pronunciation = l
      return false
    }
    return true
  })
  if (lines.length > 1 && /^\(.+\)$/.test(lines[0])) context = lines.shift().slice(1, -1)
  let term = lines.join(' / ').replace(/\s*\|\s*$/, '').trim()
  const m = term.match(/\s*\((adj|v|n|adv)\)$/i)
  if (m) {
    posHint = POS_HINT[m[1].toLowerCase()]
    term = term.slice(0, m.index).trim()
  }
  return { term, pronunciation, context, posHint }
}

function displayCase(term) {
  const first = term.split(/\s|\+/)[0]
  if (first === 'A' || first === 'S' || /^[A-Z]{2,}/.test(first)) return term
  return term.charAt(0).toLowerCase() + term.slice(1)
}

const LABELS = [
  [/^(\*\*)?(example|ex)s?:?(\*\*)?:?\s*/i, 'example'],
  [/^(\*\*)?(cấu trúc|structures?|patterns?)(:\*\*|\*\*:|:)\s*/i, 'structure'],
  [/^(\*\*)?collocations?(:\*\*|\*\*:|:)\s*/i, 'collocations'],
  [/^(\*\*)?word family(:\*\*|\*\*:|:)\s*/i, 'word family'],
  [/^(\*\*)?related phrase(:\*\*|\*\*:|:)\s*/i, 'related'],
]

function parseBack(html) {
  const lines = htmlToLines(html)
  const vi = []
  const en = []
  const notes = []
  const examples = []
  let context
  let pending = null // label waiting for content on following lines
  for (let i = 0; i < lines.length; i++) {
    let l = lines[i]
    if (/^\((idiom)\)$/i.test(l)) continue
    if (i === 0 && /^\([^)]+\)$/.test(l) && !VI.test(l)) {
      context = l.slice(1, -1)
      continue
    }
    if (/^\([^)]+\)$/.test(l) && lines.length > 1 && i < lines.length - 1 && !context) {
      context = l.slice(1, -1)
      continue
    }
    if (l.startsWith('→')) {
      const last = examples[examples.length - 1]
      if (last && !last.vi) last.vi = l.replace(/^→\s*/, '')
      continue
    }
    if (/^english:\s*/i.test(l)) {
      en.push(l.replace(/^english:\s*/i, ''))
      continue
    }
    const label = LABELS.find(([re]) => re.test(l))
    if (label) {
      const rest = l.replace(label[0], '').trim()
      if (label[1] === 'example') {
        if (rest) examples.push({ en: rest })
        else pending = 'example'
      } else if (rest) notes.push({ label: label[1], text: rest })
      else pending = label[1]
      continue
    }
    if (pending) {
      if (pending === 'example') {
        examples.push({ en: l })
        pending = null
      } else {
        notes.push({ label: pending, text: l })
        // a list of short collocations / word-family items may follow
        if (VI.test(l) || l.length > 40) pending = null
      }
      continue
    }
    if (/^ex:$/i.test(l)) {
      pending = 'example'
      continue
    }
    // "English gloss — Vietnamese gloss"
    const dash = l.split(/\s+—\s+/)
    if (dash.length === 2 && !VI.test(dash[0]) && VI.test(dash[1])) {
      en.push(dash[0].replace(/^=\s*/, ''))
      vi.push(dash[1])
      continue
    }
    if (VI.test(l)) vi.push(l)
    else en.push(l.replace(/^=\s*/, '= '))
  }
  return { vi, en, notes, examples, context, lines }
}

// ---------- build ----------

const args = process.argv.slice(2)
const files = args.length
  ? args.map((a) => path.resolve(a))
  : fs
      .readdirSync(r('data/source'))
      .filter((f) => /\.(tsv|csv|txt)$/.test(f))
      .map((f) => r('data/source', f))

const annotations = JSON.parse(fs.readFileSync(r('data/annotations.json'), 'utf8'))
const phrasalVerbs = new Set(annotations.phrasalVerbs ?? [])

const entries = []
const seen = new Map()
for (const file of files) {
  for (const rec of readDeckFile(file)) {
    let front = rec.front
    let back = rec.back
    // Cards entered the wrong way round (Vietnamese on the front).
    if (VI.test(htmlToLines(front).join(' ')) && !VI.test(htmlToLines(back).join(' '))) {
      ;[front, back] = [back, front]
    }
    const f = parseFront(front)
    const b = parseBack(back)
    const tags = (rec.tags ?? '').split(/\s+/).filter(Boolean)
    const sourceId = rec.id || `${path.basename(file)}:${slugify(f.term)}`
    const core = f.term
      .replace(/\([^)]*\)/g, ' ')
      .replace(/\b(sth|sb|swhere|N\/V-ing|clause|adj)\b/g, ' ')
      .trim()
    let id = slugify(core) || slugify(f.term)
    if (seen.has(id)) id = slugify(f.term)
    if (seen.has(id)) {
      let n = 2
      while (seen.has(`${id}-${n}`)) n++
      id = `${id}-${n}`
    }
    seen.set(id, true)

    const ann = annotations.entries?.[sourceId] ?? {}
    const deckPos = [...new Set([...POS_TAGS.filter((p) => tags.includes(p)), ...(f.posHint ? [f.posHint] : [])])]
    if (rec.pos) deckPos.push(...rec.pos.split(/[,;/]/).map((s) => s.trim().toLowerCase()).filter(Boolean))

    let type
    if (tags.includes('structure')) type = 'structure'
    else if (tags.includes('idiom')) type = 'idiom'
    else if (phrasalVerbs.has(sourceId)) type = 'phrasal-verb'
    else if (/\s/.test(core)) type = 'phrase'
    else type = 'word'
    const typeFromDeck = tags.some((t) => ['structure', 'idiom', 'phrase'].includes(t))

    entries.push({
      id,
      sourceId,
      term: ann.label ?? displayCase(f.term),
      deck: {
        front: htmlToLines(front).join(' | '),
        back: b.lines,
        tags,
        file: rec.file,
      },
      pronunciation: f.pronunciation,
      context: f.context ?? b.context,
      meaningVi: rec.meaning_vi ? [rec.meaning_vi] : b.vi,
      definitionEn: rec.definition_en ? [rec.definition_en] : b.en,
      examples: b.examples,
      notes: b.notes,
      pos: deckPos,
      type: ann.type ?? type,
      domains: tags.filter((t) => t.startsWith('terminology::')).map((t) => t.split('::')[1]),
      ai: {
        pos: ann.pos,
        posNote: ann.posNote,
        type: ann.type ? true : !typeFromDeck && type !== 'word' ? true : undefined,
        topics: ann.topics ?? [],
        spelling: ann.spelling,
        note: ann.note,
      },
    })
  }
}

// ---------- relationships ----------

const ids = new Set(entries.map((e) => e.id))
const read = (p) => (fs.existsSync(r(p)) ? JSON.parse(fs.readFileSync(r(p), 'utf8')) : [])
const keyOf = (x) => [[x.source, x.target].sort().join('~'), x.category].join('|')

const merged = new Map()
for (const rel of read('data/relationships.ai.json')) merged.set(keyOf(rel), { ...rel, origin: 'ai' })
for (const rel of read('data/relationships.manual.json')) {
  if (rel.status === 'rejected') merged.delete(keyOf(rel))
  else merged.set(keyOf(rel), { ...rel, origin: 'manual' })
}
const relationships = []
const problems = []
for (const rel of merged.values()) {
  if (!ids.has(rel.source) || !ids.has(rel.target)) {
    problems.push(`${rel.source} → ${rel.target}`)
    continue
  }
  relationships.push({ id: `${keyOf(rel).replace('|', ':')}`, ...rel })
}

fs.mkdirSync(r('src/data'), { recursive: true })
fs.writeFileSync(r('src/data/entries.json'), JSON.stringify(entries, null, 1) + '\n')
fs.writeFileSync(r('src/data/relationships.json'), JSON.stringify(relationships, null, 1) + '\n')

const count = (k) => relationships.filter((x) => x.category === k).length
console.log(`Imported ${entries.length} entries from ${files.length} file(s).`)
console.log(
  `Relationships: ${relationships.length} (morphological ${count('morphological')}, semantic ${count('semantic')}, topical ${count('topical')})`,
)
if (problems.length) console.warn(`Skipped ${problems.length} relationship(s) with unknown ids:\n  ${problems.join('\n  ')}`)
