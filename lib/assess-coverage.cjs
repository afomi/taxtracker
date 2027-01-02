const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const fg = require('fast-glob');
const Ajv = require('ajv/dist/2020');
const addFormats = require('ajv-formats');
const root = path.resolve(__dirname, '..');
const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);
const validate = ajv.compile(JSON.parse(fs.readFileSync(path.join(root, 'schema/jurisdiction-coverage.schema.json'))));
const read = file => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
const addDays = (date, days) => new Date(Date.parse(date) + days * 86400000).toISOString().slice(0, 10);

function ledgerSetErrors(baselines) {
  const errors = [];
  if (!baselines.length) errors.push('No baseline ledgers declared');
  if (new Set(baselines.map(b => b.id)).size !== baselines.length) errors.push('Duplicate baseline IDs');
  const known = baselines.map(b => b.jurisdiction.jurisdictional_id).filter(id => id != null);
  if (new Set(known).size !== known.length) errors.push('Duplicate baseline government identities');
  const ocd = baselines.map(b => b.jurisdiction.ocd_id).filter(id => id != null);
  if (new Set(ocd).size !== ocd.length) errors.push('Duplicate baseline OCD identities');
  return errors;
}

function baselineErrors(b, records) {
  if (!validate(b)) return validate.errors.map(e => `${e.instancePath} ${e.message}`);
  const errors = [];
  const byId = new Map(records.map(r => [r.id, r]));
  const candidateIds = new Set();
  const recordIds = new Set();
  const closed = b.status === 'source_reconciled';
  for (const [key, family] of Object.entries(b.source_families)) {
    if (['reviewed', 'not_applicable'].includes(family.status)) {
      if (!family.sources.length || !family.covered_through) errors.push(`${key}: reviewed or inapplicable family needs evidence and a coverage date`);
    }
    if (family.covered_through && family.covered_through > b.target_date) errors.push(`${key}: coverage date exceeds the baseline target`);
    if (closed && (!['reviewed', 'not_applicable'].includes(family.status) || !family.covered_through || family.covered_through < b.target_date)) errors.push(`${key}: does not close the source universe through target date`);
    for (const s of family.sources) if (s.reviewed_at > b.target_date) errors.push(`${key}: source reviewed after target date; update the baseline target`);
  }
  for (const c of b.candidates) {
    if (candidateIds.has(c.id)) errors.push(`duplicate candidate ${c.id}`);
    candidateIds.add(c.id);
    if (c.disposition === 'linked' && !c.record_id) errors.push(`${c.id}: linked candidate needs a record`);
    if (c.record_id) {
      const r = byId.get(c.record_id);
      if (recordIds.has(c.record_id)) errors.push(`${c.id}: duplicate candidate reference to record ${c.record_id}`);
      recordIds.add(c.record_id);
      if (!r) errors.push(`${c.id}: linked record does not exist`);
      else if (!b.jurisdiction.jurisdictional_id || r.jurisdiction.jurisdictional_id !== b.jurisdiction.jurisdictional_id) errors.push(`${c.id}: linked record has another or unresolved government identity`);
      else if (r.jurisdiction.ocd_id && r.jurisdiction.ocd_id !== b.jurisdiction.ocd_id) errors.push(`${c.id}: record OCD identity disagrees with baseline`);
    }
    for (const s of c.sources) if (s.reviewed_at > b.target_date) errors.push(`${c.id}: evidence was reviewed after baseline target`);
    if (c.disposition === 'excluded' && !c.sources.length) errors.push(`${c.id}: exclusion needs evidence`);
    if (closed && (c.disposition === 'unresolved' || c.classification === 'unresolved' || !c.sources.length)) errors.push(`${c.id}: unresolved or unsupported candidate prevents closure`);
    if (closed && c.classification === 'combined_context' && c.disposition !== 'excluded') errors.push(`${c.id}: combined context cannot count as a levy`);
    if (closed && c.disposition !== 'excluded' && ['tax', 'other_charge'].includes(c.classification) && !b.scope.lanes.includes(c.classification)) errors.push(`${c.id}: included candidate is outside the declared charge lanes`);
  }
  for (const s of b.empty_assessment?.sources || []) if (s.reviewed_at > b.target_date) errors.push('empty-assessment evidence was reviewed after baseline target');
  if (closed) {
    if (!b.scope.government_universe_edition) errors.push('closure needs a named government-universe edition');
    for (const r of records) {
      if (r.jurisdiction.jurisdictional_id === b.jurisdiction.jurisdictional_id && !recordIds.has(r.id)) errors.push(`${r.id}: existing government record is missing from candidate reconciliation`);
    }
    if (!b.jurisdiction.jurisdictional_id || !b.jurisdiction.ocd_id) errors.push('closure needs verified government identity');
    if (b.blocking_gaps.length) errors.push('declared blocking gaps prevent closure');
    if (!b.reviewed_by || !b.second_reviewed_by || b.reviewed_by === b.second_reviewed_by) errors.push('closure needs distinct reviewers');
    if (b.reviewed_through !== b.target_date) errors.push('closure must state the complete target-date review');
    if (!b.review_due || !b.reviewed_through || b.review_due <= b.reviewed_through || b.review_due > addDays(b.reviewed_through, 90)) errors.push('closure needs a review due within the 90-day policy');
    const included = b.candidates.filter(c => c.disposition !== 'excluded');
    if (!included.length && !b.empty_assessment) errors.push('empty baseline needs sourced negative assessment');
    if (included.length && b.empty_assessment) errors.push('nonempty baseline cannot assert no levies');
  }
  return errors;
}

function assess(records, baselines, asOf) {
  if (!ajv.validate({ type: 'string', format: 'date' }, asOf)) throw new Error('Supply a valid assessment date YYYY-MM-DD');
  const errors = [...ledgerSetErrors(baselines), ...baselines.flatMap(b => baselineErrors(b, records).map(e => `${b.id}: ${e}`))];
  if (errors.length) throw new Error(errors.join('\n'));
  if (baselines.some(b => b.target_date > asOf) || records.some(r => r.updated_at > asOf)) throw new Error('Assessment date precedes stored evidence; use an earlier source snapshot for a historical assessment');
  const groups = new Map();
  for (const r of records) {
    const j = r.jurisdiction;
    const key = j.jurisdictional_id ? `jurisdictional:${j.jurisdictional_id}` : `unresolved:${j.level}:${j.slug}`;
    if (!groups.has(key)) groups.set(key, { key, name: j.name, jurisdictional_id: j.jurisdictional_id ?? null, records: [] });
    groups.get(key).records.push(r.id);
  }
  const tasks = [];
  const task = (id, priority, kind, subject, action) => tasks.push({ id, priority, kind, subject, action });
  for (const g of groups.values()) {
    if (!g.jurisdictional_id) task(`identity:${g.key}`, 1, 'identity_unresolved', g.name, `Resolve the imposing government and stable identity for ${g.records.length} existing records; do not join solely on names.`);
    else if (!baselines.some(b => b.jurisdiction.jurisdictional_id === g.jurisdictional_id)) task(`baseline:${g.key}`, 2, 'baseline_missing', g.name, 'Declare the government baseline and required official source families.');
  }
  for (const b of baselines) {
    for (const [key, family] of Object.entries(b.source_families)) {
      if (!['reviewed', 'not_applicable'].includes(family.status) || !family.covered_through || family.covered_through < b.target_date) task(`${b.id}:source:${key}`, family.status === 'blocked' ? 1 : 2, 'source_family_open', b.jurisdiction.name, `${key}: ${family.next_action}`);
    }
    for (const c of b.candidates) if (c.classification === 'unresolved' || c.disposition === 'unresolved') task(`${b.id}:candidate:${c.id}`, 3, 'candidate_unresolved', c.name, c.reason);
    for (const [i, gap] of b.blocking_gaps.entries()) task(`${b.id}:gap:${i}`, 2, 'declared_gap', b.jurisdiction.name, gap);
    if (b.status === 'source_reconciled' && (!b.review_due || b.review_due <= asOf)) task(`${b.id}:stale`, 1, 'baseline_review_due', b.jurisdiction.name, 'Review source changes and reconcile the baseline before counting it as current.');
  }
  for (const r of records) {
    if (!r.authority?.url) task(`${r.id}:authority`, 2, 'authority_url_missing', r.name, 'Open the complete defining instrument and record its exact citation and URL.');
    if (r.status === 'active') {
      if (r.revenue == null) task(`${r.id}:collections`, 4, 'collections_not_recorded', r.name, 'Find attributable actual collections for a named period; first establish which periods and reports apply.');
      if (!r.evidence?.administration_cost?.summary) task(`${r.id}:cost`, 4, 'administration_cost_not_recorded', r.name, 'Find actual attributable costs; do not use a department budget or fee allowance as the actual cost.');
      if (!r.evidence?.spent?.summary || r.evidence.spent.scope !== 'charge') task(`${r.id}:spending`, 4, 'charge_spending_not_recorded', r.name, 'Trace documented destinations and expenditure, or record the supported pooled-fund boundary.');
    }
  }
  tasks.sort((a, b) => a.priority - b.priority || a.id.localeCompare(b.id));
  const current = baselines.filter(b => b.status === 'source_reconciled' && b.target_date <= asOf && b.review_due > asOf);
  return {
    definition_version: '0.1', as_of: asOf,
    national: { government_denominator: null, operative_levy_denominator: null, jurisdiction_coverage_percent: null, levy_coverage_percent: null, reason: 'The dated nationwide government universe and source-reconciled levy baselines are not established.' },
    repository: { records: records.length, active_records: records.filter(r => r.status === 'active').length, provisional_government_groups: groups.size, resolved_government_ids: [...groups.values()].filter(g => g.jurisdictional_id).length, records_without_identity: records.filter(r => !r.jurisdiction.jurisdictional_id).length, records_with_authority_url: records.filter(r => r.authority?.url).length, records_with_revenue_value: records.filter(r => r.revenue != null).length, note: 'Record-field presence and provisional grouping are not proof of unique levies, verified legislation or national completeness.' },
    baselines: { declared: baselines.length, source_reconciled_current: current.length, note: 'Declared baseline count is a workload denominator, not the national jurisdiction denominator.', governments: baselines.map(b => ({ id: b.id, name: b.jurisdiction.name, scope: b.scope, target_date: b.target_date, reviewed_through: b.reviewed_through, status: b.status, current: current.includes(b), review_due: b.review_due, families_reconciled: Object.values(b.source_families).filter(f => ['reviewed', 'not_applicable'].includes(f.status) && f.covered_through >= b.target_date).length, families_required: Object.keys(b.source_families).length, unresolved_candidates: b.candidates.filter(c => c.classification === 'unresolved' || c.disposition === 'unresolved').length })) },
    tasks
  };
}

function markdown(a) {
  const lines = ['# Coverage assessment', '', `Definition ${a.definition_version}; assessment date ${a.as_of}. Generated with \`npm run assess:coverage -- --as-of ${a.as_of} --write\`.`, '',
    '**National jurisdiction coverage: unknown. National levy coverage: unknown.** The nationwide denominators have not been established.', '',
    `Repository workload: ${a.repository.records} records; ${a.repository.active_records} marked active; ${a.repository.provisional_government_groups} provisional government groups; ${a.repository.resolved_government_ids} resolved government IDs; ${a.repository.records_without_identity} records without identity.`, '',
    `${a.repository.records_with_authority_url}/${a.repository.records} records contain an authority URL; ${a.repository.records_with_revenue_value}/${a.repository.records} contain a revenue value. These are field-presence counts, not legal verification or identification completeness.`, '',
    `Baselines: ${a.baselines.declared} declared; ${a.baselines.source_reconciled_current} source-reconciled and current. These are the first work targets, not a national denominator.`, '',
    '| Government | Baseline status | Source families reconciled | Candidates needing classification/reconciliation |', '| --- | --- | --- | --- |',
    ...a.baselines.governments.map(b => `| ${b.name} | ${b.status}${b.current ? ' (current)' : ''} | ${b.families_reconciled}/${b.families_required} | ${b.unresolved_candidates} |`), '',
    '## Next work', '', 'Tasks are ordered by priority and stable ID. Completing a task requires evidence, ledger updates and validation; deleting a task or changing a status alone does not establish completeness. Financial tasks below are record gaps pending applicability review, not proof that a report is due or missing from government publication.', '',
    ...a.tasks.map(t => `- **${t.id}** (${t.kind}, priority ${t.priority}) — ${t.subject}: ${t.action}`), '',
    'The JSON assessment includes fingerprints of its repository inputs and assessor. They identify this local assessment snapshot, not an archive of the external source documents.', '',
    'Use the [definition](../product-cycle/COVERAGE_DEFINITION.md), [strategy](../product-cycle/COVERAGE_STRATEGY.md) and [GatherEx integration contract](../product-cycle/GATHER_INTEGRATION.md).', ''];
  return lines.join('\n');
}

function main() {
  const recordFiles = fg.sync('_data/taxes/**/*.json', { cwd: root, ignore: ['**/_TEMPLATE.json'] }).sort();
  const baselineFiles = fg.sync('_data/jurisdiction_coverage/*.json', { cwd: root }).sort();
  const records = recordFiles.map(read);
  const baselines = baselineFiles.map(read);
  const errors = [...ledgerSetErrors(baselines), ...baselines.flatMap(b => baselineErrors(b, records).map(e => `${b.id}: ${e}`))];
  if (errors.length) throw new Error(errors.join('\n'));
  if (process.argv.includes('--check')) { console.log(`Checked ${baselines.length} jurisdiction baselines; incomplete work remains explicit.`); return; }
  const asOf = process.argv[process.argv.indexOf('--as-of') + 1];
  if (!process.argv.includes('--as-of') || !ajv.validate({ type: 'string', format: 'date' }, asOf)) throw new Error('Supply --as-of YYYY-MM-DD; never infer a historical coverage date');
  const assessment = assess(records, baselines, asOf);
  const inputFiles = ['product-cycle/COVERAGE_DEFINITION.md', 'schema/jurisdiction-coverage.schema.json', 'lib/assess-coverage.cjs', ...recordFiles, ...baselineFiles];
  assessment.inputs = inputFiles.map(file => ({ path: file, sha256: crypto.createHash('sha256').update(fs.readFileSync(path.join(root, file))).digest('hex') }));
  if (process.argv.includes('--write')) {
    fs.mkdirSync(path.join(root, 'research'), { recursive: true });
    fs.writeFileSync(path.join(root, 'research/coverage-assessment.json'), JSON.stringify(assessment, null, 2) + '\n');
    fs.writeFileSync(path.join(root, 'research/coverage-assessment.md'), markdown(assessment));
    console.log(`Wrote coverage assessment: ${assessment.baselines.source_reconciled_current}/${assessment.baselines.declared} declared baselines current; ${assessment.tasks.length} tasks; national denominators unknown.`);
  } else console.log(JSON.stringify(assessment, null, 2));
}

module.exports = { baselineErrors, assess, markdown };
if (require.main === module) { try { main(); } catch (e) { console.error(e.message); process.exitCode = 1; } }
