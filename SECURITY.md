# Brightdesk Security Policy

**Repository:** Brightdesk-Localization  
**Owner model:** Owner-controlled; access requires explicit approval for this repository and task.

## Supported versions

The Brightdesk 0.1.0 release is in preparation. Security fixes are assessed against the default `main` branch and the exact affected commit. Every language-resource release must identify its exact source files, pack version and integrity digest.

## Reporting a vulnerability

Do not publish vulnerability details, exploit steps, credentials, private data or unreleased security information in public issues, pull requests, discussions or commits.

- **Public repositories:** Use GitHub's **Security → Report a vulnerability** option only when it is visible and enabled. A `SECURITY.md` file alone does not enable private vulnerability reporting.
- **If private reporting is unavailable:** Request a private reporting route without technical details, exploit code, secrets or sensitive material.
- **Private repositories:** Use an owner-approved private channel. Do not copy private source, language data or build output to an unapproved external service.

No bug bounty or fixed response-time commitment is offered. Use synthetic examples and never attach personal information, tokens, signing keys or recovery codes.

## Scope and language-resource safety

This policy covers dictionary source catalogues, language packs, conversion/build tools, upstream licence texts, translations, attribution, pack indexes, checksums, signatures, release assets and runtime delivery.

A catalogue entry is not proof that a pack exists or is cleared for distribution. Free download does not automatically permit redistribution or embedding. Do not mark a language pack available until its exact files, provenance, licence obligations, attribution, engine compatibility, SHA-256 integrity and official Brightdesk release asset have been verified.

Customer-facing products may discover, download or update language resources only through official Brightdesk-controlled channels. Do not introduce third-party runtime dictionary downloads. Existing integrity-verified local resources must continue to work offline.

## Response and handling

- Treat reports as confidential and share details only with people explicitly approved by the project owner.
- Preserve only the minimum non-sensitive evidence needed to investigate.
- Revoke or rotate exposed credentials; removing them from a later commit is not sufficient.
- Record the affected language, source revision, licence, pack digest, fix commit and verification.
- Coordinate public disclosure only after the issue and fix have been assessed.

## Repository access

A report, issue, pull request, fork or contribution does not grant repository access. CODEOWNERS requests review but does not enforce it unless a matching branch rule requires code-owner approval.

## Release security

A language pack must retain all required third-party licence and attribution notices and be traceable to its reviewed files and SHA-256 digest. Do not claim a pack is approved, downloadable or signed until the actual artifact and verification evidence exist.
