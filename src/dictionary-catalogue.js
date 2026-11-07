'use strict';

const APPROVED_LICENSES = new Set([
  'MIT', 'ISC', 'BSD', 'BSD-2-Clause', 'BSD-3-Clause', 'Apache-2.0',
  'GPL-2.0', 'GPL-2.0-only', 'GPL-2.0-or-later', 'GPL-3.0', 'GPL-3.0-only', 'GPL-3.0-or-later',
  'LGPL-2.1', 'LGPL-2.1-only', 'LGPL-2.1-or-later', 'LGPL-3.0', 'LGPL-3.0-only', 'LGPL-3.0-or-later',
  'AGPL-3.0', 'EUPL-1.1', 'LPPL-1.3c', 'SISSL', 'MPL-1.1', 'MPL-2.0',
  'CC0-1.0', 'CC-BY-3.0', 'CC-BY-4.0', 'CC-BY-SA-3.0', 'CC-BY-SA-4.0',
  'OFL-1.1', 'Unlicense', 'LicenseRef-Public-Domain', 'LicenseRef-SCOWL'
]);

const PACK_STATUSES = new Set(['not-built', 'licence-review', 'engine-review', 'unsupported', 'verified']);

function assertString(value, field, maxLength = 200) {
  if (typeof value !== 'string' || !value.trim() || value.length > maxLength) {
    throw new Error(field + ' must be non-empty text of at most ' + maxLength + ' characters.');
  }
}

function validateLicenseExpression(expression) {
  assertString(expression, 'Dictionary licence expression');
  const normalized = expression.trim().replace(/\s+/g, ' ');
  const tokens = [];
  let index = 0;

  while (index < normalized.length) {
    if (/\s/.test(normalized[index])) {
      index += 1;
      continue;
    }

    const remaining = normalized.slice(index);
    const character = normalized[index];
    if (character === '(' || character === ')') {
      tokens.push(character);
      index += 1;
      continue;
    }

    const operator = /^(?:AND|OR)\b/.exec(remaining);
    if (operator) {
      tokens.push(operator[0]);
      index += operator[0].length;
      continue;
    }

    const identifier = /^[A-Za-z0-9][A-Za-z0-9.+-]*/.exec(remaining);
    if (!identifier) {
      throw new Error('Dictionary licence expression syntax is invalid.');
    }
    if (!APPROVED_LICENSES.has(identifier[0])) {
      throw new Error('Dictionary licence is not on the approved open-source/public-domain list.');
    }
    tokens.push(identifier[0]);
    index += identifier[0].length;
  }

  let position = 0;

  function parseTerm() {
    const token = tokens[position];
    if (token === '(') {
      position += 1;
      if (tokens[position] === undefined || tokens[position] === ')') {
        throw new Error('Dictionary licence expression syntax is invalid.');
      }
      parseExpression();
      if (tokens[position] !== ')') {
        throw new Error('Dictionary licence expression syntax is invalid.');
      }
      position += 1;
      return;
    }

    if (token === undefined || token === ')' || token === 'AND' || token === 'OR') {
      throw new Error('Dictionary licence expression syntax is invalid.');
    }
    position += 1;
  }

  function parseExpression() {
    parseTerm();
    while (tokens[position] === 'AND' || tokens[position] === 'OR') {
      position += 1;
      parseTerm();
    }
  }

  parseExpression();
  if (position !== tokens.length) {
    throw new Error('Dictionary licence expression syntax is invalid.');
  }

  return normalized;
}

function validIsoDate(value) {
  if (typeof value !== 'string' || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function validateDictionaryCatalogue(catalogue) {
  if (!catalogue || typeof catalogue !== 'object' || Array.isArray(catalogue)) {
    throw new Error('Dictionary catalogue must be a JSON object.');
  }
  if (catalogue.schemaVersion !== 1) throw new Error('Unsupported dictionary catalogue schema version.');
  assertString(catalogue.catalogueName, 'Catalogue name', 120);
  if (catalogue.catalogueRepository !== 'https://github.com/wooorm/dictionaries') {
    throw new Error('Dictionary catalogue repository is not the approved pinned source.');
  }
  if (typeof catalogue.catalogueRevision !== 'string' || !/^[a-f0-9]{40}$/.test(catalogue.catalogueRevision)) {
    throw new Error('Catalogue revision must be a 40-character commit SHA.');
  }
  if (!validIsoDate(catalogue.catalogueSnapshotDate)) {
    throw new Error('Catalogue snapshot date must be a valid ISO calendar date.');
  }
  if (!Array.isArray(catalogue.entries) || catalogue.entries.length === 0) {
    throw new Error('Dictionary catalogue must contain at least one language entry.');
  }

  const ids = new Set();
  const locales = new Set();
  for (const [index, entry] of catalogue.entries.entries()) {
    const prefix = 'Dictionary entry ' + (index + 1);
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) throw new Error(prefix + ' must be an object.');
    if (typeof entry.id !== 'string' || !/^[a-z0-9-]{2,32}$/.test(entry.id)) {
      throw new Error(prefix + ' has an invalid dictionary ID.');
    }
    if (ids.has(entry.id)) throw new Error('Catalogue contains duplicate dictionary ID: ' + entry.id + '.');
    ids.add(entry.id);
    if (typeof entry.locale !== 'string' || !/^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(entry.locale)) {
      throw new Error(prefix + ' has an invalid BCP 47 locale tag.');
    }
    const localeKey = entry.locale.toLowerCase();
    if (locales.has(localeKey)) throw new Error('Catalogue contains duplicate locale: ' + entry.locale + '.');
    locales.add(localeKey);
    assertString(entry.name, prefix + ' name', 120);
    assertString(entry.nativeName, prefix + ' native name', 120);
    assertString(entry.sourcePackage, prefix + ' source package', 120);
    if (typeof entry.sourceFolder !== 'string' || !/^[A-Za-z0-9-]{1,64}$/.test(entry.sourceFolder)) {
      throw new Error(prefix + ' has an invalid pinned source folder.');
    }
    if (entry.sourceType !== 'hunspell') throw new Error(prefix + ' uses an unsupported dictionary source type.');
    validateLicenseExpression(entry.license);
    assertString(entry.engineSupport, prefix + ' engine support status', 120);
    if (entry.licenseSource !== undefined) {
      const source = entry.licenseSource;
      if (!source || source.kind !== 'bundled-standard-license') throw new Error(prefix + ' has an unsupported licence source.');
      assertString(source.identifier, prefix + ' licence identifier', 80);
      if (!APPROVED_LICENSES.has(source.identifier)) throw new Error(prefix + ' bundled licence is not approved.');
      if (typeof source.file !== 'string' || !/^[A-Za-z0-9.-]+$/.test(source.file)) {
        throw new Error(prefix + ' has an unsafe bundled licence filename.');
      }
      let sourceUrl;
      try { sourceUrl = new URL(source.url); } catch { sourceUrl = null; }
      if (!sourceUrl || sourceUrl.protocol !== 'https:') throw new Error(prefix + ' bundled licence source must use HTTPS.');
    }
  }

  return {
    entryCount: catalogue.entries.length,
    uniqueLocales: locales.size,
    catalogueRevision: catalogue.catalogueRevision
  };
}

function validateDictionaryPackIndex(index, catalogue) {
  const catalogueSummary = validateDictionaryCatalogue(catalogue);
  if (!index || typeof index !== 'object' || Array.isArray(index)) {
    throw new Error('Dictionary pack index must be a JSON object.');
  }
  if (index.schemaVersion !== 1) throw new Error('Unsupported dictionary pack index schema version.');
  if (index.catalogueRevision !== catalogue.catalogueRevision) {
    throw new Error('Dictionary pack index does not match the pinned catalogue revision.');
  }
  if (index.releaseRepository !== 'connormolloy12/Brightdesk-Localization' ||
      index.channel !== 'brightdesk-official-update') {
    throw new Error('Dictionary packs must use the official Brightdesk update channel.');
  }
  assertString(index.releaseVersion, 'Dictionary pack release version', 32);
  if (!/^[0-9]+\.[0-9]+\.[0-9]+(?:-[A-Za-z0-9.-]+)?$/.test(index.releaseVersion)) {
    throw new Error('Dictionary pack release version must use semantic versioning.');
  }
  if (!Array.isArray(index.entries) || index.entries.length !== catalogueSummary.entryCount) {
    throw new Error('Dictionary pack index must account for every catalogue language entry.');
  }

  const catalogueById = new Map(catalogue.entries.map(entry => [entry.id, entry]));
  const seen = new Set();
  let verifiedCount = 0;
  for (const record of index.entries) {
    if (!record || typeof record !== 'object' || Array.isArray(record)) throw new Error('Dictionary pack index entry must be an object.');
    const source = catalogueById.get(record.id);
    if (!source) throw new Error('Dictionary pack index contains an unknown dictionary ID: ' + record.id + '.');
    if (seen.has(record.id)) throw new Error('Dictionary pack index contains duplicate dictionary ID: ' + record.id + '.');
    seen.add(record.id);
    if (record.locale !== source.locale) throw new Error('Dictionary pack locale does not match its catalogue entry: ' + record.id + '.');
    if (!PACK_STATUSES.has(record.status)) throw new Error('Dictionary pack has an unsupported availability status: ' + record.status + '.');
    validateLicenseExpression(record.license);
    if (record.license !== source.license) throw new Error('Dictionary pack licence does not match its catalogue entry: ' + record.id + '.');

    if (record.status !== 'verified') {
      if (record.assetName !== undefined || record.assetSize !== undefined || record.sha256 !== undefined || record.verification !== undefined) {
        throw new Error('A dictionary pack cannot expose an installable asset before verification is complete.');
      }
      continue;
    }

    verifiedCount += 1;
    const expectedAssetSuffix = '-' + index.releaseVersion + '.bddict';
    if (typeof record.assetName !== 'string' ||
        !record.assetName.startsWith('Brightdesk-Dictionary-' + source.locale + '-') ||
        !record.assetName.endsWith(expectedAssetSuffix) ||
        record.assetName.includes('/') || record.assetName.includes('\\')) {
      throw new Error('Verified dictionary pack asset name or version is invalid: ' + record.id + '.');
    }
    if (!Number.isSafeInteger(record.assetSize) || record.assetSize <= 0 || record.assetSize > 100 * 1024 * 1024) {
      throw new Error('Verified dictionary pack asset size is outside the 100 MB limit: ' + record.id + '.');
    }
    if (typeof record.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(record.sha256)) {
      throw new Error('Verified dictionary pack must include a valid SHA-256 hash: ' + record.id + '.');
    }
    if (!record.engine || record.engine.name !== 'nspell' || record.engine.compatibility !== 'verified') {
      throw new Error('Dictionary pack engine compatibility must be verified before official distribution: ' + record.id + '.');
    }
    if (!record.verification || !validIsoDate(record.verification.verifiedDate) ||
        typeof record.verification.testSuiteCommit !== 'string' ||
        !/^[a-f0-9]{40}$/.test(record.verification.testSuiteCommit) ||
        !Number.isSafeInteger(record.verification.testCount) || record.verification.testCount < 1) {
      throw new Error('Verified dictionary pack must include dated, commit-linked compatibility test evidence: ' + record.id + '.');
    }
  }
  if (seen.size !== catalogueSummary.entryCount) {
    throw new Error('Dictionary pack index is missing one or more catalogue language entries.');
  }
  return {
    catalogueEntries: catalogueSummary.entryCount,
    indexedEntries: seen.size,
    verifiedPacks: verifiedCount,
    releaseVersion: index.releaseVersion
  };
}

module.exports = {
  PACK_STATUSES,
  validateLicenseExpression,
  validateDictionaryCatalogue,
  validateDictionaryPackIndex
};
