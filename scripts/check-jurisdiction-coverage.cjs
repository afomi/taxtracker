const assert = require('node:assert/strict');
const { baselineErrors, assess } = require('../lib/assess-coverage.cjs');

const families = [
  'enabling_authority', 'tax_code', 'uncodified_ordinances',
  'fees_assessments', 'parcel_roll', 'revenue_accounts',
  'collector_registers', 'changes', 'independent_crosscheck'
];
const source = () => ({
  name: 'Official reviewed index',
  url: 'https://example.gov/taxes',
  reviewed_at: '2026-12-02',
  review_scope: 'Complete index and every material attachment through the target date'
});
const record = () => ({
  id: 'example-general-tax', name: 'Example general tax', status: 'active',
  jurisdiction: {
    name: 'Example', level: 'city', slug: 'example', jurisdictional_id: 1,
    ocd_id: 'ocd-division/country:us/state:ca/place:example'
  },
  authority: { url: 'https://example.gov/taxes/ordinance' },
  revenue: null
});
const baseline = () => ({
  id: 'example-baseline', definition_version: '0.1',
  jurisdiction: {
    name: 'Example', jurisdictional_id: 1,
    ocd_id: 'ocd-division/country:us/state:ca/place:example'
  },
  scope: {
    government_universe_edition: 'test-government-universe-2026-12-02',
    source_universe_version: 'test-source-universe-1',
    lanes: ['tax', 'other_charge'], territory: 'Example government territory as of target date'
  },
  target_date: '2026-12-02', status: 'source_reconciled',
  reviewed_through: '2026-12-02', review_due: '2027-03-02',
  reviewed_by: 'researcher-one', second_reviewed_by: 'researcher-two',
  source_families: Object.fromEntries(families.map(key => [key, {
    status: 'reviewed', covered_through: '2026-12-02', sources: [source()],
    notes: 'Index, attachments and all candidates reviewed.',
    next_action: 'Recheck for later changes at the next project review.'
  }])),
  candidates: [{
    id: 'candidate-general-tax', name: 'General tax',
    record_id: 'example-general-tax', classification: 'tax',
    disposition: 'linked', reason: 'Distinct levy reconciled to the complete operative instrument.',
    sources: [source()]
  }],
  blocking_gaps: [], empty_assessment: null
});

let checks = 0;
function accepted(label, change = () => {}, records = [record()]) {
  const b = baseline(); change(b);
  assert.deepEqual(baselineErrors(b, records), [], label); checks++;
}
function rejected(label, change, records = [record()]) {
  const b = baseline(); change(b);
  assert(baselineErrors(b, records).length > 0, label); checks++;
}

accepted('Complete source-bounded baseline is structurally valid');
rejected('A declared blocking gap prevents closure', b => b.blocking_gaps.push('Missing ordinance appendix'));
rejected('Unreviewed source family prevents closure', b => b.source_families.tax_code.status = 'not_reviewed');
rejected('Blocked source is not silently treated as complete', b => b.source_families.uncodified_ordinances.status = 'blocked');
rejected('Inapplicable family needs source evidence', b => {
  b.source_families.parcel_roll.status = 'not_applicable';
  b.source_families.parcel_roll.sources = [];
});
rejected('Source coverage window must reach target date', b => b.source_families.changes.covered_through = '2026-11-01');
rejected('Review dates cannot silently exceed the assertion target', b => b.source_families.tax_code.sources[0].reviewed_at = '2026-12-03');
rejected('Source-family coverage cannot claim future events beyond the target', b => b.source_families.tax_code.covered_through = '2026-12-03');
rejected('Candidate evidence cannot silently exceed the target', b => b.candidates[0].sources[0].reviewed_at = '2026-12-03');
rejected('Unresolved classification prevents closure', b => b.candidates[0].classification = 'unresolved');
rejected('Unresolved disposition prevents closure', b => b.candidates[0].disposition = 'unresolved');
rejected('Candidate closure needs supporting evidence', b => b.candidates[0].sources = []);
rejected('Exclusion needs evidence even in an incomplete baseline', b => {
  b.status = 'in_progress'; b.candidates[0].disposition = 'excluded'; b.candidates[0].sources = [];
});
rejected('Missing linked record is not a resolved candidate', b => b.candidates[0].record_id = 'missing-record');
rejected('Record identity must match the baseline government', () => {}, [{ ...record(), jurisdiction: { ...record().jurisdiction, jurisdictional_id: 2 } }]);
rejected('Matching integer ID does not excuse conflicting OCD identity', () => {}, [{ ...record(), jurisdiction: { ...record().jurisdiction, ocd_id: 'ocd-division/country:us/state:ca/place:other' } }]);
rejected('An excluded record reference still needs the correct government', b => b.candidates[0].disposition = 'excluded', [{ ...record(), jurisdiction: { ...record().jurisdiction, jurisdictional_id: 2 } }]);
rejected('Duplicate candidate identity is rejected', b => b.candidates.push(structuredClone(b.candidates[0])));
rejected('One record cannot count twice through two linked candidates', b => b.candidates.push({ ...structuredClone(b.candidates[0]), id: 'duplicate-link' }));
rejected('Combined billing context cannot become a counted levy', b => b.candidates[0].classification = 'combined_context');
accepted('Combined context can be retained as an evidenced exclusion', b => {
  b.candidates[0].classification = 'combined_context'; b.candidates[0].disposition = 'excluded';
  b.empty_assessment = { reason: 'Independent official review establishes no operative levies in this scope; the only candidate is combined context.', sources: [source()] };
});
rejected('Missing stable government identity prevents closure', b => b.jurisdiction.jurisdictional_id = null);
rejected('Missing OCD identity prevents closure', b => b.jurisdiction.ocd_id = null);
rejected('Unknown government universe edition prevents closure', b => b.scope.government_universe_edition = null);
rejected('Tax coverage cannot be claimed under an other-charge-only lane', b => b.scope.lanes = ['other_charge']);
rejected('Other-charge coverage cannot be claimed under a tax-only lane', b => {
  b.scope.lanes = ['tax']; b.candidates[0].classification = 'other_charge';
});
rejected('Same person cannot supply both reviews', b => b.second_reviewed_by = b.reviewed_by);
rejected('Source review must explicitly close the target date', b => b.reviewed_through = '2026-12-01');
rejected('Review due cannot extend beyond the 90-day policy', b => b.review_due = '2027-03-03');
rejected('Review due cannot precede completed review', b => b.review_due = '2026-12-01');
rejected('Empty candidate array does not establish no taxes', b => b.candidates = [], []);
accepted('Sourced negative assessment can close an actually empty review', b => {
  b.candidates = []; b.empty_assessment = { reason: 'Official independent review establishes no levies for this government in the declared scope.', sources: [source()] };
}, []);
rejected('Empty assessment evidence cannot come from after the target', b => {
  b.candidates = []; b.empty_assessment = { reason: 'No levies according to a later document.', sources: [{ ...source(), reviewed_at: '2026-12-03' }] };
}, []);
rejected('Empty negative assessment cannot omit existing government records', b => {
  b.candidates = []; b.empty_assessment = { reason: 'Claims no levies.', sources: [source()] };
});
rejected('Partial candidate list cannot close over omitted government records', () => {}, [record(), { ...record(), id: 'omitted-levy' }]);
rejected('A nonempty levy baseline cannot also assert no levies', b => b.empty_assessment = { reason: 'Claims no levies.', sources: [source()] });
accepted('Incomplete source work remains valid without premature closure', b => {
  b.status = 'in_progress'; b.reviewed_through = null; b.review_due = null;
  b.reviewed_by = null; b.second_reviewed_by = null;
  b.source_families.tax_code.status = 'in_progress'; b.source_families.tax_code.covered_through = null;
  b.candidates[0].classification = 'unresolved'; b.candidates[0].disposition = 'unresolved';
  b.blocking_gaps = ['Complete tax code and independent cross-check'];
});

const current = assess([record()], [baseline()], '2026-12-02');
assert.equal(current.baselines.source_reconciled_current, 1); checks++;
assert.equal(current.national.government_denominator, null); checks++;
assert.equal(current.national.operative_levy_denominator, null); checks++;
assert.equal(current.national.jurisdiction_coverage_percent, null); checks++;
assert.equal(current.national.levy_coverage_percent, null); checks++;
const overdue = assess([record()], [baseline()], '2027-03-02');
assert.equal(overdue.baselines.source_reconciled_current, 0); checks++;
assert(overdue.tasks.some(t => t.kind === 'baseline_review_due')); checks++;
assert.throws(() => assess([record()], [baseline()], '2026-12-01'), /histor|preced|before|date/i, 'Current evidence cannot reconstruct historical coverage before its target'); checks++;
assert.throws(() => assess([{ ...record(), updated_at: '2026-12-03' }], [baseline()], '2026-12-02'), /histor|preced|before|date/i, 'Records reviewed after assessment date require an earlier snapshot'); checks++;
assert.throws(() => assess([record()], [baseline(), structuredClone(baseline())], '2026-12-02'), /duplicate/i, 'Duplicate ledgers cannot create two covered governments'); checks++;
const duplicateOcd = baseline();
duplicateOcd.id = 'another-baseline-id'; duplicateOcd.jurisdiction.jurisdictional_id = 2;
duplicateOcd.candidates = [];
duplicateOcd.empty_assessment = { reason: 'No levies found in a reviewed scope.', sources: [source()] };
assert.throws(() => assess([record()], [baseline(), duplicateOcd], '2026-12-02'), /duplicate.*OCD/i, 'Different integer IDs cannot count the same OCD government twice'); checks++;

console.log(`Jurisdiction coverage guard checks passed (${checks} checks).`);
