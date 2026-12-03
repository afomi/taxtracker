const assert = require('node:assert/strict');
const { coverageErrors, metrics, report } = require('../lib/build-election-coverage.cjs');

const source = { name: 'Official election instrument', url: 'https://example.gov/measure.pdf' };
const followup = () => ({
  status: 'not_researched', amount: null, period: null,
  question: 'What actual amount is attributable to this charge?',
  next_document: 'Official financial report', expected_date: null, sources: []
});
const measure = (id = 'a') => ({
  id, measure: id.toUpperCase(),
  jurisdiction: { name: 'Example city', jurisdictional_id: null, ocd_id: null },
  classification: 'tax', change_types: ['new_charge'], summary: 'A tax proposal.',
  legal: { citation: 'Ordinance 1', completeness: 'complete', sources: [source], gap: null },
  vote: { yes: 60, no: 40, scope: 'whole_jurisdiction', certified: true, threshold: 'majority', sources: [source] },
  ballot_outcome: 'approved',
  implementation: { status: 'awaiting_operation', operative_date: '2027-01-01', sunset: null, depends_on: [], notes: 'Approved; future operation.', sources: [source] },
  financial_followup: { collections: followup(), administration_cost: followup(), expenditures: followup() },
  review_notes: []
});
const batch = (...measures) => ({
  id: 'example-2026', election_date: '2026-11-03', reviewed_at: '2026-12-02', scope: 'One official election batch.',
  denominator: { measure_ids: measures.map(m => m.id), method: 'Reconciled official list.', limits: 'One election, not every existing charge.' },
  sources: [source], measures
});
const actual = (scope = 'charge') => ({
  ...followup(), status: 'documented', amount: 0, period: 'FY2026-27 actuals', sources: [source],
  evidence_basis: 'actual', scope, currency: 'USD', accounting_basis: 'modified_accrual'
});
let checks = 0;
function accepts(name, input) {
  assert.deepEqual(coverageErrors(input), [], name);
  checks++;
}
function rejects(name, input, message) {
  const errors = coverageErrors(input);
  assert(errors.length > 0, `${name}: should fail`);
  if (message) assert(errors.some(e => e.includes(message)), `${name}: ${errors.join('; ')}`);
  checks++;
}

accepts('Future approved tax with unknown financial amounts', batch(measure()));
{
  const m = measure(); m.implementation.operative_date = null;
  accepts('Conditional operative date may remain unknown while awaiting operation', batch(m));
}
{
  const m = measure(); m.ballot_outcome = 'unresolved'; m.vote.scope = 'county_subset';
  m.implementation = { ...m.implementation, status: 'operative', operative_date: null, sources: [] };
  rejects('Unresolved county subset cannot be operative', batch(m), 'activation requires');
}
{
  const m = measure(); m.vote.scope = 'county_subset';
  rejects('County subset is not an approved jurisdiction outcome', batch(m), 'whole-jurisdiction');
}
{
  const m = measure(); m.implementation.status = 'operative';
  rejects('Future tax cannot already operate', batch(m), 'on or before');
  m.implementation.operative_date = null;
  rejects('Operative tax needs an operative date', batch(m), 'known operative date');
  m.implementation.operative_date = '2026-12-02';
  accepts('Sourced operation as of review date', batch(m));
  m.implementation.sources = [];
  rejects('Operation needs source', batch(m), 'implementation source');
}
{
  const m = measure(); m.vote.yes = 40; m.vote.no = 60; m.ballot_outcome = 'rejected';
  rejects('Rejected proposal cannot await operation', batch(m), 'rejected proposal');
  m.implementation.status = 'not_enacted'; m.implementation.operative_date = null;
  accepts('Defeated proposal retained without activation', batch(m));
}
{
  const y = measure('y'); y.classification = 'governance'; y.change_types = ['enabling_governance'];
  y.vote.yes = 40; y.vote.no = 60; y.ballot_outcome = 'rejected';
  y.implementation.status = 'not_enacted'; y.implementation.operative_date = null;
  const z = measure('z'); z.implementation.status = 'condition_not_met';
  z.implementation.operative_date = null; z.implementation.depends_on = ['y'];
  accepts('Approved tax can be blocked by rejected charter', batch(y, z));
  assert.equal(metrics(batch(y, z)).blocked, 1); checks++;
  z.implementation.status = 'awaiting_operation';
  rejects('Approval is insufficient with rejected prerequisite', batch(y, z), 'dependency y');
  z.implementation.status = 'condition_not_met';
  const a = measure(); a.implementation.depends_on = ['z'];
  rejects('Approved but blocked prerequisite cannot authorize another tax', batch(y, z, a), 'dependency z');
}
{
  const a = measure(); a.implementation.depends_on = ['a'];
  rejects('Self-dependency is invalid', batch(a), 'itself');
  a.implementation.depends_on = ['b']; const b = measure('b'); b.implementation.depends_on = ['a'];
  rejects('Cyclic dependencies are invalid', batch(a, b), 'cyclic');
  a.implementation.depends_on = ['missing'];
  rejects('Unknown prerequisite is invalid', batch(a), 'missing dependency');
}
{
  const m = measure(); m.financial_followup.collections = actual();
  accepts('Documented zero differs from unknown', batch(m));
  delete m.financial_followup.collections.evidence_basis;
  rejects('Documented actual needs evidence basis', batch(m), 'evidence_basis');
  m.financial_followup.collections.evidence_basis = 'forecast';
  rejects('Forecast cannot become actual collections', batch(m));
  m.financial_followup.collections = actual('fund');
  rejects('Pooled fund is not this charge collection', batch(m), 'attributable to this charge');
  m.financial_followup.collections = followup();
  m.financial_followup.administration_cost = actual('broader');
  rejects('Whole department cost is not charge cost', batch(m), 'attributable to this charge');
  m.financial_followup.administration_cost = followup();
  m.financial_followup.expenditures = actual('fund');
  accepts('Pooled expenditure context remains available with scope', batch(m));
  const totals = metrics(batch(m));
  assert.equal(totals.financial.expenditures.documented_context, 1);
  assert.equal(totals.financial.expenditures.documented_charge, 0); checks++;
  const output = report(batch(m));
  for (const fragment of ['USD 0', 'FY2026-27 actuals', 'scope: fund', 'modified_accrual', source.url, 'not an amount attributed']) {
    assert(output.includes(fragment), `Financial report must disclose ${fragment}`); checks++;
  }
}
{
  const m = measure(); m.financial_followup.collections.amount = 0;
  rejects('Unknown is not an invented zero', batch(m));
  m.financial_followup.collections = followup(); m.financial_followup.collections.expected_date = '2027-08-01';
  rejects('Publication dates need sources', batch(m), 'publication date needs source');
}
{
  const m = measure(); const b = batch(m); b.denominator.measure_ids.push('missing');
  rejects('Official denominator cannot silently lose a measure', b, 'Unaccounted');
  b.denominator.measure_ids = ['other'];
  rejects('Rows cannot escape declared scope', b, 'outside');
  m.legal.completeness = 'partial'; m.legal.gap = 'Referenced ordinance exhibit was omitted.';
  accepts('Incomplete attachment remains partial', batch(m));
  assert.equal(metrics(batch(m)).completeLegal, 0); checks++;
}
console.log(`Election coverage guard checks passed (${checks} checks).`);
