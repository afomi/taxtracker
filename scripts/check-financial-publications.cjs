const fs = require('node:fs');
const path = require('node:path');
const fg = require('fast-glob');
const Ajv = require('ajv/dist/2020');
const addFormats = require('ajv-formats');

const root = path.resolve(__dirname, '..');
const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);
const validate = ajv.compile(JSON.parse(fs.readFileSync(path.join(root, 'schema/financial-publications.schema.json'))));

function publicationErrors(batch) {
  if (!validate(batch)) return validate.errors.map(e => `${e.instancePath || '/'} ${e.message}`);
  const errors = [];
  const ids = new Set();
  const jurisdictions = new Set();
  if (batch.county.jurisdictional_id == null) errors.push('county identity is missing');
  const seenGov = batch.governments.some(g => g.jurisdictional_id === batch.county.jurisdictional_id && g.level === 'county');
  if (!seenGov) errors.push('the county government is missing from the register');
  for (const g of batch.governments) {
    if (ids.has(g.id)) errors.push(`duplicate government id ${g.id}`);
    ids.add(g.id);
    if (jurisdictions.has(g.jurisdictional_id)) errors.push(`duplicate jurisdictional_id ${g.jurisdictional_id}`);
    jurisdictions.add(g.jurisdictional_id);
    const roles = new Set(g.documents.filter(d => d.latest).map(d => d.role));
    if (!roles.has('acfr')) errors.push(`${g.id}: no latest ACFR, and the gap list must say why`);
    if (!roles.has('adopted_budget')) errors.push(`${g.id}: no latest adopted budget, and the gap list must say why`);
    if ((!roles.has('acfr') || !roles.has('adopted_budget')) && !g.gaps.length) errors.push(`${g.id}: a missing latest publication needs a gap`);
    for (const d of g.documents) {
      if (d.opened === 'pdf' && !d.url) errors.push(`${g.id}: pdf opening needs a document url`);
    }
  }
  if (batch.governments.filter(g => g.level === 'county').length !== 1) errors.push('exactly one county row');
  return errors.filter((e, i) => !(e.includes('no latest') && batch.governments.some(g => e.startsWith(`${g.id}:`) && g.gaps.length)));
}

function main() {
  const files = fg.sync('_data/financial_publications/*.json', { cwd: root }).sort();
  if (!files.length) throw new Error('No financial publication registers');
  const batches = files.map(file => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8')));
  const errors = [];
  const allIds = new Set();
  for (const [i, batch] of batches.entries()) {
    for (const e of publicationErrors(batch)) errors.push(`${files[i]}: ${e}`);
    for (const g of batch.governments) {
      if (allIds.has(g.jurisdictional_id)) errors.push(`${files[i]}: jurisdictional_id ${g.jurisdictional_id} repeats across registers`);
      allIds.add(g.jurisdictional_id);
    }
  }
  if (errors.length) throw new Error(errors.join('\n'));
  const governments = batches.reduce((n, b) => n + b.governments.length, 0);
  const documents = batches.reduce((n, b) => n + b.governments.reduce((m, g) => m + g.documents.length, 0), 0);
  const withLatestAcfr = batches.reduce((n, b) => n + b.governments.filter(g => g.documents.some(d => d.latest && d.role === 'acfr')).length, 0);
  const withLatestBudget = batches.reduce((n, b) => n + b.governments.filter(g => g.documents.some(d => d.latest && d.role === 'adopted_budget')).length, 0);
  console.log(`Checked ${batches.length} financial-publication registers; ${governments} governments; ${documents} documents; latest ACFR ${withLatestAcfr}; latest adopted budget ${withLatestBudget}.`);
}

module.exports = { publicationErrors };
if (require.main === module) {
  try { main(); } catch (e) { console.error(e.message); process.exitCode = 1; }
}
