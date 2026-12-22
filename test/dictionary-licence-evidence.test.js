'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const readJson = name => JSON.parse(fs.readFileSync(path.join(root, 'catalogue', name), 'utf8'));
const evidence = readJson('dictionary-licence-evidence.json');
const catalogue = readJson('dictionaries.json');
const page = fs.readFileSync(path.join(root, 'docs', 'licence-reviews', 'README.md'), 'utf8');

test('the licence evidence covers every catalogued dictionary at the pinned revision', () => {
  assert.equal(evidence.sourceRevision, catalogue.catalogueRevision);
  assert.equal(evidence.sourceRepository, catalogue.catalogueRepository);
  assert.deepEqual(
    evidence.entries.map(entry => [entry.id, entry.locale, entry.catalogueLicence]),
    catalogue.entries.map(entry => [entry.id, entry.locale, entry.license])
  );
});

test('the licence evidence clears no dictionary for distribution', () => {
  for (const entry of evidence.entries) assert.equal(entry.distributionCleared, false, entry.id);
  assert.match(page, /No dictionary is cleared for distribution/);
});

test('every finding is explained and points to the exact files that were read', () => {
  for (const entry of evidence.entries) {
    assert.ok(Object.hasOwn(evidence.findings, entry.finding), `${entry.id}: ${entry.finding}`);
    assert.ok(entry.note.length > 20, entry.id);
    assert.match(entry.rulesFileBlob, /^[0-9a-f]{40}$/, entry.id);
    assert.equal(entry.licenceFile === null, entry.licenceFileBlob === null, entry.id);
    if (entry.licenceFileBlob) assert.match(entry.licenceFileBlob, /^[0-9a-f]{40}$/, entry.id);
  }
});

test('the English (Australia) evidence is the same file that the candidate builder pins', () => {
  const pinned = readJson('dictionary-source-integrity.json').entries.find(entry => entry.id === 'en-au');
  const entry = evidence.entries.find(item => item.id === 'en-au');
  assert.equal(entry.licenceFileBlob, pinned.files.license);
  assert.equal(entry.rulesFileBlob, pinned.files['index.aff']);
});

test('the page for reviewers lists every dictionary that needs more than a routine review', () => {
  const counts = {};
  for (const entry of evidence.entries) {
    counts[entry.finding] = (counts[entry.finding] || 0) + 1;
    if (entry.finding !== 'terms-stated') assert.ok(page.includes(`(\`${entry.id}\`)`), entry.id);
  }
  for (const count of Object.values(counts)) assert.match(page, new RegExp(`\\| ${count} \\|`));
  assert.match(page, new RegExp(`\\*\\*${evidence.entries.length}\\*\\*`));
});
