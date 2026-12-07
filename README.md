# Lexigraph — English Vocabulary Mind Map

An interactive knowledge network built from a bilingual English–Vietnamese Anki deck. Entries are linked by word formation (morphological), meaning (semantic) and topic (topical), and each link has an explanation and a confidence score.

**Tech:** TanStack Start (React 19), Cytoscape.js + fcose, Tailwind CSS 4, shadcn/ui, Netlify.

## Run locally
```bash
pnpm install
node scripts/import-vocab.mjs   # deck TSV + annotations + relationships → src/data/*.json
node scripts/layout-graph.mjs   # stable node positions → src/data/layout.json
netlify dev --port 8889
```

## Data
- `data/source/anki-deck.tsv`: the deck as exported (front, back, tags)
- `data/annotations.json`: AI annotations (kept separate from the deck data)
- `data/relationships.ai.json` / `relationships.manual.json`: when both have a link, the manual record wins, and `"status": "rejected"` hides an AI link

## Roadmap
See [PLAN.md](PLAN.md): the side panel, the main map page, in-app editing backed by Netlify Database, and relationship regeneration through the AI Gateway.
