'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const https = require('node:https');
const { EventEmitter } = require('node:events');
const { Readable } = require('node:stream');

const {
  OFFICIAL_RELEASE_REPOSITORY,
  OFFICIAL_RELEASE_CHANNEL,
  buildOfficialReleaseAssetUrl,
  verifySignedManifest,
  fetchOfficialResourceManifest,
  downloadVerifiedResource
} = require('../src/resource-downloader');
const { createSignedResourceManifest } = require('../scripts/sign-resource-manifest');

const keys = crypto.generateKeyPairSync('ed25519');
const publicKeyPem = keys.publicKey.export({ type: 'spki', format: 'pem' });
const privateKeyPem = keys.privateKey.export({ type: 'pkcs8', format: 'pem' });
const payload = Buffer.from('Brightdesk approved resource payload');

function signedManifest(overrides = {}) {
  const manifest = {
    schemaVersion: 1,
    repository: OFFICIAL_RELEASE_REPOSITORY,
    channel: OFFICIAL_RELEASE_CHANNEL,
    releaseTag: 'v0.1.0',
    resources: [{
      id: 'en-au',
      fileName: 'Brightdesk-Dictionary-en-AU-0.1.0.bddict',
      size: payload.length,
      sha256: crypto.createHash('sha256').update(payload).digest('hex')
    }],
    ...overrides
  };
  const manifestBytes = Buffer.from(JSON.stringify(manifest));
  const signatureBase64 = crypto.sign(null, manifestBytes, keys.privateKey).toString('base64');
  return { manifest, manifestBytes, signatureBase64 };
}

function fakeRequest(response) {
  const request = new EventEmitter();
  request.setTimeout = () => request;
  request.destroy = error => {
    if (error) request.emit('error', error);
  };
  const originalGet = https.get;
  https.get = (url, options, callback) => {
    queueMicrotask(() => callback(response));
    return request;
  };
  return () => { https.get = originalGet; };
}


function fakeRequests(responsesByPath) {
  const originalGet = https.get;
  const requestedPaths = [];
  https.get = (url, options, callback) => {
    const request = new EventEmitter();
    request.setTimeout = () => request;
    request.destroy = error => {
      if (error) request.emit('error', error);
    };
    const pathname = new URL(url).pathname;
    requestedPaths.push(pathname);
    const response = responsesByPath[pathname];
    if (!response) throw new Error('Unexpected request path: ' + pathname);
    queueMicrotask(() => callback(response));
    return request;
  };
  return {
    requestedPaths,
    restore: () => { https.get = originalGet; }
  };
}

function fakeResponse(statusCode, chunks, headers = {}) {
  const response = Readable.from(chunks);
  response.statusCode = statusCode;
  response.headers = headers;
  return response;
}


test('fetches the latest signed manifest only from the official Brightdesk release channel', async t => {
  const signed = signedManifest();
  const manifestPath = '/conz20/Brightdesk-Localization/releases/latest/download/Brightdesk-Resource-Manifest.json';
  const signaturePath = '/conz20/Brightdesk-Localization/releases/latest/download/Brightdesk-Resource-Manifest.sig';
  const responses = fakeRequests({
    [manifestPath]: fakeResponse(200, [signed.manifestBytes], {
      'content-length': String(signed.manifestBytes.length)
    }),
    [signaturePath]: fakeResponse(200, [Buffer.from(signed.signatureBase64 + '\n')], {
      'content-length': String(Buffer.byteLength(signed.signatureBase64 + '\n'))
    })
  });
  t.after(responses.restore);
  const result = await fetchOfficialResourceManifest({ publicKeyPem });
  assert.equal(result.manifest.resources[0].id, 'en-au');
  assert.deepEqual(result.manifestBytes, signed.manifestBytes);
  assert.equal(result.signatureBase64, signed.signatureBase64);
  assert.deepEqual(responses.requestedPaths.sort(), [manifestPath, signaturePath].sort());
});

test('rejects a latest resource manifest whose detached signature is invalid', async t => {
  const signed = signedManifest();
  const manifestPath = '/conz20/Brightdesk-Localization/releases/latest/download/Brightdesk-Resource-Manifest.json';
  const signaturePath = '/conz20/Brightdesk-Localization/releases/latest/download/Brightdesk-Resource-Manifest.sig';
  const responses = fakeRequests({
    [manifestPath]: fakeResponse(200, [signed.manifestBytes]),
    [signaturePath]: fakeResponse(200, [Buffer.from('A'.repeat(88))])
  });
  t.after(responses.restore);
  await assert.rejects(fetchOfficialResourceManifest({ publicKeyPem }), /signature/i);
});

test('rejects an unapproved redirect while fetching the latest resource manifest', async t => {
  const manifestPath = '/conz20/Brightdesk-Localization/releases/latest/download/Brightdesk-Resource-Manifest.json';
  const responses = fakeRequests({
    [manifestPath]: fakeResponse(302, [], { location: 'https://example.invalid/manifest.json' })
  });
  t.after(responses.restore);
  await assert.rejects(fetchOfficialResourceManifest({ publicKeyPem }), /unapproved download host/i);
});

test('builds only an official Brightdesk HTTPS release asset URL', () => {
  assert.equal(
    buildOfficialReleaseAssetUrl('v0.1.0', 'resource.bddict'),
    'https://github.com/conz20/Brightdesk-Localization/releases/download/v0.1.0/resource.bddict'
  );
  assert.throws(() => buildOfficialReleaseAssetUrl('../latest', 'resource.bddict'), /release tag/i);
  assert.throws(() => buildOfficialReleaseAssetUrl('v0.1.0', '../escape'), /file name/i);
  assert.throws(() => buildOfficialReleaseAssetUrl('v0.1.0', 'CON.txt'), /file name/i);
});

test('verifies the Ed25519 signature and exact manifest content', () => {
  const signed = signedManifest();
  assert.equal(
    verifySignedManifest({
      manifestBytes: signed.manifestBytes,
      signatureBase64: signed.signatureBase64,
      publicKeyPem
    }).resources[0].id,
    'en-au'
  );
});

test('rejects tampered manifests and incorrect public keys', () => {
  const signed = signedManifest();
  const altered = Buffer.from(signed.manifestBytes);
  altered[0] ^= 1;
  assert.throws(() => verifySignedManifest({
    manifestBytes: altered,
    signatureBase64: signed.signatureBase64,
    publicKeyPem
  }), /signature/i);
  const other = crypto.generateKeyPairSync('ed25519').publicKey.export({ type: 'spki', format: 'pem' });
  assert.throws(() => verifySignedManifest({
    manifestBytes: signed.manifestBytes,
    signatureBase64: signed.signatureBase64,
    publicKeyPem: other
  }), /signature/i);
});

test('rejects a manifest for a different repository or channel', () => {
  const signed = signedManifest({ repository: 'third-party/dictionaries' });
  assert.throws(() => verifySignedManifest({
    manifestBytes: signed.manifestBytes,
    signatureBase64: signed.signatureBase64,
    publicKeyPem
  }), /official Brightdesk/i);
});

test('rejects duplicate IDs, unsafe filenames, invalid hashes and excessive sizes', () => {
  const cases = [
    { resources: [{ id: 'a', fileName: 'a.bin', size: 1, sha256: 'a'.repeat(64) }, { id: 'a', fileName: 'b.bin', size: 1, sha256: 'b'.repeat(64) }] },
    { resources: [{ id: 'a', fileName: '../outside', size: 1, sha256: 'a'.repeat(64) }] },
    { resources: [{ id: 'a', fileName: 'a.bin', size: 1, sha256: 'z'.repeat(64) }] },
    { resources: [{ id: 'a', fileName: 'a.bin', size: 512 * 1024 * 1024 + 1, sha256: 'a'.repeat(64) }] }
  ];
  for (const change of cases) {
    const signed = signedManifest(change);
    assert.throws(() => verifySignedManifest({
      manifestBytes: signed.manifestBytes,
      signatureBase64: signed.signatureBase64,
      publicKeyPem
    }));
  }
});

test('downloads, verifies and atomically installs the expected resource', async t => {
  const directory = await fsp.mkdtemp(path.join(os.tmpdir(), 'brightdesk-download-'));
  t.after(() => fsp.rm(directory, { recursive: true, force: true }));
  const restore = fakeRequest(fakeResponse(200, [payload], { 'content-length': String(payload.length) }));
  t.after(restore);
  const signed = signedManifest();
  const progress = [];
  const result = await downloadVerifiedResource({
    manifestBytes: signed.manifestBytes,
    signatureBase64: signed.signatureBase64,
    publicKeyPem,
    resourceId: 'en-au',
    destinationDirectory: directory,
    onProgress: value => progress.push(value.percent)
  });
  assert.equal(await fsp.readFile(result.filePath, 'utf8'), payload.toString('utf8'));
  assert.equal(result.sha256, signed.manifest.resources[0].sha256);
  assert.deepEqual(progress, [100]);
});

test('rejects an external redirect before following it', async t => {
  const response = fakeResponse(302, [], { location: 'https://evil.example/resource.bin' });
  const restore = fakeRequest(response);
  t.after(restore);
  const signed = signedManifest();
  await assert.rejects(downloadVerifiedResource({
    manifestBytes: signed.manifestBytes,
    signatureBase64: signed.signatureBase64,
    publicKeyPem,
    resourceId: 'en-au',
    destinationDirectory: await fsp.mkdtemp(path.join(os.tmpdir(), 'brightdesk-redirect-'))
  }), /unapproved download host/i);
});

test('does not install a download whose SHA-256 does not match', async t => {
  const directory = await fsp.mkdtemp(path.join(os.tmpdir(), 'brightdesk-hash-'));
  t.after(() => fsp.rm(directory, { recursive: true, force: true }));
  const restore = fakeRequest(fakeResponse(200, [payload], { 'content-length': String(payload.length) }));
  t.after(restore);
  const signed = signedManifest();
  signed.manifest.resources[0].sha256 = '0'.repeat(64);
  const bytes = Buffer.from(JSON.stringify(signed.manifest));
  const signature = crypto.sign(null, bytes, keys.privateKey).toString('base64');
  await assert.rejects(downloadVerifiedResource({
    manifestBytes: bytes,
    signatureBase64: signature,
    publicKeyPem,
    resourceId: 'en-au',
    destinationDirectory: directory
  }), /SHA-256/i);
  assert.deepEqual(await fsp.readdir(directory), []);
});

test('does not overwrite an existing file without explicit approval', async t => {
  const directory = await fsp.mkdtemp(path.join(os.tmpdir(), 'brightdesk-existing-'));
  t.after(() => fsp.rm(directory, { recursive: true, force: true }));
  const fileName = 'Brightdesk-Dictionary-en-AU-0.1.0.bddict';
  await fsp.writeFile(path.join(directory, fileName), 'keep me');
  const signed = signedManifest();
  await assert.rejects(downloadVerifiedResource({
    manifestBytes: signed.manifestBytes,
    signatureBase64: signed.signatureBase64,
    publicKeyPem,
    resourceId: 'en-au',
    destinationDirectory: directory
  }), /already exists/i);
  assert.equal(await fsp.readFile(path.join(directory, fileName), 'utf8'), 'keep me');
});

test('signing helper creates a verifiable resource manifest without exposing a key', async t => {
  const directory = await fsp.mkdtemp(path.join(os.tmpdir(), 'brightdesk-sign-'));
  t.after(() => fsp.rm(directory, { recursive: true, force: true }));
  await fsp.writeFile(path.join(directory, 'resource.bddict'), payload);
  const signed = await createSignedResourceManifest({
    releaseTag: 'v0.1.0',
    assetsDirectory: directory,
    resources: [{ id: 'en-au', fileName: 'resource.bddict' }],
    privateKeyPem
  });
  const verified = verifySignedManifest({
    manifestBytes: signed.manifestBytes,
    signatureBase64: signed.signatureBase64,
    publicKeyPem
  });
  assert.equal(verified.resources[0].size, payload.length);
});


test('rejects unrecognised top-level signed manifest properties', () => {
  const signed = signedManifest({ unexpectedField: 'must-not-be-ignored' });
  assert.throws(() => verifySignedManifest({
    manifestBytes: signed.manifestBytes,
    signatureBase64: signed.signatureBase64,
    publicKeyPem
  }), /unsupported manifest property/i);
});

test('rejects unrecognised signed resource properties', () => {
  const base = signedManifest();
  const resource = { ...base.manifest.resources[0], downloadMirror: 'https://example.invalid/file' };
  const signed = signedManifest({ resources: [resource] });
  assert.throws(() => verifySignedManifest({
    manifestBytes: signed.manifestBytes,
    signatureBase64: signed.signatureBase64,
    publicKeyPem
  }), /unsupported resource property/i);
});
