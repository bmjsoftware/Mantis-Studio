# MANTIS Studio — to-do list

One push a week with improvements (see "Weekly release" below). Add new ideas as they come up;
move finished items to "Done" with the week they shipped. Business decisions go through the
BMJ Software session.

## Rules
- Everything stays on free tiers until MANTIS revenue pays for upgrades (BMJ decision).
- One push to `main` per week. Work in between is committed locally, not pushed.
- Rebase on the bot's "Bump version" commit before pushing.
- Every week: compare MANTIS against at least 10 competitors (see "Competitor watch") and keep improving.
- Commits use BigManJer <bmjsoftware@gmail.com>. No Co-Authored-By, "Generated with" or other Claude/AI attribution line in commits or PRs (owner decision 2026-12-11; never rewrite older pushed commits that have one).

## Owner-only (secrets, passwords, money)
Everything else that is free gets done without waiting for the owner.
- [ ] Create a free Cloudflare account + Workers AI token; add `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_AI_TOKEN` in Vercel (turns on book art).
- [ ] Paste tokens only: Claude opens the pages and creates what it can; the owner pastes the final token into Vercel.
- [x] Reconnect the Claude in Chrome extension (connected and signed in to MANTIS and Supabase on 2026-12-11).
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
- [x] Billing webhook (2026-12-11, production fix): the site's Stripe key belongs to "mantis-studio-payments", an unclaimed Stripe sandbox that Vercel's Stripe integration created on Nov 22 (integration icfg_qkRT8UtPyPu0biUux2sXGAos). It manages STRIPE_SECRET_KEY / publishable keys / STRIPE_MCP_KEY in Vercel. BMJ decision: keep that sandbox. The billing self-test (admins, test mode only) now creates the webhook there when it's missing, using the server's own key; the signing secret is never returned or stored, and STRIPE_WEBHOOK_SECRET stays unset (the webhook route re-fetches each event from Stripe).
- [ ] When going live: claim the Vercel sandbox into BMJ's Stripe login at activation, or switch to live keys. The "BMJ Software sandbox" (acct_1UhEoLCxNTCczqzM) is a spare: its MANTIS Pro/Studio products (lookup keys mantis_*_monthly/yearly) and its "mantis-production" webhook stay in place, unused. Don't delete.
- [ ] Polish: the Insights finish-by card repeats the number ("925 words a day" / "925 words a day to finish on time…"). Make the second line just "52 days left · more than your daily goal of 500".
- [x] CSP check (2026-12-11): every workspace tab (Plan, Write, World Bible, Insights, Library, Art, Export) loads with no console errors or CSP blocks. Import/Export file flows still to test.
- [ ] Confirm Vercel Web Analytics shows real visits (not "Demo Data") in the Vercel dashboard. The script at /08cc3b5cd800c2e8/script.js now returns 200 on the live site (checked 2026-12-11).
- [ ] Billing before launch (BMJ): "Manage billing" link for subscribers on the pricing page; welcome/receipt email (SMTP now works). Stripe sandbox webhook "mantis-production" now exists (created by BMJ).
- [ ] Test live: browser-side import (Word, PDF, EPUB) and Word/EPUB export, including cover and illustrations.
- [ ] Beta-reader share links: read-only link to a whole book or chosen chapters, readers leave comments. Reedsy gives this away free, so it's table stakes. Needs a share table + RLS; send the migration to BMJ for review before it runs. (BMJ roadmap order 2026-12-11: beta links, then AI-off, then outline templates, then names-aware spell check.)
- [ ] "AI off" switch per book: hides every AI button for writers who want a quiet editor (Ellipsus and bibisco win writers by promising no generative AI).
- [ ] Outline templates when starting a Plan: three-act, hero's journey, save-the-cat style beats, mystery, romance (Plottr has 30+, Living Writer and Squibler have them). Write our own beat lists; no AI needed.
- [ ] Spell check that knows the World Bible: character and place names are never flagged (Sudowrite shipped a Story Bible-aware checker in May 2026). Start with the browser's spellcheck plus a "names" dictionary.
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
| Sudowrite | Many AI models (GPT-6, Claude, Kimi), Chat with "allow edits", Feedback for revision, free Story Bible-aware spell check (May 2026), Style Guide in early access | Names-aware spell check; one revision report per manuscript. MANTIS wins on price (free shared AI + any key) and automatic continuity fixes | 2026-12-11 |
| Novelcrafter | Codex wiki that links mentions, Codex shared across a series, collaboration/teams, 21-day trial | Series World Bible; mentions highlighted. MANTIS has a real free plan | 2026-12-11 |
| Dabble | Plot grid, goals with deadlines, co-authoring, track changes; 14-day trial, ~$19/mo or $699 lifetime | Plot grid. Deadline goals now matched (shipped this week) | 2026-12-11 |
| Scrivener | Corkboard, compile to any format, research binder; one-time price, desktop | Corkboard; compile presets. MANTIS is web, synced, with AI | 2026-12-11 |
| Atticus | Write + format print/ebook in one, $147 one-time, all platforms | Print PDF with trim sizes; ebook themes | 2026-12-11 |
| Reedsy Studio | Free: typeset PDF/EPUB, beta-reader preview links, live co-editing with comments and tracked changes, 30-day history; $4.99/mo add-on for goals, stats, dark mode | Beta-reader links (now in Next up). MANTIS already gives goals, stats, dark mode and full history free | 2026-12-11 |
| Plottr | Drag-and-drop timelines, plotlines, scene attributes (POV, goal, conflict), 30+ plot templates, character templates | Outline templates (Next up); scene attributes | 2026-12-11 |
| Campfire | 18 worldbuilding modules (maps, species, calendars, conlangs), bookstore + reading app, from $0.50/mo per module | Maps; calendars; richer character sheets | 2026-12-11 |
| Squibler | Full-book and screenplay generation, outline generation, "Smart Writer" revisions, visuals | Genre starter templates. MANTIS keeps the writer in charge of the prose | 2026-12-11 |
| Novlr | Free start, sprints, streaks, goal celebrations, focus/typewriter mode, rebuilt in 2026 | Writing sprints with a timer; goal celebrations | 2026-12-11 |
| Living Writer | Boards for chapters and story elements, "Stash" for cut passages, screenplays | A place for cut passages; boards view | 2026-12-11 |
| World Anvil | Worldbuilding wiki, now leaning into TTRPG campaign manager | Timelines; wiki-style World Bible links | 2026-12-11 |
| Ellipsus | Free collaborative drafts, comments, merges; "no generative AI, ever" | "AI off" switch per book (Next up) | 2026-12-11 |
| bibisco | Free desktop app, one-time upgrade, novel-structure tools, no AI | Character interview prompts; AI-off mode | 2026-12-11 |
| ProWritingAid | Grammar/style reports, planning tools, "Story Critique", community | Style report (overused words, pacing, dialogue tags) | 2026-12-11 |
| AutoCrit | Genre-aware analysis, "fully unlimited, no credit packs" | Compare a manuscript to genre norms; plain unlimited pricing message | 2026-12-11 |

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
- [x] Deadline goal (weekly release run, 2026-12-11): "Finish by" date on the Plan tab; Insights shows the words a day needed, warns when that's above the daily goal, and handles last day / passed date / finished. Migration 012 (`projects.deadline`) applied in Supabase on 2026-12-11. 7 tests.
- [x] Pictures are freed when a whole book is deleted from the Trash (by hand or after 30 days) and when an account is deleted. Pictures still saved in another book are kept.
- [x] Competitor review of 16 products (2026-12-11); four new items in Next up.
- Week of 2026-12-01: Vercel relinked after the repo moved to bmjsoftware; browser-side import and Word/EPUB export; daily caps on shared AI and pictures; paid plans show "Coming soon · Notify me"; privacy policy covers analytics and book art; italics and bold; book art (typeset covers, illustrations, Cloudflare provider, stored pictures); auto-refreshing summaries; save protection (retries, crash copy, two-device detection); Trash; relationship map; outline revision; improve-whole-chapter with changes view; automatic World Bible and continuity fixes; Knowledge Base; Insights.

## Weekly release
Each week: pick from "Next up", build and test, update this file, then one push with a clear summary. After the push, report the highlights to the BMJ Software session.
