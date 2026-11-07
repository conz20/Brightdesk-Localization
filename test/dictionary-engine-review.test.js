'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const discovery = require('../catalogue/dictionary-source-discovery.json');
const review = require('../catalogue/dictionary-engine-review.json');
const catalogue = require('../catalogue/dictionaries.json');

const documentedSupported = new Set(review.engine.documentedSupportedDirectives);
const documentedUnsupported = new Set(review.engine.documentedNotSupportedDirectives);

test('static engine review stays pinned to the exact discovered source revision', () => {
  assert.equal(review.sourceRevision, discovery.sourceRevision);
  assert.equal(review.sourceRevision, 'c0865a85eb67dc377f2cf8e8fe2c4fa9e53f0dcb');
  assert.equal(review.engine.package, 'nspell');
  assert.equal(review.engine.version, '2.1.5');
  assert.match(review.engine.supportReferenceBlobSha, /^[a-f0-9]{40}$/);
});

test('every additional candidate has an exact static affix inventory and remains unverified', () => {
  assert.equal(review.candidateReviews.length, discovery.candidateEntries.length);
  const byId = new Map(discovery.candidateEntries.map(entry => [entry.id, entry]));
  const seen = new Set();

  for (const entry of review.candidateReviews) {
    assert.ok(byId.has(entry.id), 'engine review must refer to a discovered candidate');
    assert.equal(seen.has(entry.id), false, 'engine review candidate IDs must be unique');
    seen.add(entry.id);

    const source = byId.get(entry.id);
    assert.equal(entry.locale, source.locale);
    assert.equal(entry.affixFile, source.affixFile);
    assert.match(entry.affixBlobSha, /^[a-f0-9]{40}$/);
    assert.equal(entry.reviewStatus, 'static-review-only');
    assert.equal(entry.compatibility, 'not-tested');
    assert.ok(Array.isArray(entry.directives));
    assert.equal(new Set(entry.directives).size, entry.directives.length);

    const expectedUnsupported = entry.directives
      .filter(directive => documentedUnsupported.has(directive))
      .sort();
    assert.deepEqual([...entry.documentedNotSupportedFound].sort(), expectedUnsupported);

    const expectedUnlisted = entry.directives
      .filter(directive => !documentedSupported.has(directive) && !documentedUnsupported.has(directive))
      .sort();
    assert.deepEqual([...entry.unlistedDirectives].sort(), expectedUnlisted);
  }
});

test('Norwegian Bokmal and Nynorsk variants map only to their existing catalogue locales', () => {
  const byId = new Map(catalogue.entries.map(entry => [entry.id, entry]));
  const nb = review.regionalVariantReviews.find(entry => entry.id === 'no-nb');
  const nn = review.regionalVariantReviews.find(entry => entry.id === 'no-nn');

  assert.ok(nb);
  assert.ok(nn);
  assert.equal(nb.mapsToExistingCatalogueLocale, 'nb');
  assert.equal(nn.mapsToExistingCatalogueLocale, 'nn');
  assert.ok(byId.has('nb'));
  assert.ok(byId.has('nn'));
  assert.equal(nb.compatibility, 'not-tested');
  assert.equal(nn.compatibility, 'not-tested');
});

test('static scan totals are derived correctly and no candidate is presented as cleared', () => {
  const noOtherUnsupported = review.candidateReviews.filter(
    entry => entry.documentedNotSupportedFound.every(directive => directive === 'SET')
  ).length;
  const hasOtherUnsupported = review.candidateReviews.length - noOtherUnsupported;

  assert.equal(review.summary.additionalPrimaryLanguageCandidates, 27);
  assert.equal(review.summary.regionalLocaleVariants, 2);
  assert.equal(review.summary.candidatesWithNoDocumentedUnsupportedDirectivesOtherThanSet, noOtherUnsupported);
  assert.equal(review.summary.candidatesWithAtLeastOneDocumentedUnsupportedDirectiveOtherThanSet, hasOtherUnsupported);
  assert.equal(review.summary.compatibilityVerified, 0);
  assert.equal(review.summary.distributionCleared, 0);
  assert.equal(noOtherUnsupported, 14);
  assert.equal(hasOtherUnsupported, 13);
});

const licenseReview = require('../catalogue/dictionary-license-review.json');

test('additional language candidates remain blocked until licence evidence is cleared', () => {
  assert.equal(licenseReview.sourceRevision, discovery.sourceRevision);
  assert.equal(licenseReview.records.length, discovery.candidateEntries.length);
  assert.equal(licenseReview.summary.primaryLanguageCandidates, 27);
  assert.equal(licenseReview.summary.distributionCleared, 0);
  assert.equal(licenseReview.records.every(entry => entry.distributionCleared === false), true);

  for (const entry of licenseReview.records) {
    assert.equal(entry.finding.length > 0, true);
    assert.equal(entry.blockers.length > 0, true);
    assert.equal(discovery.candidateEntries.some(candidate => candidate.id === entry.id), true);
  }

  assert.equal(licenseReview.regionalVariantReviews.length, 1);
  assert.equal(licenseReview.regionalVariantReviews[0].distributionCleared, false);
});
