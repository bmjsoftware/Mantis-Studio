# MANTIS Studio — to-do list

One push a week with improvements (see "Weekly release" below). Add new ideas as they come up;
move finished items to "Done" with the week they shipped. Business decisions go through the
BMJ Software session.

## Rules
- Everything stays on free tiers until MANTIS revenue pays for upgrades (BMJ decision).
- One push to `main` per week. Work in between is committed locally, not pushed.
- Rebase on the bot's "Bump version" commit before pushing.
- Every week: compare MANTIS against at least 10 competitors (see "Competitor watch") and keep improving.
- Commits use BigManJer <bmjsoftware@gmail.com>.

## Owner-only (secrets, passwords, money)
Everything else that is free gets done without waiting for the owner.
- [ ] Create a free Cloudflare account + Workers AI token; add `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_AI_TOKEN` in Vercel (turns on book art).
- [ ] Paste tokens only: Claude opens the pages and creates what it can; the owner pastes the final token into Vercel.
- [ ] Reconnect the Claude in Chrome extension (needed for live testing).
- [ ] Rotate the Groq key when convenient (it appeared in local chat screenshots during setup; never committed or public). Owner pastes the new key in Vercel.
- [ ] Before payments: Stripe live keys (identity + bank), then `NEXT_PUBLIC_PAYMENTS_LIVE=1`.

## Next up (in priority order)
- [ ] HIGH (owner via BMJ, after the Monday push, target Dec 21 push): bring any AI key. Providers in Settings in this order: Groq, Gemini, OpenRouter, OpenAI, Anthropic, Mistral, DeepSeek, xAI, Other (OpenAI-compatible base URL). Model list from /models with typed fallback; test call on save with a plain error; shared JSON repair (strip fences, one retry, never crash); a small-model note; own keys skip the shared caps (already true, add a test); SSRF guard on custom URLs (https, no private/loopback/link-local/metadata hosts, no redirects); privacy page update. Needs migration 011 (web/supabase/migrations/011_byok_providers.sql, reviewed and approved by BMJ on 2026-12-10; constraint name checked). When the code is ready, message BMJ: they run 011 in the SQL editor and confirm, then deploy. Tests for each provider config, SSRF, JSON repair and quota bypass.
- [ ] After the Monday deploy, check live: the CSP is now ENFORCED (CSP_ENFORCE = true). Click through Projects, Write + AI, Import (Word/PDF/EPUB), Export, Art, Settings with the console open. If anything is blocked, add its origin or set CSP_ENFORCE = false and push the fix.
- [ ] After the Monday deploy, test the shared-AI fallback live: one AI request works; check that qwen/qwen3.8-27b and openai/gpt-oss-20b exist on the shared key (GET https://api.groq.com/openai/v1/models). Fix the names in SHARED_GROQ_MODELS if Groq renamed them.
- [ ] Confirm the free daily token allowance of llama-3.3-70b-versatile on the shared Groq key (BMJ thinks about 100K, versus 200K for gpt-oss): read the x-ratelimit-limit-tokens response header or the Groq org Limits page (owner login). Informational only: the fallback reacts to Groq's own 429s, so no setting depends on it.
- [ ] After the Monday deploy, Art tab: "Read my book" builds the visual sheet; Design 4 covers and Illustrate this chapter use it.
- [ ] Chapter Trash (BMJ approved): add chapters.deleted_at (nullable) + index in Supabase (SQL editor, additive only), filter deleted chapters out of every chapter query (workspace, export, AI context, Insights, Library), and add the chapters to the Trash page with Restore. Undo-after-delete already ships.
- [x] Governing-law clause in the Terms: Ontario, Canada (owner confirmed 2026-12-10).
- [ ] After the Monday deploy: run the billing self-test (signed in as admin in Chrome: `await fetch("/api/stripe/selftest",{method:"POST"}).then(r=>r.json())`) and confirm every step is ok.
- [ ] Confirm Vercel Web Analytics is collecting after the Monday deploy (it was enabled on the free Hobby option on 2026-12-07; the script at /08cc3b5cd800c2e8/script.js returned 404 before a fresh deploy).
- [ ] Billing before launch (BMJ): "Manage billing" link for subscribers on the pricing page; welcome/receipt email (SMTP now works). Stripe sandbox webhook "mantis-production" now exists (created by BMJ).
- [ ] Test live: browser-side import (Word, PDF, EPUB) and Word/EPUB export, including cover and illustrations.
- [ ] Deadline goal: "finish by <date>" on the Plan tab; Insights shows words per day needed (needs a `projects.deadline` column).
- [ ] Beta-reader share links: read-only link to chosen chapters, readers leave comments (Reedsy/Novlr parity).
- [ ] Check Netlify's official function limits (docs, not blogs) for the free bridge host; report to BMJ.
- [ ] Mobile pass on the workspace (editor, AI panel, tabs) at phone width; make the dev preview work without database keys.
- [ ] Remove the leftover test books ("QA Test Book", "The Salt Orchard") from the admin account — ask the owner first.

## From the audit (2026-12-06)
- [x] Email sending: Gmail SMTP live on 2026-12-10 (smtp.gmail.com:587, sender bmjsoftware@gmail.com, "MANTIS Studio"); recovery email tested by BMJ. Gmail caps about 500 emails a day: move to Resend or Brevo (free) if sign-ups grow.
- [ ] Bot protection on sign-up: Cloudflare Turnstile (free) through Supabase Auth's captcha setting.
- [x] Content-Security-Policy added in Report-Only mode (logs, doesn't block), plus HSTS.
- [x] CSP enforced (every outside API is called from the server, never the browser); X-Powered-By header removed.
- [x] Automated tests (Vitest, 13 tests): manuscript splitting, inline formatting, AI text clean-up, World Bible matching and merging, Insights. "Web CI" GitHub workflow runs types, lint and tests on every push to web/.
- [ ] More tests: file readers (Word/PDF/EPUB/RTF fixtures), quota caps, export builders.
- [ ] Error monitoring with a free tier (Sentry developer plan) so production errors are visible.
- [ ] Large books: the workspace loads every chapter's full text on open. Load chapter text on demand for 100k+ word books.
- [ ] Make the /dev preview screens work without database keys, so UI can be checked locally at phone size.
- [x] Accessibility: every icon button and text box has a label for screen readers.
- [ ] Accessibility, part 2: keyboard focus inside dialogs (focus trap, Escape), light-mode color contrast check.
- [x] Remove the unused AI Gateway package (it pulled in a critical cross-spawn advisory); upgrade diff to 9 — 0 production vulnerabilities.
- [x] Share-preview image for links on X, Bluesky, Mastodon and Discord.
- [x] Friendly "page not found" and crash screens (reassure writers their work is saved).
- [ ] Speed: the home page takes ~1.4s on a cold load; check image sizes and the editor mock on the landing page.

## Ideas (not scheduled yet)
- [ ] Corkboard / plot grid view of chapters with summaries, drag to reorder (Dabble, Plottr, Scrivener).
- [ ] Print-ready PDF export with trim sizes (Atticus, Reedsy).
- [ ] Name generator and character templates in the World Bible (Campfire).
- [ ] Series support: share a World Bible across books.
- [ ] Writing sprints with a timer and word count.
- [ ] Offline drafts with sync (true "local-first").
- [ ] Command palette (Ctrl+K) for every action.
- [ ] Onboarding tour for new writers.
- [ ] Email digest of weekly progress (needs a free email sender).
- [ ] Move heavy server routes off Vercel when payments go live (Netlify bridge, then Cloudflare Workers Paid from revenue).
- [ ] Switch to Cloudflare Web Analytics if we leave Vercel; update the privacy line.
- [ ] Annual billing goes live with Stripe ($90 / $190 a year, already built).

## Competitor watch
Reviewed every week (at least 10). One line each: what they're strong at, what MANTIS should learn, when checked.

| Product | Strong at | Learn for MANTIS | Checked |
|---|---|---|---|
| Sudowrite | Prose generation, "Story Bible", Describe/Expand tools | Inline AI tools on a selection; brainstorm cards | — |
| Novelcrafter | Codex auto-detection, bring-your-own-key, scene beats | Mentions highlighted in text; beat-to-prose per scene | — |
| Dabble | Plot grid, goals with deadlines, clean editor | Plot grid view; deadline goals | — |
| Scrivener | Corkboard, compile to any format, research binder | Corkboard; flexible compile presets | — |
| Atticus | Formatting and print-ready PDF/EPUB | Print PDF with trim sizes; ebook themes | — |
| Reedsy Studio | Free, typesetting, beta-reader sharing | Share links for beta readers; free typeset export | — |
| Plottr | Visual timelines, series bible, templates | Timeline view; outline templates (Save the Cat, Hero's Journey) | — |
| Campfire | Worldbuilding modules, maps, relationship webs | Maps; richer character sheets | — |
| Squibler | AI drafting, templates | Genre templates for new books | — |
| Novlr | Writing goals, stats, beta feedback | Detailed writing stats; comments from readers | — |
| Living Writer | Story outlining templates, collaboration | Outline templates; co-authoring | — |
| World Anvil | Deep worldbuilding, timelines, wiki | Timelines; wiki-style World Bible links | — |
| Ellipsus | Free collaborative writing | Real-time co-writing | — |
| bibisco | Free novel software, character interviews | Character interview prompts | — |
| ProWritingAid | Style and grammar reports | Style report (overused words, pacing, dialogue tags) | — |
| AutoCrit | Genre-aware manuscript analysis | Compare a manuscript to genre norms | — |

## Done
### Week of 2026-12-07 (BMJ launch QA, 2026-12-10)
- [x] Production fix (pushed 2026-12-10, 348110c): auto-fix never adds facts. Only word swaps are applied by themselves; additions are shown as suggestions with Apply. Auto-fix runs only after the writer types 150+ new words, never on untouched or imported chapters. Automatic autofill no longer writes AI-invented canon rules.
- [x] Shared AI capacity: the shared Groq key falls back across gpt-oss-120b, qwen3.8-27b and gpt-oss-20b (separate daily allowances); when all are full: "The shared free AI is full for today. Add your own free Groq key…". Getting started step and Settings how-to for a free Groq key.
- [x] Imported "Chapter N:" titles match outline titles, so Plan never offers duplicate chapters.
- [x] Word/EPUB built in the browser ask the server to confirm the plan first.
- [x] Deleting a chapter can be undone (restores the chapter and up to 30 History versions).
- [x] npm audit: 0 vulnerabilities (vitest 5, @types/node 22).
- [x] Support email is bmjsoftware@gmail.com everywhere; Privacy and Terms show "Last updated" and "operated by BMJ Software".
- [x] Polish: "Untitled" on cards, chosen cover on dashboard cards, book title in the browser tab, outline chapter count kept after reload, labelled Settings fields, waitlist count in Admin, CSP enforced, no X-Powered-By.
- [x] More accurate book art: a per-book visual sheet (period, place, each character's look) the writer can edit, reused word for word in every cover and illustration prompt; covers read the whole book; no garbled lettering. Tested live with the real models.
- [x] The old Streamlit CI no longer runs (and fails) on website-only pushes.
- [x] Stored pictures are deleted when an illustration is deleted or redrawn, and unchosen cover options are cleaned up (pictures still saved are never removed).
- [x] Shared AI fallback models checked against Groq docs (all exist, 200K tokens a day each on the free plan); llama-3.3-70b-versatile added as a fourth allowance.
- [x] Tests: 31 (plans and export lock, daily caps, picture storage paths, AI fallback, auto-fix guard, outline matching, visual sheet).
- [x] Book art end to end in production: 1200x1920 cover in 8.2 s, no watermark, 4 options, cover chosen and typeset, illustrations painted.
- Week of 2026-12-01: Vercel relinked after the repo moved to bmjsoftware; browser-side import and Word/EPUB export; daily caps on shared AI and pictures; paid plans show "Coming soon · Notify me"; privacy policy covers analytics and book art; italics and bold; book art (typeset covers, illustrations, Cloudflare provider, stored pictures); auto-refreshing summaries; save protection (retries, crash copy, two-device detection); Trash; relationship map; outline revision; improve-whole-chapter with changes view; automatic World Bible and continuity fixes; Knowledge Base; Insights.

## Weekly release
Each week: pick from "Next up", build and test, update this file, then one push with a clear summary. After the push, report the highlights to the BMJ Software session.
