# Lexigraph — build plan

1. ✅ Import the Anki deck (393 notes) into a TSV source file and a repeatable import script (`scripts/import-vocab.mjs`) that handles TSV/CSV/Anki plain-text exports.
2. ✅ AI annotation layer (`data/annotations.json`): part-of-speech fixes, spelling notes, vocabulary type, topics. Kept separate from deck data.
3. ✅ Relationship analysis: 325 records (43 morphological, 202 semantic, 80 topical), each with a subtype, a confidence score and an explanation. Manual overrides go in `data/relationships.manual.json`.
4. ✅ Stable precomputed map layout (`scripts/layout-graph.mjs` → `src/data/layout.json`).
5. ✅ Data module `src/lib/vocab.ts` (types, search with Vietnamese-diacritic folding, adjacency, category/type metadata).
6. 🟡 Graph component `src/components/map/VocabGraph.tsx` (Cytoscape: network/focus modes, highlighting, filters, zoom API) and the visual helpers in `bits.tsx` are written but not yet mounted.
7. ⬜ Detail side panel (deck vs AI-labelled sections, clickable related entries grouped by category).
8. ⬜ Home page: map with search bar, filter controls (category, part of speech, confidence, direct-connections-only), zoom controls, legend, responsive mobile sheet.
9. ⬜ In-app management: edit entries, add new entries, correct/reject relationships, saved to Netlify Database; AI Gateway regenerates relationships for new entries while keeping manual corrections.
10. ⬜ Upload a new TSV/CSV/.apkg in the browser.
