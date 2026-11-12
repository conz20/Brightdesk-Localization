'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const SOURCE_REPOSITORY = 'https://github.com/wooorm/dictionaries';
const SOURCE_FILES = Object.freeze([
  { name: 'index.aff', archiveName: 'index.aff', maxBytes: 8 * 1024 * 1024 },
  { name: 'index.dic', archiveName: 'index.dic', maxBytes: 60 * 1024 * 1024 },
  { name: 'license', archiveName: 'LICENSE.txt', maxBytes: 2 * 1024 * 1024 },
  { name: 'readme.md', archiveName: 'UPSTREAM_README.md', maxBytes: 1024 * 1024 },
  { name: 'package.json', archiveName: 'UPSTREAM_PACKAGE.json', maxBytes: 64 * 1024 }
]);
const PACKAGE_LICENSE_FILE = Object.freeze({
  name: 'root-license',
  relativePath: 'license',
  archiveName: 'UPSTREAM_PACKAGE_LICENSE.txt',
  maxBytes: 2 * 1024 * 1024
});
const MAX_CANDIDATE_BYTES = 80 * 1024 * 1024;
const MAX_ARCHIVE_ENTRIES = 16;

function gitBlobSha1(bytes) {
  const value = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes);
  const header = Buffer.from('blob ' + value.length + '\0', 'utf8');
  return crypto.createHash('sha1').update(header).update(value).digest('hex');
}

function sha256(bytes) {
  return crypto.createHash('sha256').update(bytes).digest('hex');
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

function safeArchiveName(value) {
  return typeof value === 'string' &&
    /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(value) &&
    !value.includes('..') &&
    !value.endsWith('.') &&
    !value.endsWith(' ');
}

function createStoredZip(entries) {
  if (!Array.isArray(entries) || entries.length < 1 || entries.length > MAX_ARCHIVE_ENTRIES) {
    throw new Error('The dictionary candidate archive has an invalid entry count.');
  }

  const names = new Set();
  const localParts = [];
  const centralParts = [];
  let localOffset = 0;

  for (const entry of entries) {
    if (!entry || !safeArchiveName(entry.name) || names.has(entry.name) ||
        !Buffer.isBuffer(entry.bytes)) {
      throw new Error('The dictionary candidate archive contains an invalid or duplicate file entry.');
    }
    names.add(entry.name);

    const fileName = Buffer.from(entry.name, 'utf8');
    const bytes = entry.bytes;
    if (bytes.length > 0xffffffff) {
      throw new Error('A dictionary candidate archive entry is too large for ZIP32.');
    }
    const checksum = crc32(bytes);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(0, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0x0021, 12);
    local.writeUInt32LE(checksum, 14);
    local.writeUInt32LE(bytes.length, 18);
    local.writeUInt32LE(bytes.length, 22);
    local.writeUInt16LE(fileName.length, 26);
    local.writeUInt16LE(0, 28);
    localParts.push(local, fileName, bytes);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(0, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0x0021, 14);
    central.writeUInt32LE(checksum, 16);
    central.writeUInt32LE(bytes.length, 20);
    central.writeUInt32LE(bytes.length, 24);
    central.writeUInt16LE(fileName.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(localOffset, 42);
    centralParts.push(central, fileName);

    localOffset += local.length + fileName.length + bytes.length;
    if (localOffset > 0xffffffff) {
      throw new Error('The dictionary candidate archive exceeds the ZIP32 size limit.');
    }
  }

  const centralDirectory = Buffer.concat(centralParts);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralDirectory.length, 12);
  end.writeUInt32LE(localOffset, 16);
  end.writeUInt16LE(0, 20);

  const archive = Buffer.concat([...localParts, centralDirectory, end]);
  if (archive.length > MAX_CANDIDATE_BYTES) {
    throw new Error('The complete dictionary candidate archive exceeds the permitted size.');
  }
  return archive;
}

function decodeUtf8(bytes, name) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch (error) {
    throw new Error('The pinned upstream ' + name + ' file is not valid UTF-8.', { cause: error });
  }
}

async function readPinnedSourceFile(sourceRoot, sourceFile, sourceFilePins) {
  const expectedBlob = sourceFilePins[sourceFile.name];
  if (typeof expectedBlob !== 'string' || !/^[a-f0-9]{40}$/.test(expectedBlob)) {
    throw new Error('The pinned source integrity record is missing the Git blob SHA for ' + sourceFile.name + '.');
  }

  const candidatePath = path.join(sourceRoot, sourceFile.relativePath || sourceFile.name);
  const info = await fs.lstat(candidatePath);
  if (info.isSymbolicLink() || !info.isFile()) {
    throw new Error('The upstream ' + sourceFile.name + ' source must be a regular file, not a symbolic link.');
  }
  if (info.size < 1 || info.size > sourceFile.maxBytes) {
    throw new Error('The upstream ' + sourceFile.name + ' source is empty or exceeds its permitted size.');
  }

  const realPath = await fs.realpath(candidatePath);
  if (path.dirname(realPath) !== sourceRoot) {
    throw new Error('The upstream ' + sourceFile.name + ' source escaped its pinned dictionary folder.');
  }
  const bytes = await fs.readFile(realPath);
  const actualBlob = gitBlobSha1(bytes);
  if (actualBlob !== expectedBlob) {
    throw new Error('The upstream source integrity check failed for ' + sourceFile.name + '.');
  }

  return {
    name: sourceFile.name,
    archiveName: sourceFile.archiveName,
    bytes,
    gitBlobSha1: actualBlob,
    sha256: sha256(bytes),
    size: bytes.length
  };
}

async function buildDictionaryCandidate({
  entry,
  sourceRoot,
  sourceRepositoryRoot,
  sourceRevision,
  catalogueRevision,
  sourceFilePins
} = {}) {
  if (!entry || entry.id !== 'en-au' || entry.locale !== 'en-AU' ||
      entry.sourceFolder !== 'en-AU' || entry.sourcePackage !== 'dictionary-en-au' ||
      entry.sourceType !== 'hunspell') {
    throw new Error('The first private candidate builder is restricted to the pinned English (Australia) dictionary.');
  }
  if (typeof sourceRevision !== 'string' || !/^[a-f0-9]{40}$/.test(sourceRevision) ||
      typeof catalogueRevision !== 'string' || !/^[a-f0-9]{40}$/.test(catalogueRevision) ||
      sourceRevision !== catalogueRevision) {
    throw new Error('The upstream source revision must exactly match the pinned catalogue revision.');
  }
  if (typeof sourceRoot !== 'string' || !sourceRoot.trim() ||
      typeof sourceRepositoryRoot !== 'string' || !sourceRepositoryRoot.trim()) {
    throw new Error('The pinned upstream dictionary folder and repository root are required.');
  }

  const requestedRepositoryRoot = path.resolve(sourceRepositoryRoot);
  const repositoryRootInfo = await fs.lstat(requestedRepositoryRoot);
  if (repositoryRootInfo.isSymbolicLink() || !repositoryRootInfo.isDirectory()) {
    throw new Error('The pinned upstream repository root must be a real directory.');
  }
  const realRepositoryRoot = await fs.realpath(requestedRepositoryRoot);

  const requestedRoot = path.resolve(sourceRoot);
  const rootInfo = await fs.lstat(requestedRoot);
  if (rootInfo.isSymbolicLink() || !rootInfo.isDirectory()) {
    throw new Error('The pinned dictionary source root must be a real directory.');
  }
  const realRoot = await fs.realpath(requestedRoot);
  const loaded = [];
  for (const sourceFile of SOURCE_FILES) {
    loaded.push(await readPinnedSourceFile(realRoot, sourceFile, sourceFilePins || {}));
  }
  loaded.push(await readPinnedSourceFile(realRepositoryRoot, PACKAGE_LICENSE_FILE, {
    'root-license': sourceFilePins && sourceFilePins.rootLicense
  }));

  const byName = new Map(loaded.map(file => [file.name, file]));
  const affText = decodeUtf8(byName.get('index.aff').bytes, 'index.aff');
  const dicText = decodeUtf8(byName.get('index.dic').bytes, 'index.dic');
  if (!/^\s*SET\s+UTF-8\s*$/im.test(affText)) {
    throw new Error('The English (Australia) affix file must declare UTF-8 encoding.');
  }
  const firstDicLine = dicText.replace(/^\uFEFF/, '').split(/\r?\n/, 1)[0].trim();
  if (!/^\d+$/.test(firstDicLine)) {
    throw new Error('The English (Australia) dictionary must begin with a numeric Hunspell word count.');
  }
  if (!affText.trim() || !dicText.trim()) {
    throw new Error('The English (Australia) Hunspell files must not be empty.');
  }

  const packageText = decodeUtf8(byName.get('package.json').bytes, 'package.json');
  let upstreamPackage;
  try {
    upstreamPackage = JSON.parse(packageText);
  } catch (error) {
    throw new Error('The upstream dictionary package metadata is invalid JSON.', { cause: error });
  }
  if (upstreamPackage.name !== entry.sourcePackage) {
    throw new Error('The upstream dictionary package name does not match the pinned Brightdesk catalogue.');
  }
  if (upstreamPackage.license !== entry.license) {
    throw new Error('The upstream source licence does not match the pinned Brightdesk catalogue.');
  }
  if (typeof upstreamPackage.version !== 'string' ||
      !/^\d+\.\d+\.\d+(?:-[A-Za-z0-9.-]+)?$/.test(upstreamPackage.version)) {
    throw new Error('The upstream dictionary package version is invalid.');
  }
  if (typeof upstreamPackage.author !== 'string' || !upstreamPackage.author.trim() ||
      !Array.isArray(upstreamPackage.contributors)) {
    throw new Error('The upstream author and contributor attribution must be retained.');
  }

  const sourceFiles = loaded.map(file => ({
    name: file.name,
    archiveName: file.archiveName,
    size: file.size,
    gitBlobSha1: file.gitBlobSha1,
    sha256: file.sha256
  }));
  const candidate = {
    schemaVersion: 1,
    status: 'candidate-only',
    installable: false,
    id: entry.id,
    locale: entry.locale,
    name: entry.name,
    nativeName: entry.nativeName,
    sourceRepository: SOURCE_REPOSITORY,
    sourceRevision,
    sourceFolder: entry.sourceFolder,
    sourcePackage: entry.sourcePackage,
    sourcePackageVersion: upstreamPackage.version,
    declaredLicense: entry.license,
    upstreamAuthor: upstreamPackage.author,
    upstreamContributors: upstreamPackage.contributors,
    sourceFiles,
    releaseStatus: 'not-cleared-for-distribution',
    notes: [
      'This archive is a private engineering candidate, not a customer resource pack.',
      'It deliberately has no product-installable manifest.json.',
      'The complete original upstream dictionary licence/provenance file and separate repository-root MIT package notice are retained without modification.',
      'A declared licence expression is not legal clearance.',
      'macOS ARM64 engine compatibility has passed; Windows, macOS Intel and Linux compatibility remain unverified.'
    ]
  };

  const entries = [
    ...loaded.map(file => ({ name: file.archiveName, bytes: file.bytes })),
    { name: 'candidate.json', bytes: Buffer.from(JSON.stringify(candidate, null, 2) + '\n', 'utf8') }
  ];
  const archive = createStoredZip(entries);
  return {
    candidate,
    archive,
    sha256: sha256(archive),
    fileName: 'Brightdesk-Dictionary-en-AU-candidate.zip'
  };
}

function readGitRevision(sourceRoot) {
  const result = spawnSync('git', ['-C', sourceRoot, 'rev-parse', 'HEAD'], {
    encoding: 'utf8',
    timeout: 10000,
    windowsHide: true
  });
  if (result.error || result.status !== 0) {
    throw new Error('The upstream dictionary checkout must be a valid Git worktree.');
  }
  const revision = result.stdout.trim();
  if (!/^[a-f0-9]{40}$/.test(revision)) {
    throw new Error('The upstream dictionary checkout returned an invalid commit SHA.');
  }
  return revision;
}

function parseArguments(argv) {
  const values = {};
  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index];
    const value = argv[index + 1];
    if (!['--id', '--source-root', '--output-dir'].includes(flag) ||
        !value || value.startsWith('--') || values[flag]) {
      throw new Error('Expected --id, --source-root and --output-dir exactly once.');
    }
    values[flag] = value;
    index += 1;
  }
  for (const flag of ['--id', '--source-root', '--output-dir']) {
    if (!values[flag]) throw new Error('Missing required argument ' + flag + '.');
  }
  return values;
}

async function main(argv = process.argv.slice(2)) {
  const args = parseArguments(argv);
  if (args['--id'] !== 'en-au') {
    throw new Error('Only the pinned English (Australia) candidate can be built by this first builder.');
  }

  const root = path.resolve(__dirname, '..');
  const catalogue = JSON.parse(await fs.readFile(path.join(root, 'catalogue', 'dictionaries.json'), 'utf8'));
  const packIndex = JSON.parse(await fs.readFile(path.join(root, 'catalogue', 'dictionary-pack-index.json'), 'utf8'));
  const sourcePinsDocument = JSON.parse(await fs.readFile(path.join(root, 'catalogue', 'dictionary-source-integrity.json'), 'utf8'));
  if (sourcePinsDocument.schemaVersion !== 1 ||
      sourcePinsDocument.sourceRepository !== SOURCE_REPOSITORY ||
      sourcePinsDocument.sourceRevision !== catalogue.catalogueRevision) {
    throw new Error('The source integrity pin does not match the approved catalogue source.');
  }

  const entry = catalogue.entries.find(item => item.id === args['--id']);
  const packRecord = packIndex.entries.find(item => item.id === args['--id']);
  const pins = sourcePinsDocument.entries.find(item => item.id === args['--id']);
  if (!entry || !packRecord || !pins || packRecord.status === 'verified' ||
      packRecord.status === 'unsupported' || pins.locale !== entry.locale ||
      pins.sourceFolder !== entry.sourceFolder) {
    throw new Error('The English (Australia) candidate source and pack-index records are inconsistent.');
  }

  const sourceRoot = path.resolve(args['--source-root']);
  const revision = readGitRevision(sourceRoot);
  if (revision !== catalogue.catalogueRevision) {
    throw new Error('The upstream dictionary checkout must use the exact commit pinned by the Brightdesk catalogue.');
  }

  const result = await buildDictionaryCandidate({
    entry,
    sourceRoot: path.join(sourceRoot, 'dictionaries', entry.sourceFolder),
    sourceRepositoryRoot: sourceRoot,
    sourceRevision: revision,
    catalogueRevision: catalogue.catalogueRevision,
    sourceFilePins: { ...pins.files, rootLicense: pins.rootLicense }
  });

  const outputDirectory = path.resolve(args['--output-dir']);
  await fs.mkdir(outputDirectory, { recursive: true, mode: 0o700 });
  const outputPath = path.join(outputDirectory, result.fileName);
  await fs.writeFile(outputPath, result.archive, { flag: 'wx', mode: 0o600 });

  process.stdout.write(JSON.stringify({
    status: result.candidate.status,
    installable: result.candidate.installable,
    locale: result.candidate.locale,
    fileName: result.fileName,
    size: result.archive.length,
    sha256: result.sha256
  }, null, 2) + '\n');
}

if (require.main === module) {
  main().catch(error => {
    process.stderr.write((error.message || 'Dictionary candidate build failed.') + '\n');
    process.exitCode = 1;
  });
}

module.exports = {
  buildDictionaryCandidate,
  createStoredZip,
  gitBlobSha1
};
