'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const cataloguePath = path.join(__dirname, '..', 'catalogue', 'dictionaries.json');
const catalogue = JSON.parse(fs.readFileSync(cataloguePath, 'utf8'));
const {
  validateDictionaryCatalogue,
  validateDictionaryPackIndex
} = require('../src/dictionary-catalogue');

function makePackIndex() {
  return {
    schemaVersion: 1,
    catalogueRevision: catalogue.catalogueRevision,
    releaseVersion: '0.1.0',
    releaseRepository: 'conz20/Brightdesk-Localization',
    channel: 'brightdesk-official-update',
    entries: catalogue.entries.map(entry => ({
      id: entry.id,
      locale: entry.locale,
      status: 'not-built',
      license: entry.license
    }))
  };
}

test('the worldwide source catalogue preserves every unique pinned language entry', () => {
  const result = validateDictionaryCatalogue(catalogue);
  assert.equal(result.entryCount, 92);
  assert.equal(result.catalogueRevision, '8cfea406b505e4d7df52d5a19bce525df98c54ab');
  assert.equal(result.uniqueLocales, 92);
});

test('catalogue validation rejects duplicate language IDs and locale tags', () => {
  const duplicateId = structuredClone(catalogue);
  duplicateId.entries[1].id = duplicateId.entries[0].id;
  assert.throws(() => validateDictionaryCatalogue(duplicateId), /duplicate dictionary ID/i);

  const duplicateLocale = structuredClone(catalogue);
  duplicateLocale.entries[1].locale = duplicateLocale.entries[0].locale;
  assert.throws(() => validateDictionaryCatalogue(duplicateLocale), /duplicate locale/i);
});

test('catalogue validation rejects non-canonical BCP 47 locale casing', () => {
  const nonCanonicalRegion = structuredClone(catalogue);
  nonCanonicalRegion.entries.find(entry => entry.id === 'en-au').locale = 'en-au';
  assert.throws(() => validateDictionaryCatalogue(nonCanonicalRegion), /canonical BCP 47 casing/i);

  const nonCanonicalLanguage = structuredClone(catalogue);
  nonCanonicalLanguage.entries.find(entry => entry.id === 'en-au').locale = 'EN-AU';
  assert.throws(() => validateDictionaryCatalogue(nonCanonicalLanguage), /canonical BCP 47 casing/i);
});

test('catalogue validation rejects an unpinned upstream revision', () => {
  const unpinned = { ...catalogue, catalogueRevision: 'main' };
  assert.throws(() => validateDictionaryCatalogue(unpinned), /40-character commit SHA/i);
});

test('official pack index accounts for all languages without pretending unbuilt packs are installable', () => {
  const index = makePackIndex();
  const result = validateDictionaryPackIndex(index, catalogue);
  assert.equal(result.catalogueEntries, 92);
  assert.equal(result.indexedEntries, 92);
  assert.equal(result.verifiedPacks, 0);
});

test('verified dictionary packs require explicit redistribution clearance evidence', () => {
  const index = makePackIndex();
  const record = index.entries.find(item => item.id === 'en-au');
  record.status = 'verified';
  record.assetName = 'Brightdesk-Dictionary-en-AU-0.1.0.bddict';
  record.assetSize = 1024;
  record.sha256 = 'a'.repeat(64);
  record.engine = { name: 'hunspell', version: '1.7.6', compatibility: 'verified', segmentation: { name: 'icu4x', version: '2.4.0' } };
  record.verification = {
    verifiedDate: '2026-11-08',
    testSuiteCommit: 'b'.repeat(40),
    testCount: 1
  };

  assert.throws(
    () => validateDictionaryPackIndex(index, catalogue),
    /redistribution clearance/i
  );
});

test('verified language packs require a checksum, size, engine result and commit-linked tests', () => {
  const index = makePackIndex();
  const entry = catalogue.entries.find(item => item.id === 'en-au');
  const record = index.entries.find(item => item.id === entry.id);
  record.status = 'verified';
  record.assetName = 'Brightdesk-Dictionary-en-AU-0.1.0.bddict';
  record.assetSize = 1024 * 1024;
  record.sha256 = 'a'.repeat(64);
  record.engine = { name: 'hunspell', version: '1.7.6', compatibility: 'verified', segmentation: { name: 'icu4x', version: '2.4.0' } };
  record.licenseReview = {
    status: 'cleared',
    reviewedDate: '2026-11-08',
    reviewerRole: 'authorized-licence-reviewer',
    evidencePath: 'docs/licence-reviews/en-au.md',
    evidenceCommit: 'c'.repeat(40),
    evidenceSha256: 'e'.repeat(64),
    sourceRevision: catalogue.catalogueRevision,
    sourceLicense: record.license,
    redistributionAllowed: true,
    requiredNoticesIncluded: true
  };
  record.verification = {
    verifiedDate: '2026-11-08',
    testSuiteCommit: 'b'.repeat(40),
    engineCommit: 'd'.repeat(40),
    testCount: 12,
    platforms: ['windows', 'macos', 'linux']
  };
  const result = validateDictionaryPackIndex(index, catalogue);
  assert.equal(result.verifiedPacks, 1);
  assert.equal(result.indexedEntries, 92);
});

test('verified dictionary asset filenames must match the index release version', () => {
  const index = makePackIndex();
  const entry = catalogue.entries.find(item => item.id === 'en-au');
  const record = index.entries.find(item => item.id === entry.id);
  record.status = 'verified';
  record.assetName = 'Brightdesk-Dictionary-en-AU-0.2.0.bddict';
  record.assetSize = 1024;
  record.sha256 = 'a'.repeat(64);
  record.engine = { name: 'hunspell', version: '1.7.6', compatibility: 'verified', segmentation: { name: 'icu4x', version: '2.4.0' } };
  record.licenseReview = {
    status: 'cleared',
    reviewedDate: '2026-11-08',
    reviewerRole: 'authorized-licence-reviewer',
    evidencePath: 'docs/licence-reviews/en-au.md',
    evidenceCommit: 'c'.repeat(40),
    evidenceSha256: 'e'.repeat(64),
    sourceRevision: catalogue.catalogueRevision,
    sourceLicense: record.license,
    redistributionAllowed: true,
    requiredNoticesIncluded: true
  };
  record.verification = {
    verifiedDate: '2026-11-08',
    testSuiteCommit: 'b'.repeat(40),
    engineCommit: 'd'.repeat(40),
    testCount: 12,
    platforms: ['windows', 'macos', 'linux']
  };
  assert.throws(() => validateDictionaryPackIndex(index, catalogue), /asset name or version is invalid/i);
});

test('pack index rejects third-party runtime distribution', () => {
  const index = makePackIndex();
  index.channel = 'third-party-runtime-download';
  assert.throws(() => validateDictionaryPackIndex(index, catalogue), /official Brightdesk update channel/i);
});

test('unverified language packs cannot expose downloadable assets', () => {
  const index = makePackIndex();
  const record = index.entries.find(item => item.id === 'en-au');
  record.assetName = 'Brightdesk-Dictionary-en-AU-0.1.0.bddict';
  assert.throws(() => validateDictionaryPackIndex(index, catalogue), /before verification is complete/i);
});

test('verified language packs with a changed licence cannot be published', () => {
  const index = makePackIndex();
  const record = index.entries.find(item => item.id === 'en-au');
  record.license = 'Proprietary';
  assert.throws(() => validateDictionaryPackIndex(index, catalogue), /recognized|recognised|licence identifier/i);
});

test('licence expressions reject unmatched parentheses and misplaced operators', () => {
  const malformedExpressions = [
    '(MIT OR BSD',
    'MIT OR BSD)',
    'MIT) OR (BSD',
    'MIT OR ()',
    'MIT AND OR BSD',
    'MIT BSD'
  ];

  for (const expression of malformedExpressions) {
    const candidate = structuredClone(catalogue);
    candidate.entries[0].license = expression;
    assert.throws(
      () => validateDictionaryCatalogue(candidate),
      /licence expression syntax/i,
      'should reject malformed expression: ' + expression
    );
  }
});

