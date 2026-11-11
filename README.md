# Brightdesk Localization

Shared translations, language resources, spelling dictionaries and regional formatting for the ten approved Brightdesk products.

> **Current status:** Initial worldwide dictionary catalogue and validation foundation implemented. Dictionary pack payloads, engine compatibility results and official update assets are not yet available.

## Scope

This repository is shared engineering infrastructure for exactly these ten customer products:

- Brightdesk Pages
- Brightdesk Sheets
- Brightdesk Decks
- Brightdesk Notes
- Brightdesk Database
- Brightdesk Forms
- Brightdesk Lists
- Brightdesk Planner
- Brightdesk To Do
- Brightdesk Workspace

It is not an eleventh customer application.

## Current implementation

- A pinned source catalogue with **92 unique language/locale metadata entries** from the upstream **wooorm/dictionaries** snapshot.
- A pack availability index that tracks the build and verification state of every catalogue entry.
- Node.js **24.22.2** validation for unique locale IDs, pinned source revisions, licence expressions, official update distribution and evidence requirements for verified packs.
- A self-hosted-only quality workflow; no paid hosted runners are requested.

**Important:** The 92 entries are catalogue metadata, not 92 completed offline dictionaries. The current pack index correctly marks all 92 entries as `not-built`; zero packs are presently verified or downloadable. The four general UI language files in the Suite are translations, not spelling dictionaries.

## Worldwide spelling dictionary delivery

See [Worldwide spelling dictionaries](docs/WORLDWIDE_DICTIONARY_PACKS.md) for the owner requirements, source evidence, distribution design and acceptance rules.

The intended architecture creates one integrity-checked dictionary pack per locale and distributes packs through the official Brightdesk update channel. The source data is acquired at build/release preparation time only. Customer products must never download language files directly from third-party dictionary hosts.

The pinned 92-entry source set is approximately **300 MB uncompressed**. Packs will therefore be distributed individually through official Brightdesk resource updates rather than inflating every product installer with every language.

A pack is not marked `verified` until its redistribution licence and attribution are checked, the actual spelling engine accepts it, representative language tests pass, and the official release asset has a verified size and SHA-256 hash.


The follow-up review has also recorded 27 additional primary-language candidates and one Norwegian regional-variant group. Their source paths and locale mappings are in `catalogue/dictionary-source-discovery.json`; observed licence declarations and blockers are in `catalogue/dictionary-license-review.json`. **Zero candidates are cleared for distribution.** A licence reference is not legal approval, and no candidate has been added to the approved pack index.


The static engine review against the pinned `nspell 2.1.5` feature table is in `catalogue/dictionary-engine-review.json`. Fourteen of the 27 additional candidates have no documented unsupported directive beyond `SET`; 13 contain at least one further unsupported feature. This is not an engine test: **zero candidates have verified engine compatibility**, and no candidate is cleared for distribution.

## Online, offline and combined dictionary use

The required design supports all three modes across the ten products:

- **Online:** Discover, download and update selected dictionaries through official Brightdesk resources.
- **Offline:** Keep using installed dictionaries and spellchecking without internet access.
- **Combined:** Use installed dictionaries immediately, check for official Brightdesk packs and updates while connected, and automatically fall back to installed dictionaries when disconnected.

Spellchecking remains local in every mode. Document text is not sent to a remote spelling service. Internet access is optional for spelling checks, and third-party dictionary downloads are not permitted.

This is the required architecture; the runtime integration and dictionary pack payloads are not yet verified as complete.

## Other localisation foundations

Planned and ongoing shared capabilities include:

- Stable translation message identifiers and English fallback.
- Locale selection, plural rules and right-to-left/bidirectional text.
- Date, time, number, currency and measurement formatting.
- Locale-aware parsing where product data requires it.
- Missing-string reports, translator context and catalogue validation.
- Versioned shared resources consumed consistently by all ten products.

Product-specific terminology and domain messages remain owned by the relevant product repository. Do not translate file-format syntax or persisted canonical data in ways that break interoperability.

## Development

Requirements:

- Node.js **24.22.2**

Commands:

```bash
npm test
npm run check:catalogue
```

The dictionary system supports online, offline and combined operation. Internet access is optional for spelling checks; online catalogue, pack downloads and updates use official Brightdesk resources only. Spellchecking remains local, with automatic fallback to installed dictionaries when disconnected.

## Status and evidence

No worldwide dictionary coverage claim should be made until actual dictionary pack payloads, licence records, engine compatibility tests, official release assets and online, offline and combined-mode integration checks are available. Unsupported or unverified languages must remain clearly identified.
