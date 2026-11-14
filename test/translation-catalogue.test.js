'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {
  validateTranslationCatalogue,
  createTranslationResolver,
  getLocaleFallbacks
} = require('../src/translation-catalogue');

function text(value) {
  return { kind: 'text', value };
}

function plural(argument, options) {
  return { kind: 'plural', argument, options };
}

function select(argument, options) {
  return { kind: 'select', argument, options };
}

function entry(source, translation, status, placeholders = {}) {
  return {
    source,
    ...(translation ? { translation } : {}),
    context: {
      meaning: 'A user-interface message used by a Brightdesk desktop product.',
      location: 'The relevant product toolbar or workspace.',
      tone: 'Clear and neutral.'
    },
    placeholders,
    status
  };
}

function catalogue(product, locale, messages, overrides) {
  return {
    schemaVersion: 1,
    locale,
    sourceLocale: 'en',
    product,
    messages,
    ...(overrides ? { overrides } : {})
  };
}

const saveSource = text('Save');
const countSource = plural('count', {
  one: '{count} item',
  other: '{count} items'
});
const saveEntry = entry(saveSource, null, 'source');
const countEntry = entry(countSource, null, 'source', {
  count: { type: 'integer', description: 'Number of items.' }
});

function resolverFixture() {
  const commonEnglish = catalogue('common', 'en', {
    'action.save': saveEntry,
    'items.count': countEntry
  });
  const commonFrench = catalogue('common', 'fr', {
    'action.save': entry(saveSource, text('Enregistrer'), 'reviewed'),
    'items.count': entry(countSource, plural('count', {
      one: '{count} élément',
      other: '{count} éléments'
    }), 'reviewed', {
      count: { type: 'integer', description: 'Number of items.' }
    }),
    'greeting.person': entry(
      select('gender', {
        female: 'Hello {name}',
        male: 'Hello {name}',
        other: 'Hello {name}'
      }),
      select('gender', {
        female: 'Bonjour, Mme {name}',
        male: 'Bonjour, M. {name}',
        other: 'Bonjour {name}'
      }),
      'reviewed',
      {
        gender: { type: 'string', description: 'The selected form of address.' },
        name: { type: 'string', description: 'Person display name.' }
      }
    )
  });
  const pagesEnglish = catalogue('pages', 'en', {
    'pages.new': entry(text('New page'), null, 'source')
  });
  const pagesFrench = catalogue('pages', 'fr', {
    'pages.new': entry(text('New page'), text('Nouvelle page'), 'reviewed')
  }, {
    'action.save': entry(saveSource, text('Enregistrer le document'), 'reviewed')
  });
  return createTranslationResolver({
    commonCatalogues: [commonEnglish, commonFrench],
    productCatalogues: [pagesEnglish, pagesFrench]
  });
}

test('validates a versioned common source catalogue with a canonical locale', () => {
  const result = validateTranslationCatalogue(catalogue('common', 'en', {
    'action.save': saveEntry
  }));
  assert.equal(result.product, 'common');
  assert.equal(result.locale, 'en');
  assert.equal(result.messageCount, 1);
});

test('rejects non-canonical locale tags instead of silently rewriting them', () => {
  const value = catalogue('common', 'fr-ca', { 'action.save': saveEntry });
  assert.throws(() => validateTranslationCatalogue(value), /canonical BCP 47/i);
});

test('rejects products outside the ten approved customer products', () => {
  const value = catalogue('mail', 'en', { 'action.save': saveEntry });
  assert.throws(() => validateTranslationCatalogue(value), /approved product/i);
});

test('rejects translations that omit or rename a source placeholder', () => {
  const value = catalogue('common', 'fr', {
    'greeting.person': entry(
      text('Hello {name}'),
      text('Bonjour'),
      'reviewed',
      { name: { type: 'string', description: 'Person name.' } }
    )
  });
  assert.throws(() => validateTranslationCatalogue(value), /placeholder parity/i);
});

test('requires plural messages to declare an other form and valid CLDR categories', () => {
  const missingOther = catalogue('common', 'fr', {
    'items.count': entry(plural('count', { one: '{count} article' }), null, 'source', {
      count: { type: 'integer', description: 'Number of items.' }
    })
  });
  assert.throws(() => validateTranslationCatalogue(missingOther), /other/i);

  const invalidCategory = catalogue('common', 'fr', {
    'items.count': entry(plural('count', {
      one: '{count} article',
      many: '{count} articles',
      other: '{count} articles',
      banana: '{count} articles'
    }), null, 'source', {
      count: { type: 'integer', description: 'Number of items.' }
    })
  });
  assert.throws(() => validateTranslationCatalogue(invalidCategory), /plural category/i);
});

test('requires reviewed or draft status to contain a translation value', () => {
  const value = catalogue('common', 'fr', {
    'action.save': entry(saveSource, null, 'reviewed')
  });
  assert.throws(() => validateTranslationCatalogue(value), /translation value/i);
});

test('uses an approved product override before the shared translation', () => {
  const resolver = resolverFixture();
  const result = resolver.resolveMessage({
    product: 'pages',
    locale: 'fr-CA',
    messageId: 'action.save'
  });
  assert.equal(result.text, 'Enregistrer le document');
  assert.equal(result.resolvedLocale, 'fr');
  assert.equal(result.sourceFallback, false);
  assert.equal(result.productOverride, true);
});

test('uses product-specific translations without changing common message ownership', () => {
  const resolver = resolverFixture();
  const result = resolver.resolveMessage({
    product: 'pages',
    locale: 'fr',
    messageId: 'pages.new'
  });
  assert.equal(result.text, 'Nouvelle page');
  assert.equal(result.status, 'reviewed');
});

test('uses a shared translation when no product override or product message exists', () => {
  const resolver = resolverFixture();
  const result = resolver.resolveMessage({
    product: 'pages',
    locale: 'fr',
    messageId: 'items.count',
    values: { count: 2 }
  });
  assert.equal(result.text, '2 éléments');
  assert.equal(result.productOverride, false);
});

test('falls back through regional parents and then to the English source', () => {
  assert.deepEqual(getLocaleFallbacks('zh-Hant-TW'), ['zh-Hant-TW', 'zh-Hant', 'zh']);
  const resolver = resolverFixture();
  const result = resolver.resolveMessage({
    product: 'pages',
    locale: 'de-AT',
    messageId: 'action.save'
  });
  assert.equal(result.text, 'Save');
  assert.equal(result.resolvedLocale, 'en');
  assert.equal(result.sourceFallback, true);
});

test('does not activate draft or needs-review translations', () => {
  const source = catalogue('common', 'en', {
    'action.save': saveEntry
  });
  const draft = catalogue('common', 'fr', {
    'action.save': entry(saveSource, text('Enregistrer'), 'draft')
  });
  const resolver = createTranslationResolver({ commonCatalogues: [source, draft] });
  const result = resolver.resolveMessage({
    product: 'pages',
    locale: 'fr',
    messageId: 'action.save'
  });
  assert.equal(result.text, 'Save');
  assert.equal(result.sourceFallback, true);
});

test('formats plural categories using the runtime CLDR rules and named values', () => {
  const resolver = resolverFixture();
  const one = resolver.resolveMessage({
    product: 'pages',
    locale: 'fr',
    messageId: 'items.count',
    values: { count: 1 }
  });
  const other = resolver.resolveMessage({
    product: 'pages',
    locale: 'fr',
    messageId: 'items.count',
    values: { count: 4 }
  });
  assert.equal(one.text, '1 élément');
  assert.equal(other.text, '4 éléments');
});

test('formats select variants and preserves placeholders', () => {
  const resolver = resolverFixture();
  const result = resolver.resolveMessage({
    product: 'pages',
    locale: 'fr',
    messageId: 'greeting.person',
    values: { gender: 'female', name: 'Alex' }
  });
  assert.equal(result.text, 'Bonjour, Mme Alex');
});

test('rejects missing, unexpected or incorrectly typed placeholder values', () => {
  const resolver = resolverFixture();
  assert.throws(() => resolver.resolveMessage({
    product: 'pages', locale: 'fr', messageId: 'items.count', values: {}
  }), /missing placeholder/i);
  assert.throws(() => resolver.resolveMessage({
    product: 'pages', locale: 'fr', messageId: 'items.count', values: { count: 'two' }
  }), /must be an integer/i);
  assert.throws(() => resolver.resolveMessage({
    product: 'pages', locale: 'fr', messageId: 'items.count', values: { count: 2, extra: true }
  }), /unexpected placeholder/i);
});

test('rejects product overrides whose source differs from the common message', () => {
  const common = catalogue('common', 'en', {
    'action.save': saveEntry
  });
  const pages = catalogue('pages', 'en', {}, {
    'action.save': entry(text('Store'), text('Store'), 'reviewed')
  });
  assert.throws(() => createTranslationResolver({
    commonCatalogues: [common],
    productCatalogues: [pages]
  }), /override source must match/i);
});

test('does not return message IDs or silently invent missing messages', () => {
  const resolver = resolverFixture();
  assert.throws(() => resolver.resolveMessage({
    product: 'pages', locale: 'fr', messageId: 'missing.message'
  }), /message ID is not present/i);
});

test('rejects duplicate product-locale catalogue registrations', () => {
  const english = catalogue('common', 'en', { 'action.save': saveEntry });
  assert.throws(() => createTranslationResolver({
    commonCatalogues: [english, structuredClone(english)]
  }), /duplicate catalogue/i);
});


test('publishes a versioned JSON Schema for the ten-product translation catalogue contract', () => {
  const schema = JSON.parse(fs.readFileSync(
    path.join(__dirname, '..', 'schemas', 'translation-catalogue.schema.json'),
    'utf8'
  ));
  assert.equal(schema.properties.schemaVersion.const, 1);
  assert.deepEqual(schema.properties.product.enum, [
    'common', 'pages', 'sheets', 'decks', 'notes', 'database',
    'forms', 'lists', 'planner', 'to-do', 'workspace'
  ]);
  assert.deepEqual(
    schema.$defs.messagePattern.oneOf.map(item => item.properties.kind.const).sort(),
    ['plural', 'select', 'text']
  );
});


test('validates the checked-in common English source catalogue and resolves it offline', () => {
  const sourceCatalogue = JSON.parse(fs.readFileSync(
    path.join(__dirname, '..', 'catalogue', 'translations', 'en', 'common.json'),
    'utf8'
  ));
  const validation = validateTranslationCatalogue(sourceCatalogue);
  assert.equal(validation.product, 'common');
  assert.equal(validation.locale, 'en');
  assert.equal(validation.messageCount, 22);

  const resolver = createTranslationResolver({ commonCatalogues: [sourceCatalogue] });
  const save = resolver.resolveMessage({
    product: 'pages',
    locale: 'en-AU',
    messageId: 'action.save'
  });
  const selected = resolver.resolveMessage({
    product: 'pages',
    locale: 'en-AU',
    messageId: 'items.selected',
    values: { count: 3 }
  });
  assert.equal(save.text, 'Save');
  assert.equal(save.sourceFallback, true);
  assert.equal(selected.text, '3 items selected');
  assert.equal(selected.sourceFallback, true);
  assert.equal(selected.resolvedLocale, 'en');
});
