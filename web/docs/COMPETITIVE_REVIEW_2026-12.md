# MANTIS Studio competitive review

**Review date:** 2026-12-01  
**Scope:** Hosted Next.js product in `web/`, not the separate Streamlit desktop/local runtime.  
**Method:** Public competitor feature/pricing pages and the current MANTIS source tree. Prices are the public USD figures visible at review time; trials, annual discounts, promotions, regional currency, tax, and later price changes can alter comparisons.

## Executive summary

MANTIS's strongest position is an integrated writing workspace with an included AI allowance, a story-aware World Bible, a book-specific Knowledge Base, automatic continuity support, and manuscript export. It should not be positioned as “another AI text generator.” Its clearest story is **plan, draft, maintain canon, research, revise, and export in one writing workspace**.

The product is already broader than a basic editor. The largest gaps against established competitors are:

1. **Visual scene planning:** no scene-level cards, drag-and-drop corkboard, plotline lanes, or timeline/POV matrix comparable to Scrivener, Plottr, and Novelcrafter.
2. **Editorial tools:** no dedicated grammar/style report suite or structured developmental reports at ProWritingAid's depth.
3. **Collaboration:** no live co-author/editor workflow, comments, track changes, or shareable read-only proofing links comparable to Reedsy and Dabble.
4. **Offline and device resilience:** the hosted web app is not an offline-first editor with local sync comparable to Dabble or Scrivener.
5. **Publishing output:** the web exporter has DOCX and EPUB, but no print-ready PDF/typesetting workflow comparable to Reedsy or Scrivener.

Do not rush all five into the current codebase. Scene planning, collaboration, and offline sync require architecture and migration work. Prioritize data integrity, safe revisions, project portability, then a carefully scoped visual planning experience.

## Capability comparison

| Product | Strongest public strengths | MANTIS comparison |
|---|---|---|
| **Novelcrafter** | Codex/story bible, automatic mentions, custom metadata, character progressions, scene labels, revision history, custom AI connections/prompts, chat and review tools. Published plans shown at $4/$8/$14/$20 per month. | MANTIS has a World Bible, relationship mapping, mention tracking, knowledge context, automatic canon scan, and chapter history. It is less granular at scene level and lacks Codex progression timelines, scene labels, and a similarly broad prompt-construction system. |
| **Sudowrite** | AI-first writing workflow: Story Bible, Canvas, First Draft, rewrite/describe/brainstorm, story-aware chat, Feedback, grammar/spelling, project-wide Find & Replace. Listed plan figures are $10/$22/$44 per month on the public pricing page (with credits; not directly comparable to MANTIS tokens). | MANTIS already offers AI drafting/rewrite/brainstorming, a World Bible, project-wide Find & Replace, and AI critique. Its opportunity is safer, more reviewable AI edits and better visual planning—not copying a separate AI canvas without validating the workflow. |
| **Scrivener** | Deep manuscript organization, corkboard/index cards, outliner, flexible split views, snapshots with compare, automatic backups, and export to many formats including PDF and EPUB. Standard desktop licence is a one-time purchase per platform/version. | MANTIS has autosave, chapter history, rewrite diffs, outline, and EPUB/DOCX/Markdown/TXT/JSON export. It lacks true corkboard/outliner metadata views, flexible multi-document panes, and print-ready PDF output. |
| **Dabble** | Plot Grid, plot lines/points/labels, character profiles, story notebook, focus mode, goals/stats, offline writing, cloud sync, versioning, co-authoring, and revision tools. Public pricing page listed $19/$29/$49 monthly plans at review time. | MANTIS has focus mode, goals/insights, World Bible and chapter history. It lacks offline writing and collaboration, and could offer a clearer visual scene/plot grid. |
| **Plottr** | Dedicated visual timelines, scene cards/stacks, plotlines, scene attributes, templates and series planning. Pro listing showed $9.99/month (promotional prices can vary). | MANTIS's Plan tab is an outline-first workflow. A visual planning board is the most obvious feature gap, but would require a scene data model and a safe migration/import/export design. |
| **Reedsy Studio** | Free core writing and formatting; planning boards, real-time collaboration, comments/track changes, preview sharing, EPUB and print-ready PDF. Paid add-ons expand outlining and statistics. | MANTIS has AI and canon depth beyond a plain editor, plus a full backup and EPUB export. Reedsy is stronger at collaboration and print-ready output. |
| **ProWritingAid** | Dedicated line editing and manuscript critique: grammar, style, readability, repetition, sentence length, dialogue, pacing, plot/character analysis, manuscript analysis, and virtual beta reader. | MANTIS's Insights and AI review are useful but are not equivalent to a specialist editorial report suite. Be precise in marketing and avoid saying MANTIS replaces a human editor or a dedicated proofreader. |

## MANTIS strengths verified in source

The following are already present in the current hosted-app code; don't rebuild them as new projects:

- **Writing safety:** debounced autosave, local crash-recovery copy, concurrent edit detection, chapter version snapshots, and restore.
  - `web/src/components/workspace/autosave.tsx`
  - `web/src/components/workspace/EditorTab.tsx`
  - `web/src/components/workspace/VersionHistory.tsx`
- **AI-assisted writing:** continue, rewrite, summarize, brainstorm, draft, ask, custom prompts, streamed output, and word-level change view.
  - `web/src/lib/ai.ts`
  - `web/src/components/workspace/ChangesView.tsx`
- **World Bible and continuity:** categories for characters, locations, items, factions, and lore; aliases, relationships, mention tracking, automatic scans, canon rules, and chapter summaries.
  - `web/src/components/workspace/WorldBibleTab.tsx`
  - `web/src/components/workspace/RelationshipMap.tsx`
  - `web/src/components/workspace/canonScan.ts`
- **Research context:** per-project Knowledge Base and style-lens context.
  - `web/src/components/workspace/KnowledgeTab.tsx`
  - `web/src/lib/knowledge.ts`
- **Planning and insights:** outline generation/revision, writing statistics, character presence, and AI plot-hole review.
  - `web/src/components/workspace/PlanTab.tsx`
  - `web/src/components/workspace/InsightsTab.tsx`
- **Find/replace:** whole-book and single-chapter replacement with optional World Bible rename.
  - `web/src/components/workspace/FindReplace.tsx`
- **Portability:** DOCX, EPUB, Markdown, plain text, and full JSON backup/restore.
  - `web/src/components/workspace/ExportTab.tsx`
  - `web/src/app/api/export/[id]/route.ts`
- **Book art:** typeset cover downloads and chapter illustrations when the image provider is configured.
  - `web/src/components/workspace/ArtTab.tsx`

## Pricing and positioning

MANTIS's current source configuration lists:

- Free: $0, 25,000 included AI tokens/month, 2 projects.
- Pro: $9/month or $90/year, 25,000 included AI tokens/month plus bring-your-own-key, unlimited projects.
- Studio: $19/month or $190/year, 1,000,000 included AI tokens/month and fallback to the writer's own key.

Source: `web/src/lib/plans.ts`. These are app-configured displayed prices, not a guarantee of third-party provider cost or future pricing.

This puts MANTIS in a competitive price position against Novelcrafter and Dabble while including model usage on paid plans. Do not compare Sudowrite's credits to MANTIS tokens as though the units had equal provider/model cost; they do not.

## Prioritized recommendations

### P0 — Complete existing reliability work before adding major features

- Merge/verify the Python compatibility fix and web CI gate before relying on automated quality checks.
- Complete project-creation rollback handling, Book Art persistence/storage handling, and AI usage reservation/finalization.
- Ensure all destructive bulk edits create a recoverable history copy and use optimistic concurrency.
- Add failure-injection tests for autosave, backup import, project creation, and storage errors.

### P1 — Make existing advantages easier to use

- Add scene-level planning without disrupting the existing chapter structure. Start with a read-only visual outline/corkboard derived from chapters and outline; only later add first-class scene records.
- Add per-scene metadata (POV, location, plotline, status, goal/conflict) once a scene data model and migration/backup plan exist.
- Improve the AI review workflow so findings link to the chapter and passage, explain uncertainty, and are always suggestions requiring writer approval.
- Add export validation and a portable backup round-trip test across schema versions.

### P2 — Larger strategic investments

- Collaboration (invites, roles, comments, suggestions, history attribution, conflict-safe editing).
- Offline-first writing with an explicit local queue, conflict resolution, and recovery model.
- Print-ready PDF/interior layout and a publication-quality preview.
- A specialist editorial suite: deterministic spelling/consistency checks plus optional AI developmental critique, clearly separated from objective errors.

## Do-not-copy list

- Don't copy competitor UI pixel-for-pixel or use proprietary templates/assets.
- Don't add real-time collaboration before access control, row-level security, edit attribution, and conflict handling are designed and tested.
- Don't add offline writes without a conflict-safe sync protocol.
- Don't generate grammar or developmental feedback in the background and automatically change prose. Keep writer approval central.
- Don't promise AI token equivalence with competitors' credit systems.

## Public sources checked

- [Novelcrafter pricing](https://www.novelcrafter.com/pricing)
- [Novelcrafter feature overview](https://www.novelcrafter.com/features)
- [Novelcrafter Codex](https://www.novelcrafter.com/features/codex)
- [Sudowrite pricing](https://sudowrite.com/pricing-concierge)
- [Sudowrite feature list](https://feedback.sudowrite.com/en/help/collections/5442133-features)
- [Sudowrite Story Bible](https://docs.sudowrite.com/using-sudowrite/1ow1qkGqof9rtcyGnrWUBS/what-is-story-bible/jmWepHcQdJetNrE991fjJC)
- [Scrivener overview](https://www.literatureandlatte.com/scrivener/overview)
- [Scrivener licensing](https://www.literatureandlatte.com/how-our-licensing-works)
- [Dabble features](https://www.dabblewriter.com/features)
- [Dabble pricing](https://www.dabblewriter.com/pricing)
- [Plottr features](https://plottr.com/features/)
- [Plottr pricing](https://plottr.com/pricing/)
- [Reedsy Studio](https://reedsy.com/studio/)
- [Reedsy Studio pricing](https://reedsy.com/studio/pricing/)
- [ProWritingAid features](https://prowritingaid.com/features)
- [ProWritingAid Manuscript Analysis](https://prowritingaid.com/features/manuscript-analysis)
