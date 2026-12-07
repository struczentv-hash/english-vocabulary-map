# Claude Code Instructions — Lexigraph

You are the engineering agent for Lexigraph. Read `README.md` and every file in `docs/guide/` before making changes. The guide distinguishes current implementation, user-approved product decisions, and unresolved design questions. Respect those distinctions.

## Non-negotiable working rules

1. **Inspect before editing.** Read relevant source files and trace dependencies. Never assume the guide is a substitute for inspecting current code.
2. **Do not rewrite the application from scratch.** Preserve the existing TanStack Start/React/TypeScript/Cytoscape foundation unless a concrete technical reason is demonstrated and approved.
3. **Do not destroy or overwrite source data.** Preserve the original Anki TSV, annotations, AI relationships, manual overrides and generated JSON until a verified migration exists.
4. **Do not silently change product decisions.** If a requirement is marked undecided, explain the options and ask only when a decision is genuinely blocking.
5. **Separate current state from target state.** Do not claim a feature is implemented merely because it is specified in the guide.
6. **Use small, reviewable changes.** Prefer one bounded task/PR at a time.
7. **No speculative dependencies.** Explain why a new package is needed before adding it.
8. **No secrets in client code or Git.** Keep API keys and credentials server-side and out of logs.
9. **No false completion claims.** Report exactly which commands ran and their outcomes.
10. **Preserve accessibility, responsive behavior and Vietnamese diacritic support.**

## Before any implementation

Produce:
- a concise architecture map of relevant files;
- a list of assumptions and risks;
- a plan limited to the requested task;
- the tests/checks that will verify it.

For the first session, do an audit only. Do not edit files. Compare the actual repository with:
- `docs/guide/02_CURRENT_CODEBASE_AUDIT.md`
- `docs/guide/03_PRODUCT_DESIGN_DECISIONS.md`
- `docs/guide/04_TARGET_DATA_MODEL.md`

Report discrepancies and propose a staged migration plan. Wait for approval before implementing.

## Domain rules

- Wordform Bond applies only to singular words.
- Root relation requires etymological evidence; substring similarity is not proof.
- Wordform level precedence: L4 inflection; L3 one derivational affix; L2 multiple differing affixes; L1 shared root; L0 unrelated.
- Similarity Strength and Confidence are separate measures.
- Antonym is a separate Bond type and Antonym Mode has its own display behavior.
- A Bond is stored once per pair; directional subattributes explicitly identify `from` and `to`.
- Never infer A–C from A–B and B–C.
- Topic Bond is removed. Topic can still be an attribute for Cluster discovery.
- Cluster is not a Bond. Shared membership does not imply direct similarity.
- Cluster requires at least 4 matching Sense Nodes at creation; persists below 4 members.
- Cluster hierarchy is unlimited; multi-cluster membership is allowed with a reason per membership.
- Cluster merge/split must never delete Word Profiles, Sense Nodes or Bonds.
- Same Word Connection is a special structural link between senses of one Word Profile, not a normal Meaning Bond.

## Data and migration rules

- Keep original deck fields separate from AI-generated fields.
- Use schema validation at data boundaries.
- Normalize endpoint ordering to prevent duplicate undirected Bonds.
- Preserve explicit direction inside directional attributes.
- Keep rejected/pending/accepted states distinct.
- Never treat AI confidence as calibrated probability without validation.
- Keep evidence provenance for automatically classified relationships.
- Make migrations deterministic, repeatable and non-destructive.

## Engineering conventions

- Follow `AGENTS.md`, `package.json`, TypeScript strictness and existing project conventions.
- Keep `src/lib/vocab.ts` or its successor as the single application data access boundary.
- Use existing UI primitives before adding custom components.
- Do not edit generated route files.
- Provide loading, empty, error and success states for data-driven screens.
- Run the relevant tests and checks. For a complete implementation, run build, typecheck, lint, format check and tests where scripts exist.
- Check actual script names in `package.json`; do not invent commands.

## Response format after a task

1. What you inspected.
2. What you changed (file paths).
3. Product decisions followed.
4. Tests/checks run and exact results.
5. Known limitations and next smallest step.

Do not continue into the next phase automatically. Stop after the approved scope.
