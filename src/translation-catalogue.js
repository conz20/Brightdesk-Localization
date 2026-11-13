'use strict';

const CUSTOMER_PRODUCTS = new Set([
  'pages',
  'sheets',
  'decks',
  'notes',
  'database',
  'forms',
  'lists',
  'planner',
  'to-do',
  'workspace'
]);
const PLURAL_CATEGORIES = new Set(['zero', 'one', 'two', 'few', 'many', 'other']);
const PLACEHOLDER_TYPES = new Set(['string', 'number', 'integer', 'boolean']);
const ENTRY_STATUSES = new Set(['source', 'missing', 'draft', 'needs-review', 'reviewed']);
const MESSAGE_ID = /^[a-z][a-z0-9]*(?:[._-][a-z0-9]+)*$/;
const PLACEHOLDER_NAME = /^[A-Za-z][A-Za-z0-9_]*$/;

function fail(message) {
  throw new TypeError('Translation catalogue: ' + message);
}

function isRecord(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function exactKeys(value, allowed, required, label) {
  if (!isRecord(value)) fail(label + ' must be an object.');
  for (const key of required) {
    if (!Object.hasOwn(value, key)) fail(label + '.' + key + ' is required.');
  }
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) fail(label + ' contains an unsupported property: ' + key + '.');
  }
}

function nonEmptyString(value, label) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    fail(label + ' must be a non-empty string.');
  }
}

function canonicalLocale(value, label = 'locale') {
  if (typeof value !== 'string' || value.length === 0 || value.trim() !== value) {
    fail(label + ' must be a canonical BCP 47 language tag.');
  }
  let canonical;
  try {
    const values = Intl.getCanonicalLocales(value);
    if (values.length !== 1) fail(label + ' must contain exactly one BCP 47 language tag.');
    canonical = values[0];
  } catch {
    fail(label + ' must be a canonical BCP 47 language tag.');
  }
  if (canonical !== value) {
    fail(label + ' must be a canonical BCP 47 language tag; expected ' + canonical + '.');
  }
  return canonical;
}

/**
 * Return a deterministic exact-to-parent locale fallback sequence.
 * Unicode/private-use extensions are tried exactly first, then the base name.
 */
function getLocaleFallbacks(locale) {
  const canonical = canonicalLocale(locale);
  let baseName;
  try {
    baseName = new Intl.Locale(canonical).baseName;
  } catch {
    fail('locale must be a canonical BCP 47 language tag.');
  }
  const output = [];
  if (canonical !== baseName) output.push(canonical);
  const subtags = baseName.split('-');
  for (let length = subtags.length; length > 0; length -= 1) {
    output.push(subtags.slice(0, length).join('-'));
  }
  return [...new Set(output)];
}

function placeholdersInText(value, label) {
  nonEmptyString(value, label);
  const names = new Set();
  const expression = /\{([A-Za-z][A-Za-z0-9_]*)\}/g;
  for (const match of value.matchAll(expression)) names.add(match[1]);
  if (value.replace(expression, '').includes('{') || value.replace(expression, '').includes('}')) {
    fail(label + ' contains malformed placeholder syntax.');
  }
  return names;
}

function validatePattern(pattern, placeholders, label) {
  if (!isRecord(pattern) || typeof pattern.kind !== 'string') {
    fail(label + ' must be a supported message pattern object.');
  }
  let names = new Set();
  if (pattern.kind === 'text') {
    exactKeys(pattern, ['kind', 'value'], ['kind', 'value'], label);
    names = placeholdersInText(pattern.value, label + '.value');
  } else if (pattern.kind === 'plural' || pattern.kind === 'select') {
    exactKeys(pattern, ['kind', 'argument', 'options'], ['kind', 'argument', 'options'], label);
    if (typeof pattern.argument !== 'string' || !PLACEHOLDER_NAME.test(pattern.argument)) {
      fail(label + '.argument must be a valid named placeholder.');
    }
    if (!isRecord(pattern.options) || !Object.hasOwn(pattern.options, 'other')) {
      fail(label + '.options must be an object containing an other form.');
    }
    for (const [key, value] of Object.entries(pattern.options)) {
      if (pattern.kind === 'plural' && !PLURAL_CATEGORIES.has(key)) {
        fail(label + ' contains an unsupported plural category: ' + key + '.');
      }
      if (pattern.kind === 'select' && !/^[A-Za-z0-9_-]+$/.test(key)) {
        fail(label + ' contains an invalid select option: ' + key + '.');
      }
      const optionNames = placeholdersInText(value, label + '.options.' + key);
      for (const name of optionNames) names.add(name);
    }
    names.add(pattern.argument);
    const argumentType = placeholders[pattern.argument]?.type;
    if (pattern.kind === 'plural' && !['number', 'integer'].includes(argumentType)) {
      fail(label + '.argument must reference a number or integer placeholder.');
    }
    if (pattern.kind === 'select' && !['string', 'boolean'].includes(argumentType)) {
      fail(label + '.argument must reference a string or boolean placeholder.');
    }
  } else {
    fail(label + '.kind must be text, plural or select.');
  }

  const declared = new Set(Object.keys(placeholders));
  if (names.size !== declared.size || [...names].some(name => !declared.has(name))) {
    fail(label + ' placeholder parity does not match the declared placeholders.');
  }
  return names;
}

function validateEntry(value, catalogue, label) {
  exactKeys(
    value,
    ['source', 'translation', 'context', 'placeholders', 'status'],
    ['source', 'context', 'placeholders', 'status'],
    label
  );
  if (!ENTRY_STATUSES.has(value.status)) {
    fail(label + '.status must be source, missing, draft, needs-review or reviewed.');
  }

  exactKeys(value.context, ['meaning', 'location', 'tone'], ['meaning', 'location', 'tone'], label + '.context');
  nonEmptyString(value.context.meaning, label + '.context.meaning');
  nonEmptyString(value.context.location, label + '.context.location');
  nonEmptyString(value.context.tone, label + '.context.tone');

  if (!isRecord(value.placeholders)) fail(label + '.placeholders must be an object.');
  for (const [name, placeholder] of Object.entries(value.placeholders)) {
    if (!PLACEHOLDER_NAME.test(name)) fail(label + ' has an invalid placeholder name: ' + name + '.');
    exactKeys(placeholder, ['type', 'description'], ['type', 'description'], label + '.placeholders.' + name);
    if (!PLACEHOLDER_TYPES.has(placeholder.type)) {
      fail(label + '.placeholders.' + name + '.type is unsupported.');
    }
    nonEmptyString(placeholder.description, label + '.placeholders.' + name + '.description');
  }

  validatePattern(value.source, value.placeholders, label + '.source');
  const hasTranslation = Object.hasOwn(value, 'translation');
  if (['source', 'missing'].includes(value.status) && hasTranslation) {
    fail(label + ' must not contain a translation value for status ' + value.status + '.');
  }
  if (['draft', 'needs-review', 'reviewed'].includes(value.status) && !hasTranslation) {
    fail(label + ' requires a translation value for status ' + value.status + '.');
  }
  if (hasTranslation) {
    validatePattern(value.translation, value.placeholders, label + '.translation');
    if (value.source.kind !== value.translation.kind
        || (['plural', 'select'].includes(value.source.kind)
          && value.source.argument !== value.translation.argument)) {
      fail(label + ' translation must preserve the source message pattern and argument contract.');
    }
  }
  if (value.status === 'source' && catalogue.locale !== catalogue.sourceLocale) {
    fail(label + ' may use source status only in the declared source locale.');
  }
}

function validateMessageMap(map, catalogue, label) {
  if (!isRecord(map)) fail(label + ' must be an object.');
  for (const [messageId, value] of Object.entries(map)) {
    if (!MESSAGE_ID.test(messageId)) fail(label + ' has an invalid stable message ID: ' + messageId + '.');
    validateEntry(value, catalogue, label + '.' + messageId);
  }
  return Object.keys(map).length;
}

/**
 * Validate one versioned shared or product translation catalogue.
 * A catalogue contains English source patterns and, when available, a reviewed
 * translation. Draft and missing values are retained as metadata, not activated.
 */
function validateTranslationCatalogue(value) {
  exactKeys(
    value,
    ['schemaVersion', 'locale', 'sourceLocale', 'product', 'messages', 'overrides'],
    ['schemaVersion', 'locale', 'sourceLocale', 'product', 'messages'],
    'catalogue'
  );
  if (value.schemaVersion !== 1) fail('schemaVersion must be 1.');
  const locale = canonicalLocale(value.locale, 'catalogue.locale');
  const sourceLocale = canonicalLocale(value.sourceLocale, 'catalogue.sourceLocale');
  if (typeof value.product !== 'string'
      || (value.product !== 'common' && !CUSTOMER_PRODUCTS.has(value.product))) {
    fail('product must be common or one of the ten approved product identifiers.');
  }
  const messageCount = validateMessageMap(value.messages, value, 'catalogue.messages');
  let overrideCount = 0;
  if (Object.hasOwn(value, 'overrides')) {
    if (value.product === 'common') fail('common catalogues cannot declare product overrides.');
    overrideCount = validateMessageMap(value.overrides, value, 'catalogue.overrides');
  }
  return { schemaVersion: 1, locale, sourceLocale, product: value.product, messageCount, overrideCount };
}

function stable(value) {
  if (Array.isArray(value)) return '[' + value.map(stable).join(',') + ']';
  if (isRecord(value)) {
    return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + stable(value[key])).join(',') + '}';
  }
  return JSON.stringify(value);
}

function addSource(sourceMap, messageId, entry, label) {
  const signature = stable(entry.source);
  const previous = sourceMap.get(messageId);
  if (previous !== undefined && previous !== signature) {
    fail(label + ' source English must remain identical across locale catalogues for message ' + messageId + '.');
  }
  sourceMap.set(messageId, signature);
}

function indexCatalogues(catalogues, expectedProduct, sourceLocales) {
  if (!Array.isArray(catalogues)) fail(expectedProduct + 'Catalogues must be an array.');
  const index = new Map();
  for (const catalogue of catalogues) {
    const result = validateTranslationCatalogue(catalogue);
    if (catalogue.product !== expectedProduct) {
      fail(expectedProduct + ' catalogues must use product ' + expectedProduct + '.');
    }
    if (!sourceLocales.has(result.sourceLocale)) {
      sourceLocales.add(result.sourceLocale);
    } else if (sourceLocales.size > 1) {
      fail('all catalogues must use the same sourceLocale.');
    }
    if (index.has(result.locale)) {
      fail('duplicate catalogue for ' + expectedProduct + ' and locale ' + result.locale + '.');
    }
    index.set(result.locale, catalogue);
  }
  return index;
}

function validateValues(values, placeholders) {
  if (!isRecord(values)) fail('message values must be an object.');
  for (const name of Object.keys(values)) {
    if (!Object.hasOwn(placeholders, name)) fail('unexpected placeholder value: ' + name + '.');
  }
  for (const [name, definition] of Object.entries(placeholders)) {
    if (!Object.hasOwn(values, name)) fail('missing placeholder value: ' + name + '.');
    const value = values[name];
    const valid = definition.type === 'string' ? typeof value === 'string'
      : definition.type === 'boolean' ? typeof value === 'boolean'
      : definition.type === 'integer' ? Number.isSafeInteger(value)
      : definition.type === 'number' ? typeof value === 'number' && Number.isFinite(value)
      : false;
    if (!valid) {
      const article = definition.type === 'integer' ? 'an' : 'a';
      fail('placeholder ' + name + ' must be ' + article + ' ' + definition.type + '.');
    }
  }
}

function renderPattern(pattern, values, placeholders, locale) {
  validateValues(values, placeholders);
  const numberFormat = new Intl.NumberFormat(locale);
  const formatValue = name => {
    const value = values[name];
    const type = placeholders[name].type;
    if (type === 'number' || type === 'integer') return numberFormat.format(value);
    return String(value);
  };
  const interpolate = value => value.replace(/\{([A-Za-z][A-Za-z0-9_]*)\}/g, (_match, name) => formatValue(name));

  if (pattern.kind === 'text') return interpolate(pattern.value);
  if (pattern.kind === 'plural') {
    const category = new Intl.PluralRules(locale, { type: 'cardinal' }).select(values[pattern.argument]);
    return interpolate(pattern.options[category] ?? pattern.options.other);
  }
  const choice = String(values[pattern.argument]);
  return interpolate(pattern.options[choice] ?? pattern.options.other);
}

/**
 * Create an offline-only lookup over checked-in common and product catalogues.
 *
 * Resolution order is exact locale then its regional/script parents: product
 * override, product-owned message, common message. Only reviewed translations
 * are activated. Missing/unreviewed values fall back to their English source.
 */
function createTranslationResolver({ commonCatalogues = [], productCatalogues = [] } = {}) {
  if (!Array.isArray(productCatalogues)) fail('productCatalogues must be an array.');
  const sourceLocales = new Set();
  const common = indexCatalogues(commonCatalogues, 'common', sourceLocales);
  if (common.size === 0) fail('at least one common catalogue is required.');
  const products = new Map();
  for (const product of CUSTOMER_PRODUCTS) {
    products.set(product, indexCatalogues(
      productCatalogues.filter(item => item.product === product),
      product,
      sourceLocales
    ));
  }
  for (const item of productCatalogues) {
    if (!CUSTOMER_PRODUCTS.has(item.product)) fail('product catalogue is not in the approved ten-product set.');
  }
  if (sourceLocales.size !== 1) fail('all catalogues must use the same sourceLocale.');
  const sourceLocale = [...sourceLocales][0];

  const sharedSources = new Map();
  for (const catalogue of common.values()) {
    for (const [messageId, value] of Object.entries(catalogue.messages)) {
      addSource(sharedSources, messageId, value, 'common catalogue');
    }
  }

  for (const [product, index] of products) {
    const productSources = new Map();
    for (const catalogue of index.values()) {
      for (const [messageId, value] of Object.entries(catalogue.messages)) {
        if (sharedSources.has(messageId)) {
          fail('product message ' + messageId + ' is already shared; declare an explicit override instead.');
        }
        addSource(productSources, messageId, value, product + ' catalogue');
      }
      for (const [messageId, value] of Object.entries(catalogue.overrides || {})) {
        if (!sharedSources.has(messageId)) {
          fail('product override ' + messageId + ' does not refer to a shared message.');
        }
        if (sharedSources.get(messageId) !== stable(value.source)) {
          fail('override source must match the common English source for message ' + messageId + '.');
        }
      }
    }
  }

  function findReviewed(index, locale, collection, messageId) {
    const catalogue = index.get(locale);
    const entry = catalogue?.[collection]?.[messageId];
    return entry && entry.status === 'reviewed' && entry.translation ? { entry, catalogue } : null;
  }

  function findSource(index, locale, collection, messageId) {
    const catalogue = index.get(locale);
    const entry = catalogue?.[collection]?.[messageId];
    return entry ? { entry, catalogue } : null;
  }

  function resolveMessage({ product, locale, messageId, values = {} } = {}) {
    if (!CUSTOMER_PRODUCTS.has(product)) fail('product must be one of the ten approved customer products.');
    if (typeof messageId !== 'string' || !MESSAGE_ID.test(messageId)) fail('messageId must be a valid stable message ID.');
    const requestedLocale = canonicalLocale(locale);
    const productIndex = products.get(product);
    const candidates = getLocaleFallbacks(requestedLocale);

    for (const candidate of candidates) {
      const choices = [
        findReviewed(productIndex, candidate, 'overrides', messageId),
        findReviewed(productIndex, candidate, 'messages', messageId),
        findReviewed(common, candidate, 'messages', messageId)
      ];
      const selected = choices.find(Boolean);
      if (selected) {
        return {
          text: renderPattern(selected.entry.translation, values, selected.entry.placeholders, candidate),
          messageId,
          product,
          requestedLocale,
          resolvedLocale: candidate,
          status: 'reviewed',
          sourceFallback: false,
          productOverride: selected === choices[0]
        };
      }
    }

    const sourceChoices = [
      findSource(productIndex, sourceLocale, 'overrides', messageId),
      findSource(productIndex, sourceLocale, 'messages', messageId),
      findSource(common, sourceLocale, 'messages', messageId)
    ];
    const selectedSource = sourceChoices.find(Boolean);
    if (!selectedSource) fail('message ID is not present in a source or translation catalogue: ' + messageId + '.');
    return {
      text: renderPattern(selectedSource.entry.source, values, selectedSource.entry.placeholders, sourceLocale),
      messageId,
      product,
      requestedLocale,
      resolvedLocale: sourceLocale,
      status: 'source',
      sourceFallback: true,
      productOverride: sourceChoices[0] === selectedSource
    };
  }

  return Object.freeze({ resolveMessage });
}

module.exports = {
  validateTranslationCatalogue,
  createTranslationResolver,
  getLocaleFallbacks
};
