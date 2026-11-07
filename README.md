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

No third-party runtime service, customer account, subscription or cloud dictionary service is part of the design. Normal product use remains local and offline; customer internet activity is restricted to official Brightdesk Suite, product and language-resource updates.

## Status and evidence

No worldwide dictionary coverage claim should be made until actual dictionary pack payloads, licence records, engine compatibility tests, official release assets and offline installation checks are available. Unsupported or unverified languages must remain clearly identified.
