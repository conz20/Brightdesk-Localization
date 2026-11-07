'use strict';

const APPROVED_LICENSES = new Set([
  'MIT', 'ISC', 'BSD', 'BSD-2-Clause', 'BSD-3-Clause', 'Apache-2.0',
  'GPL-2.0', 'GPL-2.0-only', 'GPL-2.0-or-later', 'GPL-3.0', 'GPL-3.0-only', 'GPL-3.0-or-later',
  'LGPL-2.1', 'LGPL-2.1-only', 'LGPL-2.1-or-later', 'LGPL-3.0', 'LGPL-3.0-only', 'LGPL-3.0-or-later',
  'AGPL-3.0', 'EUPL-1.1', 'LPPL-1.3c', 'SISSL', 'MPL-1.1', 'MPL-2.0',
  'CC0-1.0', 'CC-BY-3.0', 'CC-BY-4.0', 'CC-BY-SA-3.0', 'CC-BY-SA-4.0',
  'OFL-1.1', 'Unlicense', 'LicenseRef-Public-Domain', 'LicenseRef-SCOWL'
]);

const PACK_FILES = Object.freeze({
  aff: { path: 'dictionary.aff', maxBytes: 8 * 1024 * 1024 },
  dic: { path: 'dictionary.dic', maxBytes: 60 * 1024 * 1024 },
  license: { path: 'LICENSE.txt', maxBytes: 2 * 1024 * 1024 },
  attribution: { path: 'UPSTREAM_README.md', maxBytes: 1024 * 1024 }
});

function assertString(value, field, maxLength = 200) {
  if (typeof value !== 'string' || !value.trim() || value.length > maxLength) {
    throw new Error(`${field} must be non-empty text of at most ${maxLength} characters.`);
  }
}

function validateLicenseExpression(expression) {
  assertString(expression, 'Dictionary licence expression');
  const normalized = expression.trim().replace(/\s+/g, ' ');
  const parts = normalized.replace(/[()]/g, '').split(/\s+(?:OR|AND)\s+/);
  if (!parts.every(part => /^\\(?[A-Za-z0-9.+-]+\\)?$/.test(part)) ||
      identifiers.some(identifier => !APPROVED_LICENSES.has(identifier))) {
    throw new Error('Dictionary licence is not on the approved open-source/public-domain list.');
  }
  return normalized;
}

function validateDictionaryCatalogue(catalogue) {
  if (!catalogue || typeof catalogue !== 'object' || Array.isArray(catalogue)) {
    throw new Error('Dictionary catalogue must be a JSON object.');
  }
  if (catalogue.schemaVersion !== 1) throw new Error('Unsupported dictionary catalogue schema version.');
  assertString(catalogue.catalogueName, 'Catalogue name', 120);
  assertString(catalogue.catalogueRepository, 'Catalogue repository', 200);
  if (catalogue.catalogueRepository !== 'https://github.com/wooorm/dictionaries') {
    throw new Error('Dictionary catalogue repository is not the approved pinned source.');
  }
  if (typeof catalogue.catalogueRevision !== 'string' || !/^[a-f0-9]{40}$/.test(catalogue.catalogueRevision)) {
    throw new Error('Catalogue revision must be a 40-character commit SHA.');
  }
  if (typeof catalogue.catalogueSnapshotDate !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(catalogue.catalogueSnapshotDate) ||
      Number.isNaN(Date.parse(`${catalogue.catalogueSnapshotDate}T00:00:00Z`))) {
    throw new Error('Catalogue snapshot date must be a valid ISO calendar date.');
  }
  if (!Array.isArray(catalogue.entries) || catalogue.entries.length === 0) {
    throw new Error('Dictionary catalogue must contain at least one language entry.');
  }

  const ids = new Set();
  const locales = new Set();
  for (const [index, entry] of catalogue.entries.entries()) {
    const prefix = `Dictionary entry ${index + 1}`;
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) throw new Error(`${prefix} must be an object.`);
    if (typeof entry.id !== 'string' || !/^[a-z0-9-]{2,32}$/.test(entry.id)) throw new Error(`${prefix} has an invalid dictionary ID.`);
    if (ids.has(entry.id)) throw new Error(`Catalogue contains duplicate dictionary ID: ${entry.id}.`);
    ids.add(entry.id);
    if (typeof entry.locale !== 'string' || !/^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(entry.locale)) {
      throw new Error(`${prefix} has an invalid BCP 47 locale tag.`);
    }
    const localeKey = entry.locale.toLowerCase();
    if (locales.has(localeKey)) throw new Error(`Catalogue contains duplicate locale: ${entry.locale}.`);
    locales.add(localeKey);
    assertString(entry.name, `${prefix} name`, 120);
    assertString(entry.nativeName, `${prefix} native name`, 120);
    assertString(entry.sourcePackage, `${prefix} source package`, 120);
    if (typeof entry.sourceFolder !== 'string' || !/^[A-Za-z0-9-]{1,64}$/.test(entry.sourceFolder)) {
      throw new Error(`${prefix} has an invalid pinned source folder.`);
    }
    if (entry.sourceType !== 'hunspell') throw new Error(`${prefix} uses an unsupported dictionary source type.`);
    validateLicenseExpression(entry.license);
    assertString(entry.engineSupport, `${prefix} engine support status`, 120);
    if (entry.licenseSource !== undefined) {
      const source = entry.licenseSource;
      if (!source || source.kind !== 'bundled-standard-license') throw new Error(`${prefix} has an unsupported licence source.`);
      assertString(source.identifier, `${prefix} licence identifier`, 80);
      if (!APPROVED_LICENSES.has(source.identifier)) throw new Error(`${prefix} bundled licence is not approved.`);
      if (typeof source.file !== 'string' || !/^[A-Za-z0-9.-]+$/.test(source.file)) throw new Error(`${prefix} has an unsafe bundled licence filename.`);
      let sourceUrl; try { sourceUrl = new URL(source.url); } catch { sourceUrl = null; }
      if (!sourceUrl || sourceUrl.protocol !== 'https:') throw new Error(`${prefix} bundled licence source must use HTTPS.`);
    }
  }

  return {
    entryCount: catalogue.entries.length,
    uniqueLocales: locales.size,
    catalogueRevision: catalogue.catalogueRevision
  };
}

function validateDictionaryPackManifest(manifest, catalogue) {
  validateDictionaryCatalogue(catalogue);
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
    throw new Error('Dictionary pack manifest must be a JSON object.');
  }
  if (manifest.schemaVersion !== 1) throw new Error('Unsupported dictionary pack schema version.');
  const entry = catalogue.entries.find(item => item.id === manifest.packId);
  if (!entry) throw new Error('Dictionary pack ID is not in the pinned Brightdesk catalogue.');
  if (manifest.locale !== entry.locale || manifest.name !== entry.name) {
    throw new Error('Dictionary pack locale or name does not match the pinned catalogue.');
  }
  if (manifest.catalogueRevision !== catalogue.catalogueRevision ||
      manifest.upstreamRepository !== 'wooorm/dictionaries' ||
      manifest.upstreamRevision !== catalogue.catalogueRevision) {
    throw new Error('Dictionary pack source revision does not match the pinned catalogue.');
  }
  if (!manifest.engine || manifest.engine.name !== 'nspell' || manifest.engine.compatibility !== 'verified') {
    throw new Error('Dictionary pack engine compatibility must be verified before official distribution.');
  }
  if (!manifest.license || manifest.license.expression !== entry.license) {
    throw new Error('Dictionary pack licence expression does not match its catalogue entry.');
  }
  const expectedLicenseUrl = entry.licenseSource?.url ||
    `https://raw.githubusercontent.com/wooorm/dictionaries/${catalogue.catalogueRevision}/dictionaries/${entry.sourceFolder}/license`;
  if (manifest.license.sourceUrl !== expectedLicenseUrl) {
    throw new Error('Dictionary pack licence source does not match its pinned catalogue entry.');
  }
  if (!manifest.files || typeof manifest.files !== 'object' || Array.isArray(manifest.files)) {
    throw new Error('Dictionary pack must declare its four required files.');
  }
  const keys = Object.keys(manifest.files).sort();
  if (keys.join(',') !== Object.keys(PACK_FILES).sort().join(',')) {
    throw new Error('Dictionary pack must contain affix, dictionary, licence and attribution files.');
  }
  for (const [key, rule] of Object.entries(PACK_FILES)) {
    const file = manifest.files[key];
    if (!file || file.path !== rule.path) throw new Error(`Dictionary pack ${key} filename is invalid.`);
    if (!Number.isSafeInteger(file.size) || file.size <= 0 || file.size > rule.maxBytes) {
      throw new Error(`Dictionary pack ${key} file size is outside the supported limit.`);
    }
    if (typeof file.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(file.sha256)) {
      throw new Error(`Dictionary pack ${key} SHA-256 hash is missing or invalid.`);
    }
  }
  if (!manifest.distribution || manifest.distribution.channel !== 'brightdesk-official-update' ||
      manifest.distribution.repository !== 'connormolloy12/Brightdesk-Localization') {
    throw new Error('Dictionary packs must use the official Brightdesk update channel.');
  }
  const assetName = manifest.distribution.assetName;
  if (typeof assetName !== 'string' || !/^Brightdesk-Dictionary-[A-Za-z0-9-]+-[0-9]+\.[0-9]+\.[0-9]+\.bddict$/.test(assetName) ||
      /[\\\\/]/.test(assetName)) {
    throw new Error('Dictionary pack asset name is invalid.');
  }

  return { packId: entry.id, locale: entry.locale, fileCount: keys.length, assetName };
}

module.exports = {
  PACK_FILES,
  validateLicenseExpression,
  validateDictionaryCatalogue,
  validateDictionaryPackManifest
};
