'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');

const {
  buildDictionaryCandidate,
  gitBlobSha1
} = require('../scripts/build-dictionary-candidate');

const SOURCE_REVISION = '8cfea406b505e4d7df52d5a19bce525df98c54ab';
const FILES = {
  'index.aff': 'SET UTF-8\nSFX S Y 1\nSFX S 0 s .\n',
  'index.dic': '2\nword\nwords/S\n',
  license: 'Complete upstream attribution and licence evidence for the test fixture.\n',
  'readme.md': '# English (Australia)\nOriginal upstream contributor and source attribution.\n',
  'package.json': JSON.stringify({
    name: 'dictionary-en-au',
    version: '3.0.0',
    license: '(MIT AND BSD)',
    author: 'Upstream author',
    contributors: ['Upstream contributor']
  })
};

const ROOT_LICENSE = 'Upstream package MIT notice for package documentation and metadata.\n';

const entry = {
  id: 'en-au',
  locale: 'en-AU',
  name: 'English (Australia)',
  nativeName: 'English (Australia)',
  license: '(MIT AND BSD)',
  sourcePackage: 'dictionary-en-au',
  sourceFolder: 'en-AU',
  sourceType: 'hunspell',
  engineSupport: 'real-engine-test-passed-macos-arm64-only'
};

async function makeSource(t) {
  const repositoryRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'brightdesk-en-au-candidate-'));
  t.after(() => fs.rm(repositoryRoot, { recursive: true, force: true }));
  const sourceRoot = path.join(repositoryRoot, 'dictionaries', 'en-AU');
  await fs.mkdir(sourceRoot, { recursive: true });
  await fs.writeFile(path.join(repositoryRoot, 'license'), ROOT_LICENSE);
  for (const [name, content] of Object.entries(FILES)) {
    await fs.writeFile(path.join(sourceRoot, name), content);
  }
  return { repositoryRoot, sourceRoot };
}

function sourcePins() {
  return {
    ...Object.fromEntries(Object.entries(FILES).map(([name, content]) => [
      name,
      gitBlobSha1(Buffer.from(content, 'utf8'))
    ])),
    rootLicense: gitBlobSha1(Buffer.from(ROOT_LICENSE, 'utf8'))
  };
}

function readStoredZip(archive) {
  const files = new Map();
  let offset = 0;
  while (offset + 4 <= archive.length && archive.readUInt32LE(offset) === 0x04034b50) {
    const method = archive.readUInt16LE(offset + 8);
    const crc = archive.readUInt32LE(offset + 14);
    const compressedSize = archive.readUInt32LE(offset + 18);
    const uncompressedSize = archive.readUInt32LE(offset + 22);
    const fileNameLength = archive.readUInt16LE(offset + 26);
    const extraLength = archive.readUInt16LE(offset + 28);
    const nameStart = offset + 30;
    const dataStart = nameStart + fileNameLength + extraLength;
    const name = archive.subarray(nameStart, nameStart + fileNameLength).toString('utf8');
    const bytes = archive.subarray(dataStart, dataStart + compressedSize);
    assert.equal(method, 0, 'candidate archive must use safe uncompressed ZIP entries');
    assert.equal(compressedSize, uncompressedSize);
    files.set(name, { bytes: Buffer.from(bytes), crc });
    offset = dataStart + compressedSize;
  }
  assert.ok(files.size > 0, 'ZIP must contain entries');
  return files;
}

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

test('builds a candidate-only archive with exact source files and all upstream notices', async t => {
  const { repositoryRoot, sourceRoot } = await makeSource(t);
  const result = await buildDictionaryCandidate({
    entry,
    sourceRoot,
    sourceRepositoryRoot: repositoryRoot,
    sourceRevision: SOURCE_REVISION,
    catalogueRevision: SOURCE_REVISION,
    sourceFilePins: sourcePins()
  });

  assert.equal(result.fileName, 'Brightdesk-Dictionary-en-AU-candidate.zip');
  assert.equal(result.candidate.status, 'candidate-only');
  assert.equal(result.candidate.installable, false);
  assert.equal(result.candidate.id, 'en-au');
  assert.equal(result.candidate.locale, 'en-AU');
  assert.equal(result.candidate.sourceRevision, SOURCE_REVISION);
  assert.equal(result.sha256, crypto.createHash('sha256').update(result.archive).digest('hex'));

  const files = readStoredZip(result.archive);
  assert.deepEqual([...files.keys()].sort(), [
    'LICENSE.txt',
    'UPSTREAM_PACKAGE.json',
    'UPSTREAM_PACKAGE_LICENSE.txt',
    'UPSTREAM_README.md',
    'candidate.json',
    'index.aff',
    'index.dic'
  ]);
  assert.equal(files.get('index.aff').bytes.toString('utf8'), FILES['index.aff']);
  assert.equal(files.get('index.dic').bytes.toString('utf8'), FILES['index.dic']);
  assert.equal(files.get('LICENSE.txt').bytes.toString('utf8'), FILES.license);
  assert.equal(files.get('UPSTREAM_README.md').bytes.toString('utf8'), FILES['readme.md']);
  assert.equal(files.get('UPSTREAM_PACKAGE.json').bytes.toString('utf8'), FILES['package.json']);
  assert.equal(files.get('UPSTREAM_PACKAGE_LICENSE.txt').bytes.toString('utf8'), ROOT_LICENSE);
  assert.equal(files.has('manifest.json'), false, 'candidate must not be accepted by product bundle import');
  for (const item of files.values()) assert.equal(item.crc, crc32(item.bytes));
  const metadata = JSON.parse(files.get('candidate.json').bytes.toString('utf8'));
  assert.equal(metadata.installable, false);
  assert.equal(metadata.status, 'candidate-only');
});

test('refuses a changed repository-root MIT notice', async t => {
  const { repositoryRoot, sourceRoot } = await makeSource(t);
  await fs.appendFile(path.join(repositoryRoot, 'license'), 'changed\\n');
  await assert.rejects(buildDictionaryCandidate({
    entry,
    sourceRoot,
    sourceRepositoryRoot: repositoryRoot,
    sourceRevision: SOURCE_REVISION,
    catalogueRevision: SOURCE_REVISION,
    sourceFilePins: sourcePins()
  }), /source integrity.*root-license/i);
});

test('refuses a source checkout that does not match the pinned catalogue revision', async t => {
  const { repositoryRoot, sourceRoot } = await makeSource(t);
  await assert.rejects(buildDictionaryCandidate({
    entry,
    sourceRoot,
    sourceRepositoryRoot: repositoryRoot,
    sourceRevision: 'f'.repeat(40),
    catalogueRevision: SOURCE_REVISION,
    sourceFilePins: sourcePins()
  }), /source revision.*catalogue revision/i);
});

test('refuses a changed upstream file even when its filename is unchanged', async t => {
  const { repositoryRoot, sourceRoot } = await makeSource(t);
  await fs.appendFile(path.join(sourceRoot, 'index.dic'), 'changed\n');
  await assert.rejects(buildDictionaryCandidate({
    entry,
    sourceRoot,
    sourceRepositoryRoot: repositoryRoot,
    sourceRevision: SOURCE_REVISION,
    catalogueRevision: SOURCE_REVISION,
    sourceFilePins: sourcePins()
  }), /source integrity.*index\.dic/i);
});

test('refuses a source package whose declared licence differs from the Brightdesk catalogue', async t => {
  const { repositoryRoot, sourceRoot } = await makeSource(t);
  await fs.writeFile(path.join(sourceRoot, 'package.json'), JSON.stringify({
    name: 'dictionary-en-au',
    version: '3.0.0',
    license: 'Proprietary',
    author: 'Upstream author'
  }));
  const pins = sourcePins();
  pins['package.json'] = gitBlobSha1(await fs.readFile(path.join(sourceRoot, 'package.json')));
  await assert.rejects(buildDictionaryCandidate({
    entry,
    sourceRoot,
    sourceRepositoryRoot: repositoryRoot,
    sourceRevision: SOURCE_REVISION,
    catalogueRevision: SOURCE_REVISION,
    sourceFilePins: pins
  }), /source licence does not match/i);
});

test('refuses symbolic-link source files', async t => {
  const { repositoryRoot, sourceRoot } = await makeSource(t);
  const original = path.join(sourceRoot, 'index.aff');
  await fs.unlink(original);
  try {
    await fs.symlink(path.join(sourceRoot, 'index.dic'), original);
  } catch (error) {
    if (['EPERM', 'EACCES', 'ENOTSUP'].includes(error.code)) return t.skip('symbolic links are unavailable on this test platform');
    throw error;
  }
  await assert.rejects(buildDictionaryCandidate({
    entry,
    sourceRoot,
    sourceRepositoryRoot: repositoryRoot,
    sourceRevision: SOURCE_REVISION,
    catalogueRevision: SOURCE_REVISION,
    sourceFilePins: sourcePins()
  }), /regular file|symbolic link/i);
});
