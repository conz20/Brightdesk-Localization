'use strict';

const fs = require('node:fs');
const path = require('node:path');

// The ten customer products, plus the optional Suite launcher that also shows these words.
const INTERFACE_PRODUCTS = Object.freeze([
  'suite',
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
const SOURCE_LOCALE = 'en-AU';
const DETAILS = ['code', 'name', 'nativeName', 'direction', 'proofingCode'];
const COLLECTIONS = ['keys', 'windowWords'];

function fail(message) {
  throw new TypeError('Interface words: ' + message);
}

function isRecord(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function same(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** Object.fromEntries defines own properties, so a word such as "constructor" is safe. */
function sortedRecord(entries) {
  return Object.fromEntries([...entries].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
}

function blanks(text) {
  return [...text.matchAll(/\{\w+\}/g)]
    .map(match => match[0])
    .sort()
    .join(' ');
}

function wordingFor(entry, product) {
  if (typeof entry === 'string') return entry;
  return Object.hasOwn(entry.products, product) ? entry.products[product] : entry.shared;
}

function lookUp(catalogue, locale, collection, id, product) {
  const words = catalogue.locales[locale]?.[collection];
  if (!words || !Object.hasOwn(words, id)) return undefined;
  return wordingFor(words[id], product);
}

/** Keep the most common wording once; keep another wording only for the products that use it. */
function mergeWording(byProduct) {
  const counts = new Map();
  for (const text of byProduct.values()) counts.set(text, (counts.get(text) || 0) + 1);
  if (counts.size === 1) return [...counts.keys()][0];
  const most = Math.max(...counts.values());
  const shared = [...counts].find(([, count]) => count === most)[0];
  return {
    shared,
    products: Object.fromEntries([...byProduct].filter(([, text]) => text !== shared))
  };
}

/** Languages that list the same ids in the same order share one list. */
function groupIds(idsByLocale) {
  const groups = new Map();
  for (const [locale, ids] of idsByLocale) {
    const signature = JSON.stringify(ids);
    if (!groups.has(signature)) groups.set(signature, { locales: [], ids });
    groups.get(signature).locales.push(locale);
  }
  return [...groups.values()];
}

/**
 * Combine the language files of each app into one catalogue without losing any wording.
 * A recorded review survives only while the translation and its English are unchanged.
 */
function combineProducts(products, previous) {
  for (const product of Object.keys(products)) {
    if (!INTERFACE_PRODUCTS.includes(product)) fail('unknown product: ' + product + '.');
  }
  const details = new Map();
  const wording = new Map();
  const index = {
    schemaVersion: 1,
    sourceLocale: SOURCE_LOCALE,
    languages: [],
    products: {}
  };

  function add(locale, collection, id, product, text) {
    if (typeof text !== 'string') fail(product + ' ' + locale + ' ' + id + ' must be text.');
    if (!wording.has(locale)) wording.set(locale, { keys: new Map(), windowWords: new Map() });
    const words = wording.get(locale)[collection];
    if (!words.has(id)) words.set(id, new Map());
    words.get(id).set(product, text);
  }

  for (const product of INTERFACE_PRODUCTS.filter(item => Object.hasOwn(products, item))) {
    const files = products[product];
    const keyIds = [];
    const wordIds = [];
    for (const [locale, file] of Object.entries(files.languages)) {
      if (!same(Object.keys(file), [...DETAILS, 'translations']) || file.code !== locale) {
        fail(product + ' ' + locale + ' has unexpected language details.');
      }
      const own = Object.fromEntries(DETAILS.map(name => [name, file[name]]));
      if (!details.has(locale)) details.set(locale, own);
      else if (!same(details.get(locale), own)) {
        fail(product + ' ' + locale + ' language details differ from the other products.');
      }
      keyIds.push([locale, Object.keys(file.translations)]);
      for (const [id, text] of Object.entries(file.translations)) add(locale, 'keys', id, product, text);
    }
    for (const [locale, words] of Object.entries(files.windowWords)) {
      wordIds.push([locale, Object.keys(words)]);
      for (const [id, text] of Object.entries(words)) add(locale, 'windowWords', id, product, text);
    }
    index.products[product] = {
      revision: files.revision,
      keys: groupIds(keyIds),
      windowWords: groupIds(wordIds)
    };
  }

  index.languages = [...details.values()].sort((a, b) => (a.code < b.code ? -1 : 1));
  const locales = {};
  for (const { code } of index.languages) {
    locales[code] = {
      schemaVersion: 1,
      locale: code,
      reviewStatus: code === SOURCE_LOCALE ? 'source' : 'needs-review'
    };
    for (const collection of COLLECTIONS) {
      locales[code][collection] = sortedRecord(
        [...wording.get(code)[collection]].map(([id, byProduct]) => [id, mergeWording(byProduct)])
      );
    }
  }
  if (previous && same(previous.locales[SOURCE_LOCALE]?.keys, locales[SOURCE_LOCALE]?.keys)) {
    for (const [code, next] of Object.entries(locales)) {
      const before = previous.locales[code];
      if (before?.reviewStatus === 'reviewed' && COLLECTIONS.every(name => same(before[name], next[name]))) {
        locales[code] = before;
      }
    }
  }
  return { index, locales };
}

/**
 * Carry corrections made in this catalogue into newly read app files.
 * `base` holds the app files at the commits the catalogue was last imported from.
 */
function keepCorrections(catalogue, base, latest) {
  const conflicts = [];
  const result = structuredClone(latest);
  function merge(product, locale, before, corrected, words) {
    for (const [id, text] of Object.entries(corrected)) {
      if (!Object.hasOwn(before, id) || before[id] === text) continue;
      if (!Object.hasOwn(words, id) || words[id] === text) continue;
      if (words[id] === before[id]) words[id] = text;
      else conflicts.push(product + ' ' + locale + ' ' + id);
    }
  }
  for (const product of Object.keys(result)) {
    if (!catalogue.index.products[product]) continue;
    const corrected = exportProduct(catalogue, product);
    for (const [locale, file] of Object.entries(result[product].languages)) {
      merge(
        product,
        locale,
        base[product].languages[locale]?.translations || {},
        corrected.languages[locale]?.translations || {},
        file.translations
      );
    }
    for (const [locale, words] of Object.entries(result[product].windowWords)) {
      merge(product, locale, base[product].windowWords[locale] || {}, corrected.windowWords[locale] || {}, words);
    }
  }
  if (conflicts.length) fail('changed both here and in an app, so choose one wording: ' + conflicts.join('; ') + '.');
  return result;
}

/** Recreate the exact language files of one app. */
function exportProduct(catalogue, product) {
  const entry = catalogue.index.products[product];
  if (!entry) fail('unknown product: ' + product + '.');
  function collect(collection) {
    const output = [];
    for (const { locales, ids } of entry[collection]) {
      for (const locale of locales) {
        output.push([
          locale,
          Object.fromEntries(
            ids.map(id => {
              const text = lookUp(catalogue, locale, collection, id, product);
              if (text === undefined) fail(locale + ' is missing wording that ' + product + ' uses: ' + id + '.');
              return [id, text];
            })
          )
        ]);
      }
    }
    return sortedRecord(output);
  }
  const details = new Map(catalogue.index.languages.map(language => [language.code, language]));
  return {
    languages: Object.fromEntries(
      Object.entries(collect('keys')).map(([code, translations]) => [code, { ...details.get(code), translations }])
    ),
    windowWords: collect('windowWords')
  };
}

function validateLocale(catalogue, code) {
  const locale = catalogue.locales[code];
  if (!isRecord(locale) || locale.schemaVersion !== 1 || locale.locale !== code) {
    fail(code + ' does not have a valid version 1 file.');
  }
  const allowed = code === SOURCE_LOCALE ? ['source'] : ['needs-review', 'reviewed'];
  if (!allowed.includes(locale.reviewStatus)) fail(code + ' review status must be ' + allowed.join(' or ') + '.');
  if (locale.reviewStatus === 'reviewed') {
    const { reviewer, date } = locale.review || {};
    if (typeof reviewer !== 'string' || !reviewer.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      fail(code + ' is marked reviewed, so it must record a reviewer and date.');
    }
  } else if (Object.hasOwn(locale, 'review')) {
    fail(code + ' records a review but is not marked reviewed.');
  }
  for (const collection of COLLECTIONS) {
    if (!isRecord(locale[collection])) fail(code + ' ' + collection + ' must be an object.');
    for (const [id, entry] of Object.entries(locale[collection])) {
      const texts =
        typeof entry === 'string'
          ? [entry]
          : isRecord(entry) && isRecord(entry.products)
            ? [entry.shared, ...Object.values(entry.products)]
            : [];
      if (texts.length === 0 || texts.some(text => typeof text !== 'string' || !text.trim() || !text.isWellFormed())) {
        fail(code + ' has empty or broken wording for ' + id + '.');
      }
    }
  }
}

/** Refuse missing, empty, unused or damaged wording. This cannot judge whether a translation reads well. */
function validateInterfaceWords(catalogue) {
  const { index, locales } = catalogue;
  if (!isRecord(index) || index.schemaVersion !== 1 || index.sourceLocale !== SOURCE_LOCALE) {
    fail('the index must be schemaVersion 1 with source locale ' + SOURCE_LOCALE + '.');
  }
  const codes = index.languages.map(language => language.code);
  if (!same([...codes].sort(), Object.keys(locales).sort()))
    fail('the language list does not match the language files.');
  for (const language of index.languages) {
    if (Intl.getCanonicalLocales(language.code)[0] !== language.code)
      fail(language.code + ' is not a canonical language tag.');
    if (!['ltr', 'rtl'].includes(language.direction)) fail(language.code + ' direction must be ltr or rtl.');
    validateLocale(catalogue, language.code);
  }

  const used = new Map(codes.map(code => [code, { keys: new Set(), windowWords: new Set() }]));
  for (const [product, entry] of Object.entries(index.products)) {
    if (!INTERFACE_PRODUCTS.includes(product)) fail('unknown product: ' + product + '.');
    if (!/^[0-9a-f]{40}$/.test(entry.revision)) fail(product + ' must record the exact commit it came from.');
    for (const collection of COLLECTIONS) {
      for (const { locales: groupLocales, ids } of entry[collection]) {
        if (new Set(ids).size !== ids.length) fail(product + ' lists the same ' + collection + ' entry twice.');
        for (const code of groupLocales) {
          if (!used.has(code)) fail(product + ' uses an unlisted language: ' + code + '.');
          for (const id of ids) {
            const text = lookUp(catalogue, code, collection, id, product);
            if (text === undefined) fail(code + ' is missing wording that ' + product + ' uses: ' + id + '.');
            used.get(code)[collection].add(id);
            const source = collection === 'windowWords' ? id : lookUp(catalogue, SOURCE_LOCALE, 'keys', id, product);
            if (source !== undefined && blanks(source) !== blanks(text)) {
              fail(code + ' wording for ' + id + ' in ' + product + ' must keep the same {blanks} as the English.');
            }
          }
        }
      }
    }
  }
  for (const [code, collections] of used) {
    for (const collection of COLLECTIONS) {
      for (const id of Object.keys(locales[code][collection])) {
        if (!collections[collection].has(id)) fail(code + ' wording for ' + id + ' is not used by any product.');
      }
    }
  }
}

function varying(words) {
  return Object.keys(words).filter(id => typeof words[id] !== 'string');
}

function summarizeInterfaceWords(catalogue) {
  const { index, locales } = catalogue;
  const translationVaries = new Map();
  for (const { code } of index.languages) {
    for (const id of varying(locales[code].windowWords)) {
      translationVaries.set(id, [...(translationVaries.get(id) || []), code]);
    }
  }
  return {
    products: Object.entries(index.products).map(([product, entry]) => ({
      product,
      revision: entry.revision
    })),
    locales: index.languages.map(language => {
      const locale = locales[language.code];
      return {
        ...language,
        reviewStatus: locale.reviewStatus,
        review: locale.review,
        keys: Object.keys(locale.keys).length,
        windowWords: Object.keys(locale.windowWords).length,
        sameAsEnglish: Object.entries(locale.windowWords).filter(([id, entry]) => wordingFor(entry, '') === id).length
      };
    }),
    englishVaries: varying(locales[index.sourceLocale].keys),
    translationVaries: [...translationVaries].sort(([a], [b]) => (a < b ? -1 : 1))
  };
}

function cell(text) {
  return text.replaceAll('\\', '\\\\').replaceAll('|', '\\|').replaceAll('\n', ' ');
}

function languageRow(locale) {
  if (locale.reviewStatus === 'source') {
    return `| ${cell(locale.name)} | ${locale.code} | ${locale.keys} | Source | – | Source language |`;
  }
  const review = locale.reviewStatus === 'reviewed' ? 'Reviewed ' + locale.review.date : 'Needs review';
  return `| ${cell(locale.name)} | ${locale.code} | ${locale.keys} | ${locale.windowWords} | ${locale.sameAsEnglish} | ${review} |`;
}

function englishRow(id, entry) {
  const groups = new Map();
  for (const [product, text] of Object.entries(entry.products))
    groups.set(text, [...(groups.get(text) || []), product]);
  const others = [...groups].map(([text, products]) => `${cell(text)} (${products.join(', ')})`).join('<br>');
  return `| \`${id}\` | ${cell(entry.shared)} | ${others} |`;
}

function renderStatusPage(catalogue) {
  const summary = summarizeInterfaceWords(catalogue);
  const source = catalogue.locales[catalogue.index.sourceLocale];
  const translated = summary.locales.filter(locale => locale.reviewStatus !== 'source');
  const reviewed = translated.filter(locale => locale.reviewStatus === 'reviewed');
  return [
    '# Interface language status',
    '',
    '<!-- Generated by `npm run words:report`. Do not edit by hand. -->',
    '',
    `Brightdesk's interface wording is held here in ${summary.locales.length} languages: Australian English and ${translated.length} translations.`,
    `**${reviewed.length} of ${translated.length} translations have a recorded review by a speaker of the language.**`,
    '',
    'The automatic checks prove that nothing is missing, empty or damaged compared with what the apps use. They do not prove that a translation reads well.',
    '',
    '## Languages',
    '',
    '- **Menu entries** are looked up by name, such as `ribbon.home`. English, French, German and Spanish also hold wording for older screens, so a lower number does not by itself mean something is missing.',
    "- **Window words** are the words of each app's main window.",
    '- **Same as English** can be correct, such as "Format" in German, but is worth checking.',
    '',
    '| Language | Code | Menu entries | Window words | Same as English | Review |',
    '| --- | --- | ---: | ---: | ---: | --- |',
    ...summary.locales.map(languageRow),
    '',
    '## English wording that differs between apps',
    '',
    'Some differences are deliberate, because the Suite does a different job from the apps. Others are leftovers.',
    '',
    '| Entry | Most common wording | Other wording |',
    '| --- | --- | --- |',
    ...summary.englishVaries.map(id => englishRow(id, source.keys[id])),
    '',
    '## Window words translated differently between apps',
    '',
    'A difference can be right: "Record" is a database row in Database and a recording button in Decks. A reviewer should confirm each one.',
    '',
    '| English | Languages |',
    '| --- | --- |',
    ...summary.translationVaries.map(([id, codes]) => `| ${cell(id)} | ${codes.join(', ')} |`),
    '',
    '## Where the wording came from',
    '',
    '| App | Commit |',
    '| --- | --- |',
    ...summary.products.map(({ product, revision }) => `| ${product} | \`${revision}\` |`),
    ''
  ].join('\n');
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    throw new Error('Could not read ' + file + ': ' + error.message, {
      cause: error
    });
  }
}

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
}

function readFolder(folder) {
  return Object.fromEntries(
    fs
      .readdirSync(folder)
      .filter(name => name.endsWith('.json'))
      .sort()
      .map(name => [name.slice(0, -5), readJson(path.join(folder, name))])
  );
}

function readCatalogue(directory) {
  return {
    index: readJson(path.join(directory, 'index.json')),
    locales: readFolder(path.join(directory, 'words'))
  };
}

function writeCatalogue(directory, catalogue) {
  writeJson(path.join(directory, 'index.json'), catalogue.index);
  for (const [code, locale] of Object.entries(catalogue.locales)) {
    writeJson(path.join(directory, 'words', code + '.json'), locale);
  }
}

/** Read one app checkout. The Suite has no window-words folder. */
function readProductFiles(checkout) {
  const words = path.join(checkout, 'src', 'window-words');
  return {
    languages: readFolder(path.join(checkout, 'src', 'languages')),
    windowWords: fs.existsSync(words) ? readFolder(words) : {}
  };
}

/** Name every language file that differs between two sets of one app's files. */
function differingFiles(expected, files) {
  const differences = [];
  for (const [group, folder] of [
    ['languages', 'languages'],
    ['windowWords', 'window-words']
  ]) {
    const codes = new Set([...Object.keys(expected[group]), ...Object.keys(files[group])]);
    for (const code of [...codes].sort()) {
      if (!same(expected[group][code], files[group][code])) differences.push('src/' + folder + '/' + code + '.json');
    }
  }
  return differences;
}

/** Name every app language file whose content differs from this catalogue. */
function compareProduct(catalogue, product, files) {
  return differingFiles(exportProduct(catalogue, product), files);
}

/**
 * Work out which corrections made in this catalogue one app does not have yet.
 * Wording the app changed since the last import is left as the app has it.
 */
function findCorrections(catalogue, product, base, current) {
  const corrected = keepCorrections(catalogue, { [product]: base }, { [product]: current })[product];
  return { corrected, files: differingFiles(corrected, current) };
}

module.exports = {
  findCorrections,
  INTERFACE_PRODUCTS,
  combineProducts,
  keepCorrections,
  exportProduct,
  validateInterfaceWords,
  summarizeInterfaceWords,
  renderStatusPage,
  readCatalogue,
  writeCatalogue,
  writeJson,
  readProductFiles,
  compareProduct
};
