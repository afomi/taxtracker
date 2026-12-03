const fs = require('node:fs');
const path = require('node:path');
const Ajv = require('ajv/dist/2020');
const addFormats = require('ajv-formats');
const fg = require('fast-glob');

const root = path.resolve(__dirname, '..');
const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);
const validateSchema = ajv.compile(JSON.parse(fs.readFileSync(path.join(root, 'schema/election-coverage.schema.json'))));
const activationStatuses = new Set(['awaiting_operation', 'operative', 'bond_authorized']);
const unavailableStatuses = new Set(['not_enacted', 'condition_not_met', 'unresolved']);

function certifiedWholeVote(v) {
  return v.certified && v.scope === 'whole_jurisdiction' && v.yes != null &&
    v.no != null && v.threshold && v.sources.length > 0;
}

function coverageErrors(batch) {
  if (!validateSchema(batch)) return validateSchema.errors.map(e => `${e.instancePath} ${e.message}`);
  const errors = [];
  const measures = new Map();
  for (const m of batch.measures) {
    if (measures.has(m.id)) errors.push(`Duplicate measure: ${m.id}`);
    measures.set(m.id, m);
  }
  // Dependencies express prerequisites, never a way to mutually approve proposals.
  const visiting = new Set();
  const visited = new Set();
  function visit(id) {
    if (visiting.has(id)) {
      errors.push(`${id}: cyclic implementation dependency`);
      return;
    }
    if (visited.has(id)) return;
    visiting.add(id);
    for (const dependency of measures.get(id).implementation.depends_on) {
      if (dependency === id) errors.push(`${id}: cannot depend on itself`);
      else if (measures.has(dependency)) visit(dependency);
    }
    visiting.delete(id);
    visited.add(id);
  }
  for (const id of measures.keys()) visit(id);
  const expected = new Set(batch.denominator.measure_ids);
  for (const id of expected) if (!measures.has(id)) errors.push(`Unaccounted official measure: ${id}`);
  for (const m of batch.measures) {
    const fail = message => errors.push(`${m.id}: ${message}`);
    if (!expected.has(m.id)) fail('outside the declared denominator');
    if (m.legal.completeness === 'complete' && (!m.legal.citation || !m.legal.sources.length || m.legal.gap)) fail('complete law needs a citation and sources, with no unresolved legal gap');
    if (m.legal.completeness !== 'complete' && !m.legal.gap) fail('incomplete legal review must state its gap');
    if (m.ballot_outcome !== 'unresolved') {
      const v = m.vote;
      if (!certifiedWholeVote(v)) {
        fail('decided outcome needs certified whole-jurisdiction counts, threshold and source');
      } else {
        const total = v.yes + v.no;
        const pass = v.threshold === 'majority' ? v.yes > v.no : v.threshold === '55_percent' ? v.yes * 100 >= total * 55 : v.yes * 3 >= total * 2;
        if (!total || (pass ? 'approved' : 'rejected') !== m.ballot_outcome) fail('outcome disagrees with counts and threshold');
      }
    }
    if (m.ballot_outcome === 'rejected' && !['not_enacted', 'governance_only'].includes(m.implementation.status)) fail('rejected proposal cannot operate');
    const implementation = m.implementation;
    if (activationStatuses.has(implementation.status) &&
        (m.ballot_outcome !== 'approved' || !certifiedWholeVote(m.vote) || !implementation.sources.length)) {
      fail('activation requires certified whole-jurisdiction approval and an implementation source');
    }
    if (implementation.status === 'operative' &&
        (!implementation.operative_date || implementation.operative_date > batch.reviewed_at)) {
      fail('operative status requires a known operative date on or before the review date');
    }
    if (implementation.status === 'bond_authorized' && m.classification !== 'bond') fail('bond authorization requires a bond measure');
    if (['awaiting_operation', 'operative'].includes(implementation.status) && m.classification !== 'tax') fail('tax operation requires a tax measure');
    if (implementation.status === 'governance_only' && m.classification !== 'governance') fail('governance-only status requires a governance measure');
    if (m.implementation.operative_date && (!m.implementation.sources.length || m.ballot_outcome !== 'approved')) fail('operative date requires approval and source; proposed dates belong in notes');
    if (implementation.operative_date && unavailableStatuses.has(implementation.status)) fail('an inactive proposal cannot have an established operative date');
    for (const dependency of m.implementation.depends_on) {
      const other = measures.get(dependency);
      if (!other) fail(`missing dependency ${dependency}`);
      else if (activationStatuses.has(implementation.status) &&
          (other.ballot_outcome !== 'approved' || unavailableStatuses.has(other.implementation.status))) {
        fail(`cannot operate: dependency ${dependency} is not approved and available`);
      }
    }
    if (m.implementation.status === 'condition_not_met' && (!m.implementation.depends_on.length || !m.implementation.sources.length)) fail('unmet condition needs dependency and legal source');
    if (implementation.status === 'condition_not_met' && implementation.depends_on.length &&
        !implementation.depends_on.some(id => {
          const dependency = measures.get(id);
          return dependency && (dependency.ballot_outcome !== 'approved' || unavailableStatuses.has(dependency.implementation.status));
        })) fail('unmet condition requires an unavailable prerequisite');
    for (const [kind, f] of Object.entries(m.financial_followup)) {
      if (f.status === 'documented' && (f.amount == null || !f.period || !f.sources.length)) fail(`${kind}: actual amount needs period and source`);
      if (f.status === 'documented' && ['collections', 'administration_cost'].includes(kind) && f.scope !== 'charge') fail(`${kind}: actual amount must be attributable to this charge, not a fund or broader total`);
      if (f.status === 'documented' && !['tax', 'bond'].includes(m.classification)) fail(`${kind}: governance and other questions do not have a charge revenue or expenditure stream`);
      if (f.status !== 'documented' && (f.amount != null || f.period != null)) fail(`${kind}: unknown or inapplicable values must stay null`);
      if (f.expected_date && !f.sources.length) fail(`${kind}: publication date needs source`);
    }
  }
  return errors;
}

function metrics(batch) {
  const revenue = batch.measures.filter(m => ['tax', 'bond'].includes(m.classification));
  const financial = {};
  for (const kind of ['collections', 'administration_cost', 'expenditures']) {
    const entries = revenue.map(m => m.financial_followup[kind]);
    financial[kind] = {
      total: entries.length,
      documented_charge: entries.filter(f => f.status === 'documented' && f.scope === 'charge').length,
      documented_context: entries.filter(f => f.status === 'documented' && f.scope !== 'charge').length,
      not_researched: entries.filter(f => f.status === 'not_researched').length,
      not_applicable: entries.filter(f => f.status === 'not_applicable').length
    };
  }
  return {
    reviewed: batch.measures.length,
    expected: batch.denominator.measure_ids.length,
    revenue: revenue.length,
    governance: batch.measures.filter(m => m.classification === 'governance').length,
    completeLegal: revenue.filter(m => m.legal.completeness === 'complete').length,
    decided: revenue.filter(m => m.ballot_outcome !== 'unresolved').length,
    unresolved: revenue.filter(m => m.ballot_outcome === 'unresolved').length,
    approved: revenue.filter(m => m.ballot_outcome === 'approved').length,
    blocked: revenue.filter(m => m.ballot_outcome === 'approved' && m.implementation.status === 'condition_not_met').length,
    financial
  };
}

function report(batch) {
  const n = metrics(batch);
  const cell = value => String(value ?? 'Unknown').replaceAll('|', '\\|').replaceAll('\n', ' ');
  const link = s => `[${s.name}](${s.url})`;
  const lines = [
    `# Election coverage — ${batch.id}`, '',
    `Reviewed ${batch.reviewed_at}. Generated from \`_data/coverage/${batch.id}.json\` with \`npm run build:coverage\`.`, '',
    batch.scope, '', '## Coverage of this batch', '',
    `- Official measures accounted for: **${n.reviewed}/${n.expected}**.`,
    `- Revenue-related measures: **${n.revenue}**; governance questions: **${n.governance}**.`,
    `- Revenue measures with complete defining instruments opened: **${n.completeLegal}/${n.revenue}**.`,
    `- Revenue measures with resolved whole-jurisdiction certified outcomes: **${n.decided}/${n.revenue}**; unresolved: **${n.unresolved}**.`,
    `- Revenue measures approved at the ballot: **${n.approved}**, including **${n.blocked}** with an unmet legal dependency. Ballot approval does not establish operation.`, '',
    batch.denominator.method, '', batch.denominator.limits, '',
    'Financial evidence is measured separately for each measure below. Unknown amounts are null, not zero. An election-batch review is not a complete inventory of existing taxes. Neither estimated bond repayment rates nor projected revenue establish actual collections.', '',
    '## Financial evidence coverage', '',
    '| Dimension | Charge actuals | Fund or broader context | Not researched | Not applicable | Revenue measures |',
    '| --- | --- | --- | --- | --- | --- |'
  ];
  for (const [kind, f] of Object.entries(n.financial)) {
    lines.push(`| ${kind.replaceAll('_', ' ')} | ${f.documented_charge} | ${f.documented_context} | ${f.not_researched} | ${f.not_applicable} | ${f.total} |`);
  }
  lines.push('', 'Fund and broader expenditure totals remain context and do not count as charge-specific expenditure tracing. Governance questions have no separate charge stream and are excluded from this financial denominator.', '',
    '## Measure register', '',
    '| Measure | Government | Classification | Certified ballot outcome | Implementation | Defining instrument |',
    '| --- | --- | --- | --- | --- | --- |'
  );
  for (const m of batch.measures) lines.push(`| ${cell(m.measure)} | ${cell(m.jurisdiction.name)} | ${m.classification} | ${m.ballot_outcome}${m.vote.scope === 'county_subset' ? ' (county subset only)' : ''} | ${m.implementation.status} | ${m.legal.completeness} |`);
  for (const m of batch.measures) {
    const inactive = ['not_enacted', 'condition_not_met', 'governance_only'].includes(m.implementation.status);
    const missingDate = inactive ? 'not applicable to an operative charge' : 'not established';
    lines.push('', `## Measure ${m.measure} — ${m.jurisdiction.name}`, '', m.summary, '',
      `Identity: Jurisdictional ${m.jurisdiction.jurisdictional_id ?? 'unresolved'}; \`${m.jurisdiction.ocd_id ?? 'unresolved'}\`.`, '',
      `Change: ${m.change_types.join(', ')}. Ballot outcome: **${m.ballot_outcome}**.`, '',
      `Votes: yes ${m.vote.yes ?? 'unknown'}; no ${m.vote.no ?? 'unknown'}; threshold ${m.vote.threshold ?? 'unknown'}; scope ${m.vote.scope}; certified ${m.vote.certified}.`, '',
      `Legal instrument: ${m.legal.citation ?? 'not identified'}; review ${m.legal.completeness}.`, '',
      ...(m.legal.gap ? [`Legal gap: ${m.legal.gap}`, ''] : []),
      `Implementation: **${m.implementation.status}**. Operative date: ${m.implementation.operative_date ?? missingDate}. Sunset: ${m.implementation.sunset ?? missingDate}.`, '',
      m.implementation.notes, '', 'Sources:', '');
    const seen = new Set();
    for (const s of [...m.legal.sources, ...m.vote.sources, ...m.implementation.sources]) {
      const key = `${s.name}|${s.url}`;
      if (!seen.has(key)) lines.push(`- ${link(s)}`);
      seen.add(key);
    }
    lines.push('', 'Financial follow-through:', '');
    for (const [kind, f] of Object.entries(m.financial_followup)) {
      const amount = f.status === 'documented'
        ? ` Actual amount: **${f.currency} ${f.amount.toLocaleString('en-US', { maximumFractionDigits: 20 })}**; period: ${f.period}; scope: ${f.scope}; accounting basis: ${f.accounting_basis}.${f.scope !== 'charge' ? ' This is context, not an amount attributed to this charge.' : ''}`
        : '';
      const sources = f.sources.length ? ` Sources: ${f.sources.map(link).join('; ')}.` : '';
      lines.push(`- **${kind.replaceAll('_', ' ')} — ${f.status}.** ${f.question}${amount}${f.next_document ? ` Next document: ${f.next_document}.` : ''} Publication date: ${f.expected_date ?? 'not established'}.${sources}`);
    }
    if (m.review_notes.length) lines.push('', 'Review notes:', '', ...m.review_notes.map(x => `- ${x}`));
  }
  lines.push('', '## Batch source editions', '', ...batch.sources.map(s => `- ${link(s)}${s.retrieved_at ? `; retrieved ${s.retrieved_at}` : ''}${s.sha256 ? `; SHA-256 \`${s.sha256}\`` : ''}.`), '',
    'Fingerprints identify the retrieved editions; the source PDFs themselves are not archived in this repository.', '',
    'Continue with the [coverage strategy](../product-cycle/COVERAGE_STRATEGY.md). Existing Vacaville business-license administration costs and Solano 1% property-tax apportionment remain separate unfinished tasks.', '');
  return lines.join('\n');
}

function main() {
  const check = process.argv.includes('--check');
  const files = fg.sync('_data/coverage/*.json', { cwd: root });
  if (!files.length) throw new Error('No election coverage batches found');
  for (const file of files) {
    const batch = JSON.parse(fs.readFileSync(path.join(root, file)));
    const errors = coverageErrors(batch);
    if (errors.length) throw new Error(`${file}:\n${errors.join('\n')}`);
    const outputs = [
      [path.join(root, 'research', `${batch.id}.md`), report(batch)],
      [path.join(root, 'downloads/coverage', `${batch.id}.json`), JSON.stringify(batch, null, 2) + '\n']
    ];
    if (check) {
      for (const [output, content] of outputs) {
        if (!fs.existsSync(output) || fs.readFileSync(output, 'utf8') !== content) {
          throw new Error(`Stale or missing ${path.relative(root, output)}; run npm run build:coverage`);
        }
      }
    }
    if (!check) {
      fs.mkdirSync(path.join(root, 'research'), { recursive: true });
      fs.mkdirSync(path.join(root, 'downloads/coverage'), { recursive: true });
      for (const [output, content] of outputs) fs.writeFileSync(output, content);
    }
    console.log(`${check ? 'Checked' : 'Built'} ${batch.id}: ${JSON.stringify(metrics(batch))}`);
  }
}

module.exports = { coverageErrors, metrics, report };
if (require.main === module) {
  try { main(); } catch (e) { console.error(e.message); process.exitCode = 1; }
}
