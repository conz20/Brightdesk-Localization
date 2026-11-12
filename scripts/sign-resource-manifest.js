'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');

const REPOSITORY = 'conz20/Brightdesk-Localization';
const CHANNEL = 'brightdesk-official-update';
const MAX_RESOURCE_BYTES = 512 * 1024 * 1024;
const RESERVED_NAMES = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\..*)?$/i;

function safeFileName(value) {
  return typeof value === 'string' &&
    /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(value) &&
    !value.includes('..') && !value.endsWith('.') && !value.endsWith(' ') &&
    !RESERVED_NAMES.test(value);
}

async function createSignedResourceManifest({
  releaseTag,
  assetsDirectory,
  resources,
  privateKeyPem
} = {}) {
  if (typeof releaseTag !== 'string' ||
      !/^v?\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(releaseTag)) {
    throw new Error('A valid Brightdesk release tag is required.');
  }
  if (!Array.isArray(resources) || resources.length < 1 || resources.length > 256) {
    throw new Error('Between 1 and 256 resource definitions are required.');
  }
  if (typeof privateKeyPem !== 'string' || !privateKeyPem.trim()) {
    throw new Error('The Brightdesk resource signing key must be supplied through the approved environment.');
  }

  let privateKey;
  try {
    privateKey = crypto.createPrivateKey(privateKeyPem);
  } catch (error) {
    throw new Error('The Brightdesk Ed25519 signing key could not be loaded.', { cause: error });
  }
  if (privateKey.asymmetricKeyType !== 'ed25519') {
    throw new Error('The Brightdesk resource signing key must use Ed25519.');
  }

  const root = await fs.realpath(assetsDirectory);
  const ids = new Set();
  const names = new Set();
  const records = [];
  for (const item of resources) {
    if (!item || typeof item !== 'object' || Array.isArray(item) ||
        typeof item.id !== 'string' || !/^[a-z0-9][a-z0-9-]{0,63}$/.test(item.id) ||
        ids.has(item.id) || !safeFileName(item.fileName) || names.has(item.fileName)) {
      throw new Error('A resource definition contains an invalid or duplicate ID or file name.');
    }
    const assetPath = path.join(root, item.fileName);
    const info = await fs.lstat(assetPath);
    if (info.isSymbolicLink() || !info.isFile()) {
      throw new Error('Every signed resource must be a regular file, not a symbolic link.');
    }
    const realAsset = await fs.realpath(assetPath);
    if (path.dirname(realAsset) !== root) {
      throw new Error('A resource asset must remain directly inside the approved assets directory.');
    }
    if (!Number.isSafeInteger(info.size) || info.size < 1 || info.size > MAX_RESOURCE_BYTES) {
      throw new Error('A resource asset is empty or exceeds the 512 MB limit.');
    }
    const hash = crypto.createHash('sha256');
    const handle = await fs.open(realAsset, 'r');
    try {
      const stream = handle.createReadStream();
      for await (const chunk of stream) hash.update(chunk);
    } finally {
      await handle.close();
    }
    records.push({
      id: item.id,
      fileName: item.fileName,
      size: info.size,
      sha256: hash.digest('hex')
    });
    ids.add(item.id);
    names.add(item.fileName);
  }

  const manifest = {
    schemaVersion: 1,
    repository: REPOSITORY,
    channel: CHANNEL,
    releaseTag,
    resources: records
  };
  const manifestBytes = Buffer.from(JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  const signature = crypto.sign(null, manifestBytes, privateKey);
  const publicKey = crypto.createPublicKey(privateKey);
  if (!crypto.verify(null, manifestBytes, publicKey, signature)) {
    throw new Error('The generated Brightdesk resource signature did not verify.');
  }
  return {
    manifest,
    manifestBytes,
    signatureBase64: signature.toString('base64')
  };
}

function parseArguments(argv) {
  const values = {};
  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index];
    const value = argv[index + 1];
    if (!['--release-tag', '--assets-dir', '--resources-json', '--output-dir'].includes(flag) ||
        !value || value.startsWith('--')) {
      throw new Error('Expected --release-tag, --assets-dir, --resources-json and --output-dir.');
    }
    values[flag] = value;
    index += 1;
  }
  for (const flag of ['--release-tag', '--assets-dir', '--resources-json', '--output-dir']) {
    if (!values[flag]) throw new Error('Missing required argument ' + flag + '.');
  }
  return values;
}

async function main(argv = process.argv.slice(2)) {
  const args = parseArguments(argv);
  const privateKeyPem = process.env.BRIGHTDESK_RESOURCE_SIGNING_PRIVATE_KEY;
  if (!privateKeyPem) {
    throw new Error('Set BRIGHTDESK_RESOURCE_SIGNING_PRIVATE_KEY in the approved signing environment.');
  }
  const definitions = JSON.parse(await fs.readFile(args['--resources-json'], 'utf8'));
  const signed = await createSignedResourceManifest({
    releaseTag: args['--release-tag'],
    assetsDirectory: args['--assets-dir'],
    resources: definitions,
    privateKeyPem
  });
  const outputDirectory = path.resolve(args['--output-dir']);
  await fs.mkdir(outputDirectory, { recursive: true, mode: 0o700 });
  const manifestPath = path.join(outputDirectory, 'Brightdesk-Resource-Manifest.json');
  const signaturePath = path.join(outputDirectory, 'Brightdesk-Resource-Manifest.sig');
  await fs.writeFile(manifestPath, signed.manifestBytes, { flag: 'wx', mode: 0o600 });
  try {
    await fs.writeFile(signaturePath, signed.signatureBase64 + '\n', { flag: 'wx', mode: 0o600 });
  } catch (error) {
    await fs.unlink(manifestPath).catch(() => {});
    throw error;
  }
  process.stdout.write('Created signed Brightdesk resource manifest and detached signature.\n');
}

if (require.main === module) {
  main().catch(error => {
    process.stderr.write((error.message || 'Resource manifest signing failed.') + '\n');
    process.exitCode = 1;
  });
}

module.exports = { createSignedResourceManifest };
