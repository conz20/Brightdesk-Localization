'use strict';

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');

const { combineProducts, writeCatalogue, writeJson } = require('../src/interface-words');

const root = path.join(__dirname, '..');

function git(folder, ...args) {
  // A test started from a Git hook must not write to the repository being committed.
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_')));
  const identity = ['-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false'];
  return execFileSync('git', ['-C', folder, ...identity, ...args], {
    encoding: 'utf8',
    env
  }).trim();
}

function menuFile(code, name, translations) {
  return {
    code,
    name,
    nativeName: name,
    direction: 'ltr',
    proofingCode: code,
    translations
  };
}

test('corrected menus and window words both reach the app, and newer app wording stays', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'brightdesk-apply-'));
  try {
    const app = path.join(directory, 'app');
    const german = path.join(app, 'src', 'languages', 'de-DE.json');
    const english = path.join(app, 'src', 'languages', 'en-AU.json');
    const words = path.join(app, 'src', 'window-words', 'de-DE.json');
    fs.mkdirSync(path.dirname(german), { recursive: true });
    fs.mkdirSync(path.dirname(words), { recursive: true });
    writeJson(
      english,
      menuFile('en-AU', 'English (Australia)', {
        'top.open': 'Open',
        'top.close': 'Close'
      })
    );
    writeJson(
      german,
      menuFile('de-DE', 'German', {
        'top.open': 'Offen',
        'top.close': 'Schließen'
      })
    );
    writeJson(words, { Record: 'Rekord', Print: 'Drucken' });
    git(app, 'init', '--quiet');
    git(app, 'add', '.');
    git(app, 'commit', '--quiet', '-m', 'wording');

    const localization = path.join(directory, 'localization');
    for (const file of ['scripts/interface-words.js', 'src/interface-words.js']) {
      fs.mkdirSync(path.dirname(path.join(localization, file)), {
        recursive: true
      });
      fs.copyFileSync(path.join(root, file), path.join(localization, file));
    }
    const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
    const catalogue = combineProducts({
      pages: {
        revision: git(app, 'rev-parse', 'HEAD'),
        languages: { 'de-DE': read(german), 'en-AU': read(english) },
        windowWords: { 'de-DE': read(words) }
      }
    });
    catalogue.locales['de-DE'].keys['top.open'] = 'Öffnen';
    catalogue.locales['de-DE'].windowWords.Record = 'Datensatz';
    writeCatalogue(path.join(localization, 'catalogue', 'interface'), catalogue);

    // The app changed another entry after the catalogue was last imported.
    writeJson(
      german,
      menuFile('de-DE', 'German', {
        'top.open': 'Offen',
        'top.close': 'Zumachen'
      })
    );
    git(app, 'commit', '--quiet', '-am', 'newer wording');
    const englishBefore = fs.readFileSync(english);

    const apply = () =>
      execFileSync(
        process.execPath,
        [path.join(localization, 'scripts', 'interface-words.js'), 'apply', '--product', 'pages', '--app', app],
        { encoding: 'utf8' }
      );
    apply();
    assert.deepEqual(
      read(german),
      menuFile('de-DE', 'German', {
        'top.open': 'Öffnen',
        'top.close': 'Zumachen'
      })
    );
    assert.deepEqual(read(words), { Record: 'Datensatz', Print: 'Drucken' });
    assert.deepEqual(fs.readFileSync(english), englishBefore);

    git(app, 'commit', '--quiet', '-am', 'corrections');
    assert.match(apply(), /already has every correction/);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
