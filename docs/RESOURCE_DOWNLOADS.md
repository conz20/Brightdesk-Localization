# Official Brightdesk resource downloads

Brightdesk-Localization owns the catalogue, signed resource manifests and approved distribution metadata for the ten Brightdesk products. The downloader is shared infrastructure; it is not a customer product and is not part of Brightdesk-Engine.

## Security model

1. Resource manifests are verified with Ed25519 using a public key pinned into the consuming product build.
2. A manifest is accepted only for schema version 1, channel `brightdesk-official-update`, and repository `conz20/Brightdesk-Localization`.
3. Asset URLs are constructed from the official release repository. HTTPS is mandatory. Redirects are limited to GitHub's release-asset hosts.
4. Each resource has an exact byte size and SHA-256 digest. Downloads are streamed into a private temporary file, checked against both values, then installed atomically.
5. File names, resource IDs, redirects, destination directories, symbolic links, existing targets, file sizes and request timeouts are restricted and validated.
6. Cancellation removes the partial temporary file. Existing files are not overwritten unless the caller explicitly requests a verified replacement.

## API

`src/resource-downloader.js` exports:

- `buildOfficialReleaseAssetUrl(releaseTag, fileName)`
- `buildLatestOfficialResourceAssetUrl(fileName)`
- `fetchOfficialResourceManifest({ publicKeyPem, signal, timeoutMs })`
- `verifySignedManifest({ manifestBytes, signatureBase64, publicKeyPem })`
- `downloadVerifiedResource({ manifestBytes, signatureBase64, publicKeyPem, resourceId, destinationDirectory, signal, onProgress, overwrite })`

The downloader uses Node.js built-ins only. It contains no third-party runtime dependency and does not contact dictionary sources or any non-Brightdesk resource provider. `fetchOfficialResourceManifest` retrieves the two fixed manifest assets from the official repository's latest-release path, follows only approved GitHub release redirects, applies strict response-size limits, and verifies the detached Ed25519 signature before returning the manifest bytes for a resource download.

## Discovering the latest signed manifest

The consuming application first calls `fetchOfficialResourceManifest({ publicKeyPem, signal })`. This retrieves `Brightdesk-Resource-Manifest.json` and `Brightdesk-Resource-Manifest.sig` from the official latest-release URL, verifies the signature with the product's pinned Ed25519 public key, and returns the verified manifest plus the exact bytes and detached signature. Pass those returned values to `downloadVerifiedResource`; do not accept manifest bytes, signatures or public keys from the renderer or from a third-party URL.

The latest-release route is not usable by customers while this repository is private. Production use still requires an approved customer-accessible release channel and pinned product public key.

## Signing

`scripts/sign-resource-manifest.js` creates a manifest and detached Ed25519 signature from release assets. The private key is read only from `BRIGHTDESK_RESOURCE_SIGNING_PRIVATE_KEY`; never commit the key, print it in CI logs, or store it in this repository. The script does not publish assets or create a GitHub Release.

Example:

```sh
BRIGHTDESK_RESOURCE_SIGNING_PRIVATE_KEY='-----BEGIN PRIVATE KEY-----…' \
  npm run sign:resources -- \
  --release-tag v0.1.0 \
  --assets-dir release/resources \
  --resources-json release/resources.json \
  --output-dir release
```

Use a managed secret only in an explicitly approved signing environment. A production signing key has not been created or configured by this change.

## Release gates

This implementation is an engineering foundation, not a live customer download service. Before product use:

- Create and approve the release signing key; pin its public key in each consumer build.
- Provide a customer-accessible official release location. This repository is private today, so its releases cannot yet serve general customers.
- Publish only packs with completed redistribution clearance and verified engine compatibility.
- Integrate the shared downloader into the ten approved products and verify Windows, macOS and Linux.
- Keep installed resources usable offline. Never send document text to a remote service.

No dictionary pack is made downloadable by this implementation. Existing catalogue entries remain `not-built` until their separate licensing, engine, asset and release checks are complete.
