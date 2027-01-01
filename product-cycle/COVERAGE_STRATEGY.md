# Coverage strategy

Working direction adopted December 2, 2026. This is a research and maintenance plan; it does not assert that nationwide coverage or recurring automation already exists.

The executable working definition is [COVERAGE_DEFINITION.md](COVERAGE_DEFINITION.md). The baseline ledgers in `_data/jurisdiction_coverage/` and `npm run assess:coverage -- --as-of YYYY-MM-DD` turn it into dated, reproducible work. The initial [assessment](../research/coverage-assessment.md) reports unknown national denominators and explicit local gaps; election completeness does not imply jurisdiction-baseline completeness.

TaxTracker should become a dependable, reusable index of government charges, their legal history, collections, administration costs, and documented use. Official instruments remain the legal authority. Jurisdictional identifies the government; TaxTracker identifies the charge. Unknown stays unknown.

This extends [PLAN.md](../PLAN.md), [the document-finding method](../SOURCE_DOCUMENTS.md), and [the data model](DATA_MODEL.md). The plain-language path from the idea of a tax, through the statute and the offices, to the budget is [THE_PATH.md](THE_PATH.md). The near-term work is evidence collection and reconciliation. New diagrams, receipts, and national comparison interfaces follow that evidence.

## Work at two scales

Maintain a broad discovery queue for elections, state legislation, revenue-agency notices, and local ordinances. A discovered candidate is not yet a sourced inventory record. Preserve its discovery source, review status, and next action without advertising it as an active charge.

Complete bounded jurisdiction batches in depth. Start with the governments serving Vacaville and the November 3, 2026 revenue measures appearing on Solano County ballots. For each covered jurisdiction, establish the existing baseline as well as incoming changes: new measures alone cannot identify all charges already in force.

The baseline pass checks the municipal or district code, ordinances and resolutions, current fee schedules, county tax-rate-area books and direct-charge narratives, revenue-account schedules, and relevant state enabling law. Record the indexes checked, the covered period, and anything not reviewed. Expand to another place after the current batch has a reconciled inventory and an explicit queue of financial gaps.

## Sources and their jobs

| Source | Use | Limit |
| --- | --- | --- |
| [NCSL statewide ballot measures](https://www.ncsl.org/elections-and-campaigns/statewide-ballot-measures-database) | Discover state measures by election, subject, and outcome | Does not establish complete local coverage; verify the official text and result |
| [CaliforniaCityFinance November 2026 report](https://californiacityfinance.com/Votes2611prelim.pdf) | Cross-check California local revenue candidates, including bonds and renewals | This edition is preliminary; not every listed item creates a new tax |
| [Solano election index](https://www.solanocounty.gov/government/registrar-voters/current-election-information) | Official measure resolutions, full text, analyses, and election documents | The ballot question and impartial analysis do not replace the operative instrument |
| [Solano certified November 2026 results](https://content.solanocounty.gov/sites/default/files/2026-12/Official_Election_Results_with_Certificate_of_Results.pdf) | Establish the county's certified vote totals | For a jurisdiction crossing county boundaries, reconcile the complete jurisdiction-wide result before deciding the outcome |
| [California Elections Data Archive](https://www.sos.ca.gov/elections/county-city-school-district-ballot-measure-election-results) | Later completeness check of local elections | Annual reports cover the preceding year; not an immediate election feed |
| [Open States bulk data](https://open.pluralpolicy.com/data/) and [LegiScan datasets](https://legiscan.com/datasets) | Discover state bills, versions, votes, and action histories | Aggregated legislative data is a lead; verify enactment and operative provisions on the official legislature's site; retain attribution and license requirements |
| Official legislature, code publisher, clerk, and revenue agency | Establish adopted text, amendments, operative dates, rates, implementation, and administration | Passage, enactment, and collection start can occur on different dates |
| [CDTFA change notices](https://cdtfa.ca.gov/taxes-and-fees/explanationoftaxratechanges.htm) | Confirm California district-tax changes and operative dates | Limited to the taxes administered there; a combined rate is not one levy |
| Official collection reports, auditor apportionments, ledgers, ACFRs, and expenditure reports | Establish actual collections, distributions, administration cost, and spending for a named period | Budgets, projections, balances, and custodial distributions cannot substitute for each other |

The linked election and discovery sources were opened during the December 1, 2026 research pass. Recheck them when working a batch; preserve the exact edition and retrieval date because live links can change.

## Maintain the history of each charge

Record events with their source rather than replacing history with today's description. A proposal may fail; an enacted law may be awaiting its operative date; an operative charge may have no published collections yet. Preserve those distinctions.

For every change, classify whether it creates a charge, changes a rate or taxable base, renews or extends a charge, repeals one, changes an exemption, reallocates revenue, or authorizes debt. One bill can affect several charges. A tax-base expansion, such as the California digital-products change, should not be counted as an extra tax stacked on the existing levy.

The evidence chain is:

1. Identify the imposing government, territorial scope, payer or taxable event, collector, and receiving government or fund. Resolve `jurisdictional_id` and `ocd_id` from Jurisdictional; do not invent identifiers or join solely on names.
2. Open the adopted law, ordinance, or measure. Record precise sections and amendments, enactment and operative dates, expiry or renewal conditions, and any unresolved contingency.
3. Verify the outcome where an election or other approval is required. Retain defeated and withdrawn candidates in the discovery history without treating them as operative charges.
4. Attach actual collection amounts with period, unit, accounting basis, geographic scope, and exact page or table. Keep the charge's rate separate from its revenue and from combined billing rates.
5. Find the attributable administration cost. A whole department budget, administrative-fee revenue, or statutory cost allowance does not establish actual cost.
6. Follow documented allocations, intergovernmental transfers, receiving funds, and actual expenditures. Identify the next report expected and the question it must answer. A report due date is unknown until an official schedule supports it.

Keep the defining, collected, and spent slots independent. Archive or fingerprint source documents where practical, record review dates, and retain corrections and conflicting evidence. Avoid collecting personal taxpayer information when public aggregate documents answer the question.

## Measure coverage honestly

Publish a denominator and scope before publishing a percentage. For an election batch, the denominator is the reconciled official list of in-scope measures. For a jurisdiction's active charges, it is the baseline established from the recorded source indexes, with the limits of that search disclosed. A list assembled from our own existing records cannot prove identification completeness.

| Dimension | Count separately |
| --- | --- |
| Identification | Candidates reconciled against the declared source universe; unmatched and unreviewed items remain visible |
| Legal sourcing | Charges with opened operative authority, scope, and applicable dates |
| Collections | Charges with attributable actual revenue for the specified period |
| Administration cost | Charges with attributable actual cost for the specified period |
| Expenditure tracing | Charges with supported destinations and actual use; distinguish charge, pooled-fund, and broader context |
| Freshness | Last review, sources checked through date, expected updates, and overdue reviews |

Show counts as well as percentages. Separate failed proposals, enacted future changes, operative charges, and charges for which financial reports are not yet available. Do not average these dimensions into one reassuring completeness score.

## Follow colored money to the supported boundary

Distinguish the legal restriction on a dollar from its accounting path and its eventual expenditure. A dedicated tax, transfer, grant, or bond fund may support a documented path to a program or payment. Each edge needs a source, period, and amount or stated allocation rule. Distinguish a bond authorization, debt issuance, debt-service tax, and spending of bond proceeds.

When revenue enters a pooled General Fund, show that boundary. Fund expenditures provide context; they do not prove that a particular tax paid a proportional share of each service. Keep legal earmarks, budget appropriations, forecasts, cash collections, accounting revenue, transfers, fund balances, and actual expenditures distinct. Reconcile transfers so sending and receiving entries are not counted as two separate collections or two final expenditures. Leave unexplained differences visible.

## Repeat the work and collaborate

Use a proposed weekly cycle: review source changes, reconcile one bounded batch, verify records against primary documents, request a second review, validate and publish, then update the gap queue. Use a monthly review to reconcile newly published financial reports, revisit operative dates and sunsets, audit coverage denominators, and improve one recurring bottleneck. This describes a cadence to operate; it does not schedule an unattended job.

Assign one owner and a bounded question to each research task. Ask a second researcher to challenge identity, scope, dates, and financial attribution before promotion. Route jurisdiction identity and source corrections to Jurisdictional; contribute legislative-data corrections upstream where appropriate. Make review requests to finance staff and local researchers specific: document, page, disputed field, proposed correction, and evidence needed. Prepare those packets before requesting authorization to contact anyone. Do not send outreach merely because a collaboration opportunity exists.

Increase throughput by reusing shared document metadata, publishing reusable exports, recording negative searches, and assigning the next task from the largest evidenced gap. Do not maximize row count by copying one broad financial total into several charges.

## First batch: Solano, November 3, 2026

Reconcile the official notice of measures, subsequent corrections, election index, and certified results. Review every listed local measure before marking any as outside the revenue scope. Retain failed revenue measures, renewals, bonds, and measures of cross-county jurisdictions. Do not infer a jurisdiction-wide result from only Solano's share of a vote.

For each in-scope measure, deliver one research row containing the election and measure identifier, jurisdiction identity, change classification, full operative text and precise citation, approval requirement, certified outcome and its geographic scope, enactment and operative dates, expiry, affected existing charge or new candidate, collector and receiving fund where documented, financial gaps, and the next source to inspect. Keep unknown values empty.

The batch is reconciled when every official measure is accounted for as included or excluded with a reason, cross-county results are resolved or explicitly pending, and each included row has an evidence-based next action. Financial completeness will continue over later reporting periods. Carry the Vacaville business-license administration-cost gap and Solano 1% property-tax apportionment gap alongside this batch; a new election should not erase unfinished follow-through.

### Lessons from the first school-measure review

Keep each county's vote component and its evidence of certification separate from any calculated district total. A report labeled “Official” is not by itself an opened certificate of canvass. A combined arithmetic result can be recorded while the final outcome remains unresolved. The measure's territorial scope must identify every county whose votes are needed.

Retain revised ballot questions alongside the original instrument. The [Dixon Measure U revision](https://content.solanocounty.gov/sites/default/files/2026-08/Revised_75_Words_-_Transmittal_Letter_to_Registrar_-_Dixon_USD_Redacted.pdf) restates tax units, while its cover retains a conflicting older election date. Record that discrepancy and ground the election date in the [adopted resolution](https://content.solanocounty.gov/sites/default/files/2026-07/Resolution_Dixon_USD_Measure_U_REDACTED.pdf) and election record. Likewise, projected bond-repayment tax rates are estimates rather than enacted fixed levies, and an election-order resolution's effective date is not a tax collection start date. Scanned pages with no extracted text require visual inspection before treating their contents as reviewed.
