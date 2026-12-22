'use strict';

const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const {
  INTERFACE_PRODUCTS,
  combineProducts,
  keepCorrections,
  findCorrections,
  exportProduct,
  validateInterfaceWords,
  renderStatusPage,
  readCatalogue,
  writeCatalogue,
  writeJson,
  readProductFiles,
  compareProduct
} = require('../src/interface-words');

const root = path.join(__dirname, '..');
const catalogueDir = path.join(root, 'catalogue', 'interface');
const statusPage = path.join(root, 'docs', 'INTERFACE_LANGUAGE_STATUS.md');
const usage = `Usage:
  node scripts/interface-words.js check [--apps <folder>]
  node scripts/interface-words.js report
  node scripts/interface-words.js import --apps <folder>
  node scripts/interface-words.js export --product <name> --output <folder>
  node scripts/interface-words.js apply --product <name> --app <folder>

The --apps folder holds a checkout of each app, named brightdesk-pages, brightdesk-suite and so on.`;

function findCheckout(apps, product) {
  const name = fs.readdirSync(apps).find(item => item.toLowerCase() === 'brightdesk-' + product);
  if (!name) throw new Error('No checkout of brightdesk-' + product + ' in ' + apps + '.');
  return path.join(apps, name);
}

function git(checkout, ...args) {
  return execFileSync('git', ['-C', checkout, ...args], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe']
  }).trim();
}

/** Read an app's language files as they were at one commit. */
function readProductFilesAt(checkout, revision) {
  try {
    git(checkout, 'cat-file', '-e', revision + '^{commit}');
  } catch {
    git(checkout, 'fetch', '--quiet', '--depth=1', 'origin', revision);
  }
  const read = folder =>
    Object.fromEntries(
      git(checkout, 'ls-tree', '--name-only', revision, folder + '/')
        .split('\n')
        .filter(name => name.endsWith('.json'))
        .map(name => [path.basename(name, '.json'), JSON.parse(git(checkout, 'show', revision + ':' + name))])
    );
  return { languages: read('src/languages'), windowWords: read('src/window-words') };
}

function importApps(apps) {
  let products = {};
  for (const product of INTERFACE_PRODUCTS) {
    const checkout = findCheckout(apps, product);
    if (git(checkout, 'status', '--porcelain', '--', 'src/languages', 'src/window-words')) {
      throw new Error('brightdesk-' + product + ' has uncommitted language changes, so its commit would be wrong.');
    }
    products[product] = {
      revision: git(checkout, 'rev-parse', 'HEAD'),
      ...readProductFiles(checkout)
    };
  }
  const previous = fs.existsSync(path.join(catalogueDir, 'index.json')) ? readCatalogue(catalogueDir) : undefined;
  if (previous) {
    const base = {};
    for (const [product, { revision }] of Object.entries(previous.index.products)) {
      base[product] = readProductFilesAt(findCheckout(apps, product), revision);
    }
    products = keepCorrections(previous, base, products);
  }
  const catalogue = combineProducts(products, previous);
  validateInterfaceWords(catalogue);
  writeCatalogue(catalogueDir, catalogue);
  fs.writeFileSync(statusPage, renderStatusPage(catalogue));
  console.log('Imported ' + INTERFACE_PRODUCTS.length + ' apps in ' + catalogue.index.languages.length + ' languages.');
}

function check(apps) {
  const catalogue = readCatalogue(catalogueDir);
  validateInterfaceWords(catalogue);
  console.log('Interface words are complete and undamaged in ' + catalogue.index.languages.length + ' languages.');
  if (!apps) return;
  for (const product of INTERFACE_PRODUCTS) {
    const differences = compareProduct(catalogue, product, readProductFiles(findCheckout(apps, product)));
    console.log(product + ': ' + (differences.length ? 'different: ' + differences.join(', ') : 'matches'));
    if (differences.length) process.exitCode = 1;
  }
}

function exportFiles(product, output) {
  const catalogue = readCatalogue(catalogueDir);
  validateInterfaceWords(catalogue);
  const files = exportProduct(catalogue, product);
  for (const [group, folder] of [
    ['languages', 'languages'],
    ['windowWords', 'window-words']
  ]) {
    for (const [code, value] of Object.entries(files[group]))
      writeJson(path.join(output, folder, code + '.json'), value);
  }
  console.log('Wrote the ' + product + ' language files to ' + output + '.');
}

/** Write corrections made here into one app's window words, and leave everything else in the app alone. */
function applyCorrections(product, app) {
  const catalogue = readCatalogue(catalogueDir);
  validateInterfaceWords(catalogue);
  const entry = catalogue.index.products[product];
  if (!entry) throw new Error('Unknown product: ' + product + '.');
  if (git(app, 'status', '--porcelain', '--', 'src/languages', 'src/window-words')) {
    throw new Error(product + ' has uncommitted language changes. Commit or undo them first.');
  }
  const { corrected, files } = findCorrections(
    catalogue,
    product,
    readProductFilesAt(app, entry.revision),
    readProductFiles(app)
  );
  const isWindowWords = file => file.startsWith('src/window-words/');
  for (const file of files.filter(isWindowWords)) {
    writeJson(path.join(app, file), corrected.windowWords[path.basename(file, '.json')]);
    console.log('Corrected ' + file);
  }
  for (const file of files.filter(name => !isWindowWords(name))) {
    console.log('Not changed, because people may already have this file installed: ' + file);
  }
  if (!files.length) console.log(product + ' already has every correction.');
}

function report() {
  const catalogue = readCatalogue(catalogueDir);
  validateInterfaceWords(catalogue);
  fs.writeFileSync(statusPage, renderStatusPage(catalogue));
  console.log('Updated docs/INTERFACE_LANGUAGE_STATUS.md.');
}

try {
  const {
    positionals: [command],
    values
  } = parseArgs({
    allowPositionals: true,
    options: {
      apps: { type: 'string' },
      product: { type: 'string' },
      output: { type: 'string' },
      app: { type: 'string' }
    }
  });
  if (command === 'check') check(values.apps);
  else if (command === 'report') report();
  else if (command === 'import' && values.apps) importApps(values.apps);
  else if (command === 'export' && values.product && values.output) exportFiles(values.product, values.output);
  else if (command === 'apply' && values.product && values.app) applyCorrections(values.product, values.app);
  else throw new Error(usage);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
