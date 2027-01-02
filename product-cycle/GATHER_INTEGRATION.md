# Gather integration contract proposal

Reviewed December 2, 2026 against `~/workspace/gather_ex`, commit `c71ea85f159331781f3fe1c47f2a349601a51543`. This document proposes an integration; it does not activate workers, register sources, submit contributions or schedule unattended work.

The immediate target is a reproducible baseline for the governments serving Vacaville, followed by the same process for another bounded jurisdiction. An assertion that specified source indexes have been reconciled is evidence of that review. It is not proof that every tax in the country has been identified.

## Responsibilities

| Project | Owns |
| --- | --- |
| Jurisdictional | Government identity, relationships and boundaries; distinction between a government and a statistical geography; registered official sources and shared work coordination |
| GatherEx | Source retrieval, document discovery, retained source editions, change detection, candidate extraction and validation receipts |
| TaxTracker | Charge identity and inclusion policy; imposing/collecting/receiving roles; legal lifecycle; reconciliation of the source universe; collection/cost/expenditure claims; coverage assertions and public exports |

Source availability, successful fetching, valid JSON and tax completeness are separate results. A source fetched successfully can omit an attachment; a valid extracted record can still contain an attribution error. Human or independent evidence review remains a promotion gate.

## What already exists

The inspected [GatherEx worker protocol](https://github.com/jurisdictional/gather/blob/c71ea85f159331781f3fe1c47f2a349601a51543/lib/gather_ex/jurisdictional.ex) exposes `claim_document_sources`, `submit_document_pull`, `list_coverage_gaps`, `claim_work` and `release_work` through its Jurisdictional MCP adapter. Claims are work coordination, not evidence that a tax or a jurisdiction has been completed.

[Document pulls](https://github.com/jurisdictional/gather/blob/c71ea85f159331781f3fe1c47f2a349601a51543/lib/gather_ex/documents.ex) currently accept `finance`, `plan` and `catalog` sources. They retain pending submissions for retry and rotate previously unread or old links. The pull records the file URL, discovery page, retrieval time, media type, byte count and SHA-256; rules classify budgets and financial reports without extracting individual charge amounts.

The documented `/api/fetch` contract returns cached HTML or text-layer PDF text, including retrieval time and final URL; PDFs carry a hash. It does not perform OCR. `/api/sites/latest` returns the latest finished capture for a host and does not itself enqueue a new capture. Meeting adapters provide agenda items and attachments, a useful discovery channel for ordinances and fee changes. None of these interfaces is a tax-coverage API.

The existing `/attention` model reports operational problems with a reason and next action. Reuse this presentation for missing sources, blocked retrieval, incomplete attachments, stale reviews and conflicting evidence. Operational health and research completeness must remain separate counters.

## Durable source assets

Follow GatherEx's [data-asset pattern](https://github.com/jurisdictional/gather/blob/c71ea85f159331781f3fe1c47f2a349601a51543/DATA_ASSET_PATTERN.md): declare an asset first, archive raw input, parse without network access, validate, then write a successful run receipt last.

There is an implementation gap to close. The inspected financial [pull implementation](https://github.com/jurisdictional/gather/blob/c71ea85f159331781f3fe1c47f2a349601a51543/lib/gather_ex/documents/pull.ex) downloads to a temporary directory and removes that directory after processing. Completed document-pull rows are pruned after 14 days. Browser captures store artifacts separately, but this does not establish permanent archiving of financial PDF bytes. A hash alone cannot restore a disappeared document.

For a tax-source asset, require:

- A stable declaration: asset ID, government identity, source kind, source/index URL, covered geography and period, expected contents, and parser/schema version.
- An immutable raw edition: requested and final URLs, exact response bytes, retrieval timestamp, content type, byte count and hash. Store failures separately; an error page is not a successful edition of the requested law.
- Derived output traceable to that edition, including pages/sections and the extraction method. Scanned or unreadable pages remain explicit gaps until reviewed by an appropriate method.
- A validated receipt: declaration ID, raw-edition locator/hash, parser and schema versions, derived-output hashes, validation result, and review state. A no-change fetch records a successful recheck against the existing edition rather than manufacturing a new document version.
- Retention and access rules sufficient to reproduce published claims. A receipt must not point only to temporary files or credentials-bearing URLs.

## Candidate exchange envelope

The proposed handoff is a candidate, not an automatic active tax record. A reusable envelope should carry these fields; a JSON schema and transport remain to be implemented.

| Group | Required information |
| --- | --- |
| Identity | Candidate ID; verified `jurisdictional_id` and `ocd_id` where available; unresolved identity reason otherwise; imposing, collecting and receiving entities kept distinct |
| Evidence | Source asset/edition ID, source and final URLs, hash, retrieval timestamp, precise pages/sections, and attachment-completeness state |
| Extraction | Parser/extractor version, schema version, extraction method and review status |
| Claim | Stated name, legal citation, taxable base/payer, geographic reach, rate/formula, exclusions and government roles; each claim points to its supporting passage |
| Time | Separately stated proposal, adoption, certification, legal-effective, operative, expiry and reporting-period dates; unknown dates are null with a reason |
| Lifecycle | Proposed, rejected, enacted-awaiting-operation, operative, expired, repealed or unresolved; dependencies and conflicting evidence retained |
| Money | Actual versus forecast/budget/authorization; amount, currency, period, accounting basis, charge/fund/broader scope and source; missing amounts remain null |
| Reconciliation | Source-index item ID, duplicate/relationship candidates, inclusion or exclusion decision with reason, and unresolved questions |

A combined billing rate is not a new charge. A tax-base expansion is not automatically a second levy. A general revenue total cannot be attached to several candidate taxes as their individual collections. Bond authorization, bond issuance, debt-service levy and expenditure of proceeds remain distinct claims.

## Source kinds and task contracts still needed

The current finance/plan/catalog worker needs a defined extension or another explicit job for tax-code indexes, ordinances/resolutions, fee schedules, assessment rolls/engineer reports, election notices/results, state enactments and collector revenue accounts. Do not pass those through the finance classifier and assume the result is complete.

Proposed task types are `establish_charge_baseline`, `reconcile_index_items`, `resolve_legal_attachment`, `confirm_operative_date`, `extract_actual_collections`, `attribute_administration_cost`, `trace_fund_transfer` and `review_coverage_assertion`. These names are proposals, not existing Jurisdictional MCP operations.

Each task should identify its jurisdiction, bounded question, source edition(s), output schema, completion test, owner/reviewers and next action. Suggested research states are `queued`, `in_progress`, `needs_review`, `complete`, `blocked_source`, `conflicting_evidence` and `not_applicable`. Keep the existing worker lease/submission states separate from these research states: an accepted worker submission does not by itself mean a coverage assertion is complete.

Record `last_checked_at` and an internal `next_review_at` for maintenance. Store an official `publication_due_at` separately, and only when a source establishes it. A chosen monthly review is not evidence that a government must publish a report that month. Do not start a competing lease system while GatherEx's own due-list/lease coordination decision remains open in its plan.

## First integration acceptance test

1. Declare the baseline source set and covered period for Vacaville/Solano, including known missing source families.
2. Retain at least one edition of each opened source and all material attachments; fail the completeness gate when an attachment is absent.
3. Reconcile every source-index item to a distinct charge, a documented exclusion/duplicate, or an unresolved candidate. Match legal candidates against revenue-account and parcel-charge evidence to find unmatched items in either direction.
4. Produce independently reviewable candidates and a source-bounded coverage assertion with open gaps, rather than promoting a valid extraction automatically.
5. Re-run against unchanged raw editions without network access, then retrieve a later edition and identify changes requiring review.
6. Verify that source failures, unresolved candidates, stale checks and missing financial evidence prevent stronger claims without erasing already supported facts.

The contract succeeds when the same source editions reproduce the same reviewed baseline and every unresolved item has an actionable gap. Broader jurisdiction coverage follows by repeating that process against a dated government universe; countrywide completeness is not inferred from the first successful batch.
