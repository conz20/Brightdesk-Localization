'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const cataloguePath = path.join(__dirname, '..', 'catalogue', 'dictionaries.json');
const catalogue = JSON.parse(fs.readFileSync(cataloguePath, 'utf8'));
const {
  validateDictionaryCatalogue,
  validateDictionaryPackManifest
} = require('../src/dictionary-catalogue');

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

test('catalogue validation rejects an unpinned upstream revision', () => {
  const unpinned = { ...catalogue, catalogueRevision: 'main' };
  assert.throws(() => validateDictionaryCatalogue(unpinned), /40-character commit SHA/i);
});

test('official pack manifests must match the catalogue and contain four hashed assets', () => {
  const entry = catalogue.entries.find(item => item.id === 'en-au');
  const manifest = {
    schemaVersion: 1,
    packId: entry.id,
    locale: entry.locale,
    name: entry.name,
    catalogueRevision: catalogue.catalogueRevision,
    upstreamRepository: 'wooorm/dictionaries',
    upstreamRevision: catalogue.catalogueRevision,
    engine: { name: 'nspell', compatibility: 'verified' },
    license: { expression: entry.license, sourceUrl: `https://raw.githubusercontent.com/wooorm/dictionaries/${catalogue.catalogueRevision}/dictionaries/${entry.sourceFolder}/license` },
    files: {
      aff: { path: 'dictionary.aff', size: 128, sha256: 'a'.repeat(64) },
      dic: { path: 'dictionary.dic', size: 2048, sha256: 'b'.repeat(64) },
      license: { path: 'LICENSE.txt', size: 512, sha256: 'c'.repeat(64) },
      attribution: { path: 'UPSTREAM_README.md', size: 256, sha256: 'd'.repeat(64) }
    },
    distribution: { channel: 'brightdesk-official-update', repository: 'connormolloy12/Brightdesk-Localization', assetName: 'Brightdesk-Dictionary-en-AU-1.0.0.bddict' }
  };
  const result = validateDictionaryPackManifest(manifest, catalogue);
  assert.equal(result.locale, 'en-AU');
  assert.equal(result.fileCount, 4);
});

test('official pack manifests reject third-party runtime distribution and missing licence evidence', () => {
  const entry = catalogue.entries.find(item => item.id === 'en-au');
  const manifest = {
    schemaVersion: 1,
    packId: entry.id,
    locale: entry.locale,
    name: entry.name,
    catalogueRevision: catalogue.catalogueRevision,
    upstreamRepository: 'wooorm/dictionaries',
    upstreamRevision: catalogue.catalogueRevision,
    engine: { name: 'nspell', compatibility: 'verified' },
    license: { expression: entry.license, sourceUrl: `https://raw.githubusercontent.com/wooorm/dictionaries/${catalogue.catalogueRevision}/dictionaries/${entry.sourceFolder}/license` },
    files: {
      aff: { path: 'dictionary.aff', size: 128, sha256: 'a'.repeat(64) },
      dic: { path: 'dictionary.dic', size: 2048, sha256: 'b'.repeat(64) },
      license: { path: 'LICENSE.txt', size: 512, sha256: 'c'.repeat(64) },
      attribution: { path: 'UPSTREAM_README.md', size: 256, sha256: 'd'.repeat(64) }
    },
    distribution: { channel: 'third-party-runtime-download', assetName: 'dictionary.bddict' }
  };
  assert.throws(() => validateDictionaryPackManifest(manifest, catalogue), /official Brightdesk update channel/i);

  manifest.distribution.channel = 'brightdesk-official-update';
  delete manifest.files.license;
  assert.throws(() => validateDictionaryPackManifest(manifest, catalogue), /licence/i);
});
