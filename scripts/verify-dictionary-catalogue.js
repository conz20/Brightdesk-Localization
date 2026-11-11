'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {
  validateDictionaryCatalogue,
  validateDictionaryPackIndex
} = require('../src/dictionary-catalogue');

const root = path.join(__dirname, '..');
const cataloguePath = path.join(root, 'catalogue', 'dictionaries.json');
const indexPath = path.join(root, 'catalogue', 'dictionary-pack-index.json');

const catalogue = JSON.parse(fs.readFileSync(cataloguePath, 'utf8'));
const packIndex = JSON.parse(fs.readFileSync(indexPath, 'utf8'));

const catalogueSummary = validateDictionaryCatalogue(catalogue);
const indexSummary = validateDictionaryPackIndex(packIndex, catalogue);

console.log('Pinned spelling dictionary entries: ' + catalogueSummary.entryCount);
console.log('Unique locale tags: ' + catalogueSummary.uniqueLocales);
console.log('Pinned upstream revision: ' + catalogueSummary.catalogueRevision);
console.log('Official language pack entries: ' + indexSummary.indexedEntries);
console.log('Verified, installable language packs: ' + indexSummary.verifiedPacks);
console.log('Release channel: ' + packIndex.channel);
