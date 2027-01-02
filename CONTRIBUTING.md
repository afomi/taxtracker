## Add or update a tax

Every record answers three questions, each from an official source:

1. **Legal authority** — what law imposes the tax? (`authority`)
2. **Levy and collection** — on what, at what rate, collected by whom? (`rates`, `agency`, `notes`)
3. **Amount** — how much revenue did it raise, and in which fiscal year? (`revenue`, `revenue_year`)

If you cannot source a value, leave it `null`. Never estimate.

### Steps

1. Pick a folder under `_data/taxes/<level>/<jurisdiction>/` (levels: `federal`, `state`, `county`, `city`, `special`).
2. Copy `_data/taxes/_TEMPLATE.json` and fill it in.
3. Set `data_status`:
   - `verified` — all three answers present and linked to official sources.
   - `partial` — every source is linked, but an answer is missing (usually revenue).
   - `needs_source` — a real tax with no official source linked yet.
4. Run `npm run build:data`. It validates, sorts keys, and rejects a status the record cannot support.
5. Open a PR.

### With Claude Code

Run `/gather-tax "<jurisdiction>" "<tax>"`. The skill in `.claude/skills/gather-tax/` follows the same rules.

### No PR? File an issue
Use the “New tax” issue template; maintainers will convert it to JSON.

## Review an election batch

Follow [the coverage strategy](product-cycle/COVERAGE_STRATEGY.md) and use the [Solano November 2026 review](research/solano-2026-11-03.md) as the first example. Election research belongs in `_data/coverage/`, separately from active tax records. Account for every measure in a declared official index, including excluded governance questions, failed proposals, amendments, renewals and bonds. Record corrections and cross-county result limits.

Open the complete legal instrument and its attachments. Keep ballot approval separate from legal operation, and retain dependencies between measures. Actual collections, administration costs and expenditures need their own period, scope and sources; an election revenue estimate cannot fill them. Verify jurisdiction identities through Jurisdictional before supplying `jurisdictional_id` or `ocd_id`.

Run `npm run build:coverage` to validate and regenerate the Markdown report and JSON download. Run `npm run validate:coverage` for a read-only check, and `node scripts/check-election-coverage.cjs` to exercise the validation guards. Commit the source register and its generated files together. CI checks both tax and election data before deployment.

A useful correction identifies the measure, disputed field, exact document/page, and proposed value. A missing document or known failed search is useful evidence too; record it without inventing a value or publication date. Contacting an outside organization requires explicit authorization.

## Reconcile a government baseline

Start with [the coverage definition](product-cycle/COVERAGE_DEFINITION.md), then run `npm run assess:coverage -- --as-of YYYY-MM-DD`. Work from a bounded task in its output; record source-family scope, candidate dispositions and blockers in `_data/jurisdiction_coverage/`. A linked tax record is only a candidate until its classification and levy identity are reviewed. Exclusions and empty assessments require evidence. `source_reconciled` requires every official source family accounted for, every existing government record reconciled, stable identity, distinct reviewers, a checked-through date and a due-review date under the 90-day operating policy.

Run `npm run validate:baselines` and `node scripts/check-jurisdiction-coverage.cjs`, then regenerate the dated assessment with `npm run assess:coverage -- --as-of YYYY-MM-DD --write`. Financial publications for a county batch live in `_data/financial_publications/` and are checked with `npm run validate:publications`. An ACFR or adopted-budget row is recorded only after that page or file is opened. The register does not close a baseline. Commit the ledger and assessment diff together. An overdue review is reported as noncurrent; it cannot preserve a fresh completeness claim. Current source retention and the proposed GatherEx exchange are documented in [GATHER_INTEGRATION.md](product-cycle/GATHER_INTEGRATION.md).
