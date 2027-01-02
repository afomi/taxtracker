# What 100% coverage means

Working definition **0.1**, adopted for research on December 2, 2026. Changes to scope or counting rules require a new version and reassessment; they must not silently improve a percentage. This operationalizes the [coverage strategy](COVERAGE_STRATEGY.md).

## The claim must name its universe and time

The destination is every in-scope US imposing government and every levy in force there at a stated date, with separately measured legal and financial evidence. At adoption on December 2, 2026, TaxTracker has **no established nationwide denominator and no completed jurisdiction baseline**. Current status is computed by the assessment command below. The 11/11 Solano election result is coverage of that election's declared local measure list only.

A coverage assertion must include its definition version, geographical scope, government-universe edition, levy class, as-of date, fiscal period where relevant, source editions and review boundaries, numerator, denominator, reviewer and unresolved gaps. If a denominator is unknown, publish **unknown**, not 0%, 100%, or a percentage of our existing rows.

## 1. Every jurisdiction

Count governments and legally distinct imposing authorities, not every geographic polygon. Scope includes the federal government; states and DC; territorial and tribal governments; counties, municipalities, governing townships, independent school and special districts; and dependent or subgovernment authorities where an instrument gives them a distinct levy. Document the parent relationship so the same government is not counted twice. These are intended scope, not a claim that we have enumerated them.

Jurisdictional owns canonical identity, boundaries, government relationships and validity dates. Reconcile its dated government registry against Census government-unit listings, official state/local district registers, formation/dissolution records, and tribal/territorial sources. The [Census government-unit listings](https://www.census.gov/programs-surveys/gus/data/orgpublicusefiles.html) and [Government Units Survey methodology](https://www.census.gov/programs-surveys/gus/about.html) are useful external checks, not a substitute for that wider scope or current amendments.

Statistical places, election districts and advisory bodies do not become separate imposing governments simply because a boundary exists. An unresolved authority stays unresolved. A government without taxing power or with no levy in force remains in the jurisdiction register, supported by a sourced negative assessment; it must not disappear from the denominator.

Measure separately:

- **Identity coverage:** in-scope governments matched to stable, verified identities / the dated government universe.
- **Baseline coverage:** governments with a current source-reconciled assessment, including supported empty assessments / the same universe.
- **Geographic applicability:** whether the payer's location can be mapped to the relevant imposing authorities. This is independent of having named those authorities.

The national government universe is not yet established. Counts for the small set currently represented in TaxTracker are workload counts, not national jurisdiction coverage.

## 2. Every tax levied

The countable unit is a **levy instance**: an imposing authority's legally distinct charge, in its applicable territory, with a documented instrument and time history. Keep a reusable statutory regime separate from the local instances it enables. Preserve imposing authority, territorial scope, collector, administrator and recipient as separate roles. A county collecting for a school district does not create another copy of the district's levy.

- A schedule of rates, brackets, exemptions or payer classes under the same levy is not several taxes.
- A renewal, rate change or base expansion is an event in the existing levy history unless the instrument actually creates a distinct additional charge.
- Combined sales-tax rates and bills are context. Resolve their components before counting levies; a bill line, fund name or revenue-account line is a candidate, not automatically a distinct levy.
- A bond authorization, issuance, debt-service levy and expenditure of proceeds are distinct events. Authorization alone is neither collected tax nor spending.
- Proposals, failed measures, enacted future changes, operative levies, suspended charges, repeals and expirations remain distinct. Only levies legally in force at the stated date enter the operative-levy denominator.
- Preserve recurring levies with zero actual receipts. Record zero only with a supporting report; null means unknown.

Maintain two explicit lanes: **taxes** and **other government charges** (fees, assessments, tolls, mandatory contributions and utility charges). Retain the law's terminology as well as the research classification. Contested classification stays open. Do not claim all-charge coverage from tax coverage or silently discard charges that a financial-statistics taxonomy excludes. For example, [Census finance classifications](https://www2.census.gov/programs-surveys/govs/about/classfull.pdf) distinguish taxes, assessments, charges and insurance contributions; those distinctions help reconciliation but do not define away the product's wider charge scope.

The existing tax JSON files are records, not yet an audited count of unique operative levies. Some contain combined-rate context. None of the national tax percentages can be derived by treating those rows as the complete tax universe.

## 3. Establish a jurisdiction baseline

Every baseline declares the applicable official source families below, including the edition, coverage window, pages or sections reviewed, and a reason with evidence for any inapplicable family:

1. Governing/enabling instruments and delegated taxing authority.
2. Current tax code and its complete relevant index.
3. Uncodified ordinances and resolutions through the target date.
4. Fee schedules, assessments and other charge indexes, classified into the appropriate lane.
5. Parcel-roll, tax-rate-area, voter-debt and direct-charge schedules.
6. Actual revenue-account schedules, including miscellaneous tax and license lines.
7. Collector/administrator levy registers, remittance lists and apportionments.
8. Elections, legislation, amendments, implementation notices, sunsets and repeals since the preceding baseline.
9. An independent cross-check, such as another official register or a finance-office inventory. A budget compiled from the same ledger is not independent merely because it is another PDF.

Reconcile every candidate across the sources. Link it to an existing levy, open a new candidate, or exclude it with a reason and evidence. Every positive tax/assessment/mandatory-charge revenue line and every tax-bill component should have an explanation; every operative levy should have a collector/reporting path or an explicit missing-report gap. Differences between source lists are research tasks. Agreement between lists is corroboration, not proof that no undiscovered charge exists.

The status **source_reconciled** means all required families were reviewed or supported as inapplicable, all candidates were resolved and evidenced, stable government identity is known, no declared blocking gaps remain, and a second reviewer checked the assessment. It must name the reviewed source universe and date. It does **not** mean that an unknown worldwide denominator has been proved complete. A reviewed empty baseline also needs an explicit, sourced explanation of no levies; absence of rows is insufficient.

The initial machine-readable baselines are Vacaville and Solano County in `_data/jurisdiction_coverage/`. They are deliberately unfinished. Existing record links seed candidate reconciliation; they do not retroactively attest that the whole code, roll or revenue schedule was reviewed.

## 4. Every evidence stage has its own denominator

| Dimension | Required evidence | Denominator |
| --- | --- | --- |
| Identification | Source-reconciled levy instances and explicit exclusions | A declared, reconciled baseline; otherwise unknown |
| Legal definition | Complete operative instrument, authority, base, liability, territory, rate/formula and time conditions | Identified operative levies in that scope |
| Collections | Attributable actual amount, period, currency, accounting basis and precise source | Applicable levy-period pairs; pending publications shown separately |
| Administration cost | Attributable actual cost with the same scope and period discipline | Applicable levy-period pairs |
| Money destination | Documented allocations, recipients and transfers | Applicable levy-period pairs, without counting transfers twice |
| Actual expenditure | Supported use of the receipts, with scoped accounting lineage | Applicable levy-period pairs; pooled-fund context counted separately |
| Freshness | Sources checked through a stated date and changes reconciled | All assertions subject to the review policy |

Legal earmarks, budget appropriations, forecasts, accounting revenue, cash receipts, transfers and actual spending are distinct. A General Fund total cannot prove expenditure of one tax. Record **attribution stops at pooled fund** when that is the supported boundary. The source may not expose tax-specific spending even after a thorough search; report that limitation rather than inventing colored dollars or declaring the search unfinished forever.

## 5. Detect gaps and repeat the cycle

`npm run assess:coverage -- --as-of YYYY-MM-DD` validates the baseline ledgers and prints a deterministic assessment and ordered work queue. Add `--write` to save `research/coverage-assessment.json` and `.md` for review. `npm run validate:baselines` is read-only and enforces closure requirements; CI runs it and the semantic guard checks.

For each cycle:

1. Refresh the dated government/source registers; retain additions, mergers, dissolutions and unresolved joins.
2. Take the next bounded government/source-family task. GatherEx retrieves the source edition; unavailable sources become blocked tasks with reasons.
3. Preserve the source and review its actual content and attachments. Write each new candidate, comparison and exclusion into the ledger with provenance.
4. Reconcile the legal record, collector and financial lines. Separate newly discovered levies from changes to existing ones.
5. Have a second reviewer challenge identity, scope, source completeness and financial attribution. Validate, regenerate reports, review the diff, and publish.
6. Record what the run covered, its remaining gaps and next review date. The next cycle starts from that ledger, not from a fresh untracked search.

Freshness policy v0.1 uses an explicit 90-day baseline review interval as a project operating policy. It is not a statutory reporting deadline. New source changes, a newly discovered candidate, unresolved conflicts or a boundary change reopen an assessment earlier. An overdue assessment no longer counts as current. Publication due dates remain unknown unless separately sourced. A checksum change queues review; it does not by itself prove a levy changed.

Run broad discovery periodically while completing local baselines in depth. Compare source inventories across independent channels to surface omissions. Do not estimate a national denominator from capture/recapture overlap without defensible independence assumptions. No unattended schedule is created by these commands.

## 6. Collaboration with GatherEx

The read-only review of `~/workspace/gather_ex` found finance/catalog/plan discovery, meeting attachments, captures, checksums, source rotation and shared-work interfaces already implemented. Tax extraction and tax-baseline completion rules are not implemented there. Its financial PDF pulls currently use temporary files, and completed local pull rows are pruned; a hash or successful pull is not proof of durable archived bytes. The declared data-asset pattern calls for immutable raw inputs and validated run receipts, but explicitly identifies missing generic receipts.

Use Jurisdictional for identity and shared source/work registries; GatherEx for acquisition, source retention and extraction candidates; TaxTracker for levy identity, baseline reconciliation, evidence validation and published assertions. The proposed exchange contract and source-code references are in [GATHER_INTEGRATION.md](GATHER_INTEGRATION.md). That contract is a next implementation step, not a deployed integration. No GatherEx code or runtime configuration is changed by this definition.
