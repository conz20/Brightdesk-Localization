'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const https = require('node:https');
const path = require('node:path');
const { Transform } = require('node:stream');
const { pipeline } = require('node:stream/promises');

const OFFICIAL_RELEASE_REPOSITORY = 'conz20/Brightdesk-Localization';
const OFFICIAL_RELEASE_CHANNEL = 'brightdesk-official-update';
const MAX_RESOURCE_BYTES = 512 * 1024 * 1024;
const MAX_MANIFEST_BYTES = 1024 * 1024;
const REDIRECT_HOSTS = new Set([
  'objects.githubusercontent.com',
  'release-assets.githubusercontent.com'
]);
const RESERVED_NAMES = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\..*)?$/i;

function assertSafeFileName(value) {
  if (typeof value !== 'string' ||
      !/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(value) ||
      value.includes('..') || value.endsWith('.') || value.endsWith(' ') ||
      RESERVED_NAMES.test(value)) {
    throw new Error('The Brightdesk resource file name is invalid.');
  }
}

function requireExactKeys(value, allowed, label) {
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) {
      throw new Error('The resource manifest contains an unsupported ' + label + ' property: ' + key + '.');
    }
  }
}

function validateManifest(manifest) {
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
    throw new Error('The resource manifest must be a JSON object.');
  }
  requireExactKeys(manifest, ['schemaVersion', 'repository', 'channel', 'releaseTag', 'resources'], 'manifest');
  if (manifest.schemaVersion !== 1 ||
      manifest.repository !== OFFICIAL_RELEASE_REPOSITORY ||
      manifest.channel !== OFFICIAL_RELEASE_CHANNEL) {
    throw new Error('The resource manifest is not from the official Brightdesk channel.');
  }
  if (typeof manifest.releaseTag !== 'string' ||
      !/^v?\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(manifest.releaseTag)) {
    throw new Error('The Brightdesk release tag is invalid.');
  }
  if (!Array.isArray(manifest.resources) ||
      manifest.resources.length < 1 || manifest.resources.length > 256) {
    throw new Error('The resource manifest has an invalid resource count.');
  }

  const ids = new Set();
  const names = new Set();
  for (const resource of manifest.resources) {
    if (!resource || typeof resource !== 'object' || Array.isArray(resource) ||
        typeof resource.id !== 'string' || !/^[a-z0-9][a-z0-9-]{0,63}$/.test(resource.id) ||
        ids.has(resource.id)) {
      throw new Error('The resource manifest contains an invalid or duplicate resource ID.');
    }
    requireExactKeys(resource, ['id', 'fileName', 'size', 'sha256'], 'resource');
    assertSafeFileName(resource.fileName);
    if (names.has(resource.fileName)) {
      throw new Error('The resource manifest contains a duplicate file name.');
    }
    if (!Number.isSafeInteger(resource.size) ||
        resource.size < 1 || resource.size > MAX_RESOURCE_BYTES) {
      throw new Error('The signed resource size is outside the permitted limit.');
    }
    if (typeof resource.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(resource.sha256)) {
      throw new Error('The signed resource SHA-256 value is invalid.');
    }
    ids.add(resource.id);
    names.add(resource.fileName);
  }
  return manifest;
}

function verifySignedManifest({ manifestBytes, signatureBase64, publicKeyPem } = {}) {
  if (typeof publicKeyPem !== 'string' || !publicKeyPem.trim()) {
    throw new Error('A pinned Ed25519 public key is required.');
  }
  if (typeof signatureBase64 !== 'string' ||
      !/^[A-Za-z0-9+/]{86}==$/.test(signatureBase64)) {
    throw new Error('The Ed25519 manifest signature is invalid.');
  }
  const bytes = Buffer.isBuffer(manifestBytes)
    ? manifestBytes
    : typeof manifestBytes === 'string' ? Buffer.from(manifestBytes, 'utf8') : null;
  if (!bytes || bytes.length < 1 || bytes.length > MAX_MANIFEST_BYTES) {
    throw new Error('The signed manifest must be between 1 byte and 1 MB.');
  }
  let key;
  try {
    key = crypto.createPublicKey(publicKeyPem);
  } catch (error) {
    throw new Error('The pinned Ed25519 public key could not be loaded.', { cause: error });
  }
  if (key.asymmetricKeyType !== 'ed25519') {
    throw new Error('The manifest public key must use Ed25519.');
  }
  let valid = false;
  try {
    valid = crypto.verify(null, bytes, key, Buffer.from(signatureBase64, 'base64'));
  } catch (error) {
    throw new Error('The resource manifest signature could not be verified.', { cause: error });
  }
  if (!valid) throw new Error('Resource manifest signature verification failed.');

  const text = bytes.toString('utf8');
  if (!Buffer.from(text, 'utf8').equals(bytes)) {
    throw new Error('The signed resource manifest is not valid UTF-8.');
  }
  let manifest;
  try {
    manifest = JSON.parse(text);
  } catch (error) {
    throw new Error('The signed resource manifest contains invalid JSON.', { cause: error });
  }
  return validateManifest(manifest);
}

function buildOfficialReleaseAssetUrl(releaseTag, fileName) {
  if (typeof releaseTag !== 'string' ||
      !/^v?\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(releaseTag)) {
    throw new Error('The Brightdesk release tag is invalid.');
  }
  assertSafeFileName(fileName);
  return 'https://github.com/' + OFFICIAL_RELEASE_REPOSITORY +
    '/releases/download/' + encodeURIComponent(releaseTag) +
    '/' + encodeURIComponent(fileName);
}


function buildLatestOfficialResourceAssetUrl(fileName) {
  assertSafeFileName(fileName);
  return 'https://github.com/' + OFFICIAL_RELEASE_REPOSITORY +
    '/releases/latest/download/' + encodeURIComponent(fileName);
}

function abortError() {
  const error = new Error('The Brightdesk resource download was cancelled.');
  error.name = 'AbortError';
  error.code = 'ABORT_ERR';
  return error;
}

function requestHttps(url, { signal, timeoutMs = 30000 } = {}) {
  return new Promise((resolve, reject) => {
    if (signal && signal.aborted) {
      reject(abortError());
      return;
    }
    let settled = false;
    let request;
    const cleanup = () => signal && signal.removeEventListener('abort', onAbort);
    const fail = error => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(error);
    };
    const onAbort = () => {
      const error = abortError();
      if (request) request.destroy(error);
      fail(error);
    };
    try {
      request = https.get(url, {
        headers: {
          accept: 'application/octet-stream',
          'accept-encoding': 'identity',
          'user-agent': 'Brightdesk-Localization-Resource-Downloader/1.0'
        }
      }, response => {
        if (settled) {
          response.destroy();
          return;
        }
        settled = true;
        response.once('close', cleanup);
        resolve(response);
      });
      request.setTimeout(timeoutMs, () => {
        request.destroy(new Error('The resource download timed out.'));
      });
      request.once('error', fail);
      if (signal) signal.addEventListener('abort', onAbort, { once: true });
      if (signal && signal.aborted) onAbort();
    } catch (error) {
      fail(error);
    }
  });
}

function validateInitialUrl(url) {
  if (!(url instanceof URL) || url.protocol !== 'https:' ||
      url.hostname !== 'github.com' || url.username || url.password ||
      (url.port && url.port !== '443') || url.search || url.hash) {
    throw new Error('The resource URL must use the official Brightdesk HTTPS release host.');
  }

  const latestPrefix = '/' + OFFICIAL_RELEASE_REPOSITORY + '/releases/latest/download/';
  if (url.pathname.startsWith(latestPrefix)) {
    const encodedName = url.pathname.slice(latestPrefix.length);
    if (!encodedName || encodedName.includes('/')) {
      throw new Error('The latest resource URL must name exactly one official release asset.');
    }
    let name;
    try {
      name = decodeURIComponent(encodedName);
    } catch (error) {
      throw new Error('The official release URL contains invalid path encoding.', { cause: error });
    }
    assertSafeFileName(name);
    return;
  }

  const prefix = '/' + OFFICIAL_RELEASE_REPOSITORY + '/releases/download/';
  if (!url.pathname.startsWith(prefix)) {
    throw new Error('The URL is outside the official Brightdesk release path.');
  }
  const parts = url.pathname.slice(prefix.length).split('/');
  if (parts.length !== 2) {
    throw new Error('The URL is outside the official Brightdesk release path.');
  }
  let tag;
  let name;
  try {
    tag = decodeURIComponent(parts[0]);
    name = decodeURIComponent(parts[1]);
  } catch (error) {
    throw new Error('The official release URL contains invalid path encoding.', { cause: error });
  }
  buildOfficialReleaseAssetUrl(tag, name);
}

function validateRedirectUrl(url) {
  if (!(url instanceof URL) || url.protocol !== 'https:' ||
      url.username || url.password || (url.port && url.port !== '443') || url.hash) {
    throw new Error('A resource redirect must remain on HTTPS without credentials.');
  }
  if (url.hostname === 'github.com') {
    validateInitialUrl(url);
    return;
  }
  if (!REDIRECT_HOSTS.has(url.hostname)) {
    throw new Error('The resource redirect uses an unapproved download host.');
  }
}

async function getOfficialResponse(initialUrl, options) {
  let current = new URL(initialUrl);
  validateInitialUrl(current);
  for (let redirects = 0; ; redirects += 1) {
    const response = await requestHttps(current, options);
    if (![301, 302, 303, 307, 308].includes(response.statusCode)) return response;
    const location = response.headers.location;
    response.resume();
    if (typeof location !== 'string' || !location) {
      throw new Error('The official resource server redirected without a location.');
    }
    if (redirects >= 3) throw new Error('The official resource download exceeded the redirect limit.');
    let next;
    try {
      next = new URL(location, current);
    } catch (error) {
      throw new Error('The official resource server returned an invalid redirect URL.', { cause: error });
    }
    validateRedirectUrl(next);
    current = next;
  }
}


async function readOfficialReleaseAsset(fileName, maximumBytes, options) {
  const response = await getOfficialResponse(
    buildLatestOfficialResourceAssetUrl(fileName),
    options
  );
  if (response.statusCode !== 200) {
    response.resume();
    throw new Error('The official Brightdesk resource server must return HTTP 200; received HTTP ' +
      response.statusCode + '.');
  }

  const length = response.headers['content-length'];
  if (length !== undefined &&
      (typeof length !== 'string' || !/^\d+$/.test(length) ||
       !Number.isSafeInteger(Number(length)) || Number(length) < 1 ||
       Number(length) > maximumBytes)) {
    response.destroy();
    throw new Error('The official resource response has an invalid or excessive Content-Length.');
  }

  const chunks = [];
  let received = 0;
  for await (const chunk of response) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    received += bytes.length;
    if (received > maximumBytes) {
      response.destroy();
      throw new Error('The official resource response exceeded its permitted size.');
    }
    chunks.push(bytes);
  }
  if (received < 1) throw new Error('The official Brightdesk resource response is empty.');
  if (length !== undefined && received !== Number(length)) {
    throw new Error('The official resource response Content-Length does not match its received bytes.');
  }
  return Buffer.concat(chunks, received);
}

async function fetchOfficialResourceManifest({
  publicKeyPem,
  signal,
  timeoutMs = 30000
} = {}) {
  if (typeof publicKeyPem !== 'string' || !publicKeyPem.trim()) {
    throw new Error('A pinned Ed25519 public key is required before fetching Brightdesk resources.');
  }
  if (signal !== undefined && (!signal || typeof signal.aborted !== 'boolean' ||
      typeof signal.addEventListener !== 'function')) {
    throw new Error('The resource manifest signal must be an AbortSignal.');
  }
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1000 || timeoutMs > 120000) {
    throw new Error('The resource manifest timeout must be between 1000 and 120000 milliseconds.');
  }
  let key;
  try {
    key = crypto.createPublicKey(publicKeyPem);
  } catch (error) {
    throw new Error('The pinned Ed25519 public key could not be loaded.', { cause: error });
  }
  if (key.asymmetricKeyType !== 'ed25519') {
    throw new Error('The resource manifest public key must use Ed25519.');
  }

  const requestOptions = { signal, timeoutMs };
  const manifestBytes = await readOfficialReleaseAsset(
    'Brightdesk-Resource-Manifest.json',
    MAX_MANIFEST_BYTES,
    requestOptions
  );
  const signatureBytes = await readOfficialReleaseAsset(
    'Brightdesk-Resource-Manifest.sig',
    1024,
    requestOptions
  );
  const signatureText = signatureBytes.toString('utf8');
  if (!Buffer.from(signatureText, 'utf8').equals(signatureBytes)) {
    throw new Error('The detached resource signature is not valid UTF-8.');
  }
  const signatureBase64 = signatureText.trim();
  const manifest = verifySignedManifest({ manifestBytes, signatureBase64, publicKeyPem });
  return { manifest, manifestBytes, signatureBase64 };
}

async function resolveDestination(directory, fileName, overwrite) {
  if (typeof directory !== 'string' || !directory.trim()) {
    throw new Error('A destination directory is required.');
  }
  if (typeof overwrite !== 'boolean') throw new Error('The overwrite option must be true or false.');
  const requested = path.resolve(directory);
  await fsp.mkdir(requested, { recursive: true, mode: 0o700 });
  const info = await fsp.lstat(requested);
  if (info.isSymbolicLink() || !info.isDirectory()) {
    throw new Error('The Brightdesk resource destination must be a real directory.');
  }
  const realDirectory = await fsp.realpath(requested);
  const filePath = path.join(realDirectory, fileName);
  try {
    const existing = await fsp.lstat(filePath);
    if (existing.isSymbolicLink() || !existing.isFile()) {
      throw new Error('The existing resource destination is not a regular file.');
    }
    if (!overwrite) throw new Error('The Brightdesk resource file already exists: ' + fileName);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  return { realDirectory, filePath };
}

async function downloadVerifiedResource({
  manifestBytes,
  signatureBase64,
  publicKeyPem,
  resourceId,
  destinationDirectory,
  signal,
  onProgress,
  timeoutMs = 30000,
  overwrite = false
} = {}) {
  const manifest = verifySignedManifest({ manifestBytes, signatureBase64, publicKeyPem });
  if (typeof resourceId !== 'string') throw new Error('A valid Brightdesk resource ID is required.');
  const resource = manifest.resources.find(item => item.id === resourceId);
  if (!resource) throw new Error('The signed manifest does not contain resource ' + resourceId + '.');
  if (signal !== undefined && (!signal || typeof signal.aborted !== 'boolean' ||
      typeof signal.addEventListener !== 'function')) {
    throw new Error('The download signal must be an AbortSignal.');
  }
  if (onProgress !== undefined && typeof onProgress !== 'function') {
    throw new Error('The download progress callback must be a function.');
  }
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1000 || timeoutMs > 120000) {
    throw new Error('The download timeout must be between 1000 and 120000 milliseconds.');
  }
  if (signal && signal.aborted) throw abortError();

  const { realDirectory, filePath } = await resolveDestination(
    destinationDirectory, resource.fileName, overwrite
  );
  const url = buildOfficialReleaseAssetUrl(manifest.releaseTag, resource.fileName);
  const response = await getOfficialResponse(url, { signal, timeoutMs });
  if (response.statusCode !== 200) {
    response.resume();
    throw new Error('The official resource server must return HTTP 200; received HTTP ' +
      response.statusCode + '.');
  }
  const length = response.headers['content-length'];
  if (length !== undefined &&
      (typeof length !== 'string' || !/^\d+$/.test(length) || Number(length) !== resource.size)) {
    response.destroy();
    throw new Error('The response Content-Length does not match the signed manifest size.');
  }

  const temporaryPath = path.join(realDirectory, '.brightdesk-resource-' +
    crypto.randomUUID() + '.download');
  const digest = crypto.createHash('sha256');
  let received = 0;
  let temporaryCreated = false;
  try {
    const output = fs.createWriteStream(temporaryPath, { flags: 'wx', mode: 0o600 });
    temporaryCreated = true;
    const meter = new Transform({
      transform(chunk, encoding, callback) {
        received += chunk.length;
        if (received > resource.size || received > MAX_RESOURCE_BYTES) {
          callback(new Error('The downloaded resource exceeded its signed size limit.'));
          return;
        }
        digest.update(chunk);
        if (onProgress) {
          try {
            onProgress({
              receivedBytes: received,
              totalBytes: resource.size,
              percent: Math.min(100, Math.floor((received / resource.size) * 100))
            });
          } catch (error) {
            callback(error);
            return;
          }
        }
        callback(null, chunk);
      }
    });
    await pipeline(response, meter, output, signal ? { signal } : {});
    if (received !== resource.size) {
      throw new Error('The downloaded resource size is incomplete: expected ' +
        resource.size + ', received ' + received + '.');
    }
    const actual = digest.digest();
    const expected = Buffer.from(resource.sha256, 'hex');
    if (!crypto.timingSafeEqual(actual, expected)) {
      throw new Error('Brightdesk resource SHA-256 verification failed. The file was not installed.');
    }
    if (overwrite) {
      await fsp.rename(temporaryPath, filePath);
    } else {
      await fsp.link(temporaryPath, filePath);
      await fsp.unlink(temporaryPath);
    }
    temporaryCreated = false;
    return {
      resourceId: resource.id,
      fileName: resource.fileName,
      filePath,
      size: received,
      sha256: actual.toString('hex')
    };
  } finally {
    if (temporaryCreated) await fsp.unlink(temporaryPath).catch(() => {});
  }
}

module.exports = {
  OFFICIAL_RELEASE_REPOSITORY,
  OFFICIAL_RELEASE_CHANNEL,
  MAX_RESOURCE_BYTES,
  buildOfficialReleaseAssetUrl,
  buildLatestOfficialResourceAssetUrl,
  verifySignedManifest,
  fetchOfficialResourceManifest,
  downloadVerifiedResource
};
