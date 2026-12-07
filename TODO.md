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
- [ ] After the Monday deploy: run the billing self-test (signed in as admin in Chrome: `await fetch("/api/stripe/selftest",{method:"POST"}).then(r=>r.json())`) and confirm every step is ok.
- [ ] Confirm Vercel Web Analytics is collecting after the Monday deploy (it was enabled on the free Hobby option on 2026-12-07; the script at /08cc3b5cd800c2e8/script.js returned 404 before a fresh deploy).
- [ ] Billing before launch (BMJ): "Manage billing" link for subscribers on the pricing page; welcome/receipt email via a free sender (after the free SMTP item). Stripe sandbox webhook "mantis-production" now exists (created by BMJ).
- [ ] Test live: browser-side import (Word, PDF, EPUB) and Word/EPUB export, including cover and illustrations.
- [ ] Book art: test covers + illustrations once Cloudflare is on; confirm no watermark and the daily cap message.
- [ ] Deadline goal: "finish by <date>" on the Plan tab; Insights shows words per day needed (needs a `projects.deadline` column).
- [ ] Beta-reader share links: read-only link to chosen chapters, readers leave comments (Reedsy/Novlr parity).
- [ ] Delete stored pictures from the book-art bucket when an illustration or cover is deleted.
- [ ] Check Netlify's official function limits (docs, not blogs) for the free bridge host; report to BMJ.
- [ ] Mobile pass on the workspace (editor, AI panel, tabs) at phone width; make the dev preview work without database keys.
- [ ] Remove the leftover test books ("QA Test Book", "The Salt Orchard") from the admin account — ask the owner first.

## From the audit (2026-12-06)
- [ ] HIGH — Email sending: Supabase's built-in sender only allows a few emails an hour, so sign-up confirmations and password resets will fail once real people arrive. Set up a free SMTP sender (Resend free 3,000/month or Brevo free 300/day) in Supabase → Auth → SMTP. Owner pastes the SMTP password/key.
- [ ] Bot protection on sign-up: Cloudflare Turnstile (free) through Supabase Auth's captcha setting.
- [x] Content-Security-Policy added in Report-Only mode (logs, doesn't block), plus HSTS.
- [ ] After the Monday deploy: open the live app with the console open (Projects, Write with AI, Import, Export, Art, Settings → Upgrade). If there are no CSP violation messages, set CSP_ENFORCE = true in web/next.config.ts.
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
- Week of 2026-12-01: Vercel relinked after the repo moved to bmjsoftware; browser-side import and Word/EPUB export; daily caps on shared AI and pictures; paid plans show "Coming soon · Notify me"; privacy policy covers analytics and book art; italics and bold; book art (typeset covers, illustrations, Cloudflare provider, stored pictures); auto-refreshing summaries; save protection (retries, crash copy, two-device detection); Trash; relationship map; outline revision; improve-whole-chapter with changes view; automatic World Bible and continuity fixes; Knowledge Base; Insights.

## Weekly release
Each week: pick from "Next up", build and test, update this file, then one push with a clear summary. After the push, report the highlights to the BMJ Software session.
