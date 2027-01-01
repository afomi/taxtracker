# PLAN.md — TaxTracker

Entrypoint for this project. Start here.

**One-line:** A transparent, sourced inventory of U.S. taxes that traces money from
origination → collection → expenditure, and helps residents understand their total
tax burden and what they can do about it.

**Destination:** Every U.S. jurisdiction, every tax levied there, each one sourced.
A government charge for the privilege of doing business, registering a vehicle, parking, or crossing a bridge belongs in that inventory.
The record keeps the word the defining document uses, whether that word is tax, fee, license, or toll.
Jurisdictional keeps the jurisdiction (`jurisdictional_id` and `ocd_id`).
TaxTracker keeps the tax: the defining document, the collections document, and the expenditures document.
A place with no opened document is a gap.
The glossary at `/taxes/text/` is a wall of type names, not this inventory.

---

## Now

**Active: financial publications for Solano, Napa, Yolo, and Contra Costa (2026-12-30).**
The California Roster 2025 city list for those four counties, plus each county government, is in `_data/financial_publications/`.
A row records an ACFR or an adopted budget only when that page or file was opened on 2026-12-30.
An index link is not a reading of the revenue schedules.
A budget line is not a tax, and it does not become a tax record.
Wayback captures are labeled with their capture date.
A live page that was not opened stays unknown.
Run `npm run validate:publications`.
This register does not close a jurisdiction baseline.

**Coverage program (2026-12-02).**
The versioned [coverage definition](product-cycle/COVERAGE_DEFINITION.md) now distinguishes the nationwide government universe, unique operative levies, source-reconciled local baselines, financial evidence and freshness. [Baseline ledgers](_data/jurisdiction_coverage/) seed Vacaville/Solano without falsely closing their existing-charge inventories. Run `npm run assess:coverage -- --as-of YYYY-MM-DD` to validate and generate the next work queue; add `--write` to update the [assessment](research/coverage-assessment.md). National jurisdiction and levy denominators remain unknown. The [GatherEx integration proposal](product-cycle/GATHER_INTEGRATION.md) is grounded in the sibling codebase and does not activate workers or change that project.

The working method is [product-cycle/COVERAGE_STRATEGY.md](product-cycle/COVERAGE_STRATEGY.md): maintain a broad discovery queue, then reconcile bounded jurisdiction batches against official indexes and follow their money over subsequent reporting periods. Identification, legislation, collections, administration cost and expenditure coverage are measured independently. The plain-language scope is [product-cycle/THE_PATH.md](product-cycle/THE_PATH.md): theory, the letter of the tax, the offices that handle it, then allocation and spending. Legislative coverage and budget-document coverage stay separate counts.

The first [Solano November 2026 measure review](research/solano-2026-11-03.md) accounts for all 11 local measures in the official notice, correction and election index: nine tax/bond questions and two governance questions. Eight of nine revenue measures have complete defining instruments opened; eight have resolved certified outcomes. Winters Measure B still needs Yolo certification evidence, and Vacaville Measure V's opened county PDF omits the ordinance attachment. Benicia Measure Z won a majority but cannot operate because companion Measure Y failed. This is completeness against the named election indexes, not every charge in the county. The machine-readable register is `_data/coverage/solano-2026-11-03.json`; it does not promote failed or contingent proposals into active taxes.

Next concrete tasks: retrieve V's missing Exhibit A, establish B's full certification, confirm implementation dates for approved O/P/X, then obtain collector actuals and attributable costs as those periods are reported. Opened ACFR and adopted-budget dates are in the financial-publications register. A date that was not opened remains unknown. Keep the business-license administration and property-tax apportionment gaps below open. Twelve existing Vacaville/Solano records now have verified Jurisdictional identity joins.

**Thread: one place, three documents, a picture of the stack.**
Vacaville is the first place.
The method is [SOURCE_DOCUMENTS.md](SOURCE_DOCUMENTS.md) (also `/how-it-works/source-documents/`): every active tax gets a defining document, a collections document, and an expenditures document.
The sketch is `/places/vacaville/`.
A second sketch, `/taxes/layers/`, draws the taxes that apply in Vacaville as federal, state, local, and other layers around one object. The list annotates those layers.
The picture's next cut is a life experience: the moment a person meets the tax. See [design/life-experiences.md](design/life-experiences.md). Sales tax is a purchase of milk, coffee, or food. Property tax is a property transaction. One drawing can carry every tax that lands in that moment.
A typographic wall of the glossary types is at `/taxes/text/`.
It is a local preview, left out of the sitemap.
Stubs may appear there so the stack can be seen, with no rates and no dollars.
The inventory stays in `_data/taxes`, and a row enters it only after its defining document has been opened.
Same pass, next place, once Vacaville has been around the loop.

**Current pass: Vacaville business license and Solano County property tax (2026-11-22).**
Both records now expose five evidence fields: what a payer owes, what the opened law says the payer receives, actual collections, administration cost, and spending. Tax pages show Defined, Collected, and Spent document slots. Vacaville's 2024 ACFR reports $429,993 in business-license tax revenue for FY2023-24; the budget identifies it as General Fund revenue. General Fund expenditures are shown as pooled fund context, without attributing a share to the license tax. Administration cost and a payer benefit remain undocumented. Solano's opened ACFR schedules do not isolate the 1% levy, so its collections and spending fields remain empty. Next gaps, in order:

- [ ] **Revenue.** The inventory has 22 partial records; one now has sourced actual revenue (Vacaville business license, FY2023-24). The other 21 have no collected revenue amount. Find Solano's levy-specific apportionment schedules and Vacaville's license administration costs; broader financial totals and forecasts cannot fill those gaps.
- [ ] **Re-verify LA Measure ER.** News reports say it passed June 2, 2026 and took effect
  Oct 1, 2026; the record still says `proposed` pending an official source.
- [ ] **Fill authority URLs** still null: Denver lodger's tax, Colorado income tax, LA Measure H,
  Solano library tax (no `authority` at all).
- [ ] **Funding.** Enroll in GitHub Sponsors, then uncomment `donations.github_sponsors` in
  `_config.yml`. `.github/FUNDING.yml` is already in place.

**T1 trust fixes shipped (2026-10-02).** No demo records remain. Schema gained `data_status`
(required), `authority` (citation + URL pointer — canonical legal text is jurisdictional's),
and `jurisdiction.state_abbr`. `npm run build:data` rejects a status the record cannot support;
`validate:data` is now read-only. Badge on inventory + detail pages, defined at
`/how-it-works/#data-status`. Hero example and "last record update" render from real data.
Two fictional records were deleted (Solano public-safety sales tax, transit fare surcharge).
Not verified: the rendered pages — `_site/` is unreadable to the agent, so eyeball them.

**LA County sales-tax stack documented (2026-06-30, T1 progress).** Added the first
fully-sourced, real county records in `_data/taxes/county/los-angeles/`: **Measure ER**
(proposed 0.50% general sales tax for county health/Medi-Cal backfill, June 2, 2026
ballot, effective Oct 2026 → sunset 2031 — the "county Medi-Cal sales tax" question),
**Measure A** (active 0.50%, replaced Measure H Apr 1 2025, enabled by AB 1679 / RTC
7286.01), and **Measure H** (repealed 0.25%, 2017). Each carries legal-authority source
URLs (lacounty.gov board resolution/FAQ, leginfo AB 1679, CDTFA law guide), jurisdiction,
and the Board-adopted expenditure `funds[]` shares (sum to 1.0). Revenue left `null`
(estimates only so far — not collected figures). Note: ER's specific *state* enabling
statute (to exceed the RTC 7251.1 2% cap for a general tax) is not yet confirmed — flagged
in the record's notes as a known gap to close.

**Thread: T2 — Taxpayer receipt (in progress).**

Built `/receipt/` (`receipt.html`) as a prototype using **real Vacaville FY2025-26
General Fund data** (`_data/funds/vacaville/general-fund.json`). It shows an estimated
personal tax burden ("what you pay") and the itemized, sourced expenditure breakdown
("where it goes"), with all estimation assumptions disclosed in-page and a "what you can
do" footer (read the budget, see each tax, copy receipt). Verified it builds and renders
real data via `JEKYLL_ENV=production bundle exec jekyll build`.

Remaining on T2:
- [ ] Replace the placeholder estimation coefficients (property 1.1%, sales taxable-share
  28%, "other" 1.2% of income) with sourced/defensible figures, or label them more loudly.
- [ ] Add a real share-image (OG card) instead of copy-to-clipboard only — see `design/06`.
- [ ] Decide: generalize beyond Vacaville (jurisdiction picker) vs. keep one credible model.

**Build-setup cleanup (done 2026-06-18, raised by user):** migrated fully off the legacy
`jekyll-postcss` gem to the native Tailwind 4 pipeline. Removed the gem (Gemfile),
`postcss.config.js`, its `_config.yml` exclude, and orphaned npm deps
(`@tailwindcss/postcss`, `autoprefixer`, `cssnano`, `postcss` — 71 packages pruned). CSS is
now compiled solely by the existing `_plugins/tailwind_build.rb` hook (Tailwind 4 CLI), so
`bundle exec jekyll build` / `jekyll serve` work standalone — no PostCSS dev server, no
`JEKYLL_ENV=production` workaround. Verified with a clean from-scratch build. See
`project_build_css_pipeline` memory.

---

**Original framing — Close the credibility → synthesis → agency gap.**

General user feedback surfaced one structural gap three ways:

1. *"Is this real data or notional?"* — **credibility / provenance** gap.
2. *"What's the total impact — is there a taxpayer receipt?"* — **synthesis** gap.
3. *"Okay, but what can I do about it?"* — **agency / action** gap.

When this was written the site asserted a promise ("trace every dollar to Vendor #8312,
$2.8M FY24") that the data didn't pay off: 14 tax records, 12 of them demo. That is now
fixed (see Now); the remaining distance is revenue.

Working order (each unblocks the next emotionally: trust → understand → act):

- [x] **T1 — Trust fixes (ship first).** Replace the fabricated hero/README example with
  real data (Vacaville lodging or Denver STR). Add `data_status` (verified | partial |
  demo | needs_source) to `schema/tax.schema.json`; render a visible badge on inventory
  rows and detail pages. Tie the "Updated: Monthly" hero badge to real `updated_at`.
- [x] **T2 — Taxpayer receipt (flagship).** `/receipt` page built with real Vacaville
  FY2025-26 General Fund data — inputs → itemized receipt → where it goes → what you can
  do. Modeled one jurisdiction credibly; assumptions disclosed. (Refinements above in Now.)
- [ ] **T3 — Civic-action layer.** Per-tax: enacting measure/ordinance, sunset/renewal
  date, next budget hearing + public-comment link, responsible agency contact, share-the-
  receipt. Turns understanding into a lever.

Visual/communication support for all three: see `design/` image-prompt docs (T0, below).

- [ ] **T0 — Supporting visuals.** Generate hero + explanatory images from the prompt
  docs in `design/`. Replaces the fabricated-data hero and the abstract blob.

## Source of truth for tasks

Product artifacts live in **`product-cycle/`** and remain authoritative for personas,
user stories, data model, and backlog:

- `product-cycle/PERSONAS.md` — civic_researcher, data_contributor, policy_analyst.
- `product-cycle/USER_STORIES.md`, `product-cycle/BACKLOG.md` — story-level tracking.
- `product-cycle/DATA_MODEL.md`, `product-cycle/CONCEPT_INVENTORY.md` — schema/concepts.

This PLAN.md adds the **current strategic thread (Now)** above that backlog and maps it
to personas:

| Thread | Primary persona | Backlog tie-in |
|--------|-----------------|----------------|
| T1 Trust/provenance | civic_researcher | sharpens US-01/US-02 |
| T2 Taxpayer receipt | civic_researcher | extends US-06 (flows) |
| T3 Civic action | civic_researcher | new |
| (later) Export/API | policy_analyst | US-07/US-08 |

## Design rationale (why this order)

The IA should follow the emotional arc **Understand → Trust → Act**, not the data model.
For a transparency project, openly labeling Demo/Verified/Partial and stating assumptions
is not a weakness to hide — it *is* the brand. The one thing to fix regardless of
sequencing: never illustrate a transparency product with invented numbers (the hero's
"Vendor #8312 / $2.8M FY24" and the same line in `README.md`).

## Reference (search when relevant)

- `.claude/skills/gather-tax/SKILL.md` — how a record is gathered; `CONTRIBUTING.md` mirrors it.
- `FUND_EXTRACTION.md` — parsing government budget PDFs into fund/expenditure data.
- `_data/funds/` — real expenditure shares (Solano, Vacaville) — the back half of T2.
- `design/` — image-generation prompt docs for supporting visuals.
- Memory: `project_pdf_parsing.md`, `reference_budget_sources.md`.
