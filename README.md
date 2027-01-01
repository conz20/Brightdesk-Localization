# Brightdesk Localization

> **Portfolio contract:** This repository follows the [Brightdesk Portfolio Charter](https://github.com/conz20/Brightdesk-suite/blob/main/docs/architecture/BRIGHTDESK_PORTFOLIO_CHARTER.md) alongside its repository-specific requirements.


For the portfolio-level division of responsibility around local media, background work and shared resource boundaries, see the [Brightdesk repository hand-off map](https://github.com/conz20/Brightdesk-suite/blob/main/docs/architecture/REPOSITORY_HANDOFF_MAP.md). This repository retains the specific ownership and release rules described here.

Shared translations, language resources, spelling dictionaries and regional formatting for the ten approved Brightdesk products.

> **Reviewed: 22 December 2026.** The interface wording that the Suite and all ten products use is held in `catalogue/interface`, in 52 languages for the ten products and the Suite's own screens. None of the 51 translations has a recorded review by a speaker of the language, and the products still use their own copies. The 92-entry dictionary metadata catalogue and signed resource-download foundation are on `main`. The private English (Australia) candidate-archive builder was merged in PR #7 on 12 November 2026; the archive remains candidate-only and non-installable. No distributable dictionary pack, approved production signing key, public resource release or ten-product product integration is verified. The shared translation-catalogue schema, source-only English common catalogue and offline resolver were merged to `main` in PR #8 on 14 November 2026. That separate shared-message catalogue now has unreviewed translations in the same 51 languages. The resolver keeps showing English until a speaker marks them reviewed, and no product uses it yet.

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

## Interface wording in 52 languages

- `catalogue/interface/words` has one file per language, combining the wording of the Suite and the ten products. Wording that differs between products is kept.
- `catalogue/interface/index.json` records which product uses each entry and the exact commit it came from.
- [Interface language status](docs/INTERFACE_LANGUAGE_STATUS.md) shows each language, its review status and the wording most worth checking.
- [Translating Brightdesk](docs/TRANSLATING.md) explains how to correct, review, import and export wording.

The export recreates each product's language files exactly. Automated checks refuse missing, empty or damaged wording; they cannot judge whether a translation reads well. A daily workflow brings in wording changes from the products and keeps corrections made here.

## Current implementation

- A pinned source catalogue with **92 unique language/locale metadata entries** from the upstream **wooorm/dictionaries** snapshot.
- A pack availability index that tracks the build and verification state of every catalogue entry.
- Node.js **26.14.0** validation for unique locale IDs, pinned source revisions, licence expressions, official update distribution and evidence requirements for verified packs.
- A tested, dependency-free resource downloader and Ed25519 manifest-signing tool. The downloader accepts only the exact documented top-level manifest and resource fields, in addition to checking the official channel, signature, resource sizes and SHA-256 values. It is an engineering foundation only; no production signing key, published resource release or product integration is configured.
- Real English (Australia) engine compatibility evidence on macOS ARM64, with its exact upstream source revision and file identities pinned. The private candidate archive builder retains the dictionary licence/provenance file and separately pinned repository-root MIT notice; it remains non-installable and must not alter the verified-pack index.
- GitHub Actions quality checks run on standard GitHub-hosted Ubuntu. This repository is public.

**Important:** The 92 entries are catalogue metadata, not 92 completed offline dictionaries. The current pack index correctly marks all 92 entries as `not-built`; zero packs are presently verified or downloadable. The English (Australia) compatibility test is a single-platform engine result, not legal approval or a distributable pack. The four general UI language files in the Suite are translations, not spelling dictionaries.

## Worldwide spelling dictionary delivery

See [Worldwide spelling dictionaries](docs/WORLDWIDE_DICTIONARY_PACKS.md) for the owner requirements, source evidence, distribution design and acceptance rules.

The intended architecture creates one integrity-checked dictionary pack per locale and distributes packs through the official Brightdesk update channel. The source data is acquired at build/release preparation time only. Customer products must never download language files directly from third-party dictionary hosts.

The pinned 92-entry source set is approximately **300 MB uncompressed**. Packs will therefore be distributed individually through official Brightdesk resource updates rather than inflating every product installer with every language.

A pack is not marked `verified` until its redistribution licence and attribution are checked, the actual spelling engine accepts it, representative language tests pass, and the official release asset has a verified size and SHA-256 hash.

The follow-up review has also recorded 27 additional primary-language candidates and one Norwegian regional-variant group. Their source paths and locale mappings are in `catalogue/dictionary-source-discovery.json`; observed licence declarations and blockers are in `catalogue/dictionary-license-review.json`. **Zero candidates are cleared for distribution.** A licence reference is not legal approval, and no candidate has been added to the approved pack index.

The static engine review against the pinned `nspell 2.1.5` feature table is in `catalogue/dictionary-engine-review.json`. Fourteen of the 27 additional candidates have no documented unsupported directive beyond `SET`; 13 contain at least one further unsupported feature. This is not an engine test: **zero candidates have verified engine compatibility**, and no candidate is cleared for distribution.

Spelling lists for 22 languages (French, German, Spanish, Italian, Russian, Turkish, Dutch, Swedish, Greek, Persian, Hebrew, Romanian, Danish, Czech, Indonesian, Korean, Norwegian, Polish, Brazilian Portuguese, Slovak, Ukrainian and Vietnamese) are added to the products themselves. Arabic, Hungarian and Filipino are checked there with Hunspell. [What was checked](docs/licence-reviews/bundled-word-lists.md) records their licences, and their source files are in `resources/spelling-sources`. They are not packs of the catalogue above.

## Official resource downloader

The shared HTTPS downloader and release-manifest signer are documented in [Official resource downloads](docs/RESOURCE_DOWNLOADS.md). They retrieve and verify the latest detached Ed25519 manifest from the official Brightdesk-Localization release channel, verify resource size and SHA-256, and install verified files safely. They do not make unbuilt or uncleared dictionaries downloadable. Production use remains blocked until a public signing key is pinned into customer builds, approved assets are published and the ten products are integrated and verified.

## Online, offline and combined dictionary use

The required design supports all three modes across the ten products:

- **Online:** Discover, download and update selected dictionaries through official Brightdesk resources.
- **Offline:** Keep using installed dictionaries and spellchecking without internet access.
- **Combined:** Use installed dictionaries immediately, check for official Brightdesk packs and updates while connected, and automatically fall back to installed dictionaries when disconnected.

Spellchecking remains local in every mode. Document text is not sent to a remote spelling service. Internet access is optional for spelling checks, and third-party dictionary downloads are not permitted.

This is the required architecture; the runtime integration and dictionary pack payloads are not yet verified as complete.

## Shared translation catalogues and localisation runtime

**Status:** The first versioned translation-catalogue schema, shared offline resolver and source-only English common catalogue were merged to `main` through PR #8 on 14 November 2026 (merge commit [`44ba1dcd`](https://github.com/conz20/Brightdesk-Localization/commit/44ba1dcd82e066fe0e152454aa12364031275044)). Its 22 messages have unreviewed translations in 15 languages, which the resolver does not activate, and no product uses it yet. The wording the products already use is held separately in `catalogue/interface`, described above; moving it into this message format is outstanding. The dictionary catalogue is not a translation catalogue. Keep spelling dictionaries, hyphenation data, interface translations and document-language settings as distinct resource types with separate validation and availability status.

The draft contract is documented in [the translation catalogue contract](docs/TRANSLATION-CATALOGUE-CONTRACT.md). It covers source messages, common and product ownership, explicit overrides, review status, locale fallback, placeholder checks and CLDR-backed plural selection.

Brightdesk-Localization is the source of truth for shared translation catalogues, locale metadata, translation rules and translation-quality evidence for all ten approved products.

### Catalogue structure and ownership

The implementation must provide:

- A shared/common catalogue for messages used by two or more Brightdesk products.
- A separate product catalogue for each product's own messages.
- Explicit product-level overrides when a product genuinely needs different wording for a shared message. Overrides must be intentional, reviewable and tested; do not silently fork shared wording.
- Stable, language-neutral message IDs. English source text must be the message value, not the identifier. Changing English wording must not silently change the message ID or disconnect existing translations.
- Translator context for ambiguous or short strings, including where the message appears, what it describes, intended meaning, tone, character limits and whether it is a noun, verb or action.
- A source-language entry for every message, including product-specific messages, with a documented source-language fallback.
- A documented catalogue schema, versioning rules and migration guidance so all ten products interpret the same catalogue consistently.

The catalogue must not force product-specific terminology into unrelated products. Product repositories continue to own their domain wording and user experience; shared wording belongs here only when the meaning is genuinely common.

### Lookup, overrides and fallback

The shared lookup contract must be deterministic and consistent in all ten products:

1. Resolve the locally selected interface locale using a valid BCP 47 language tag.
2. Prefer an explicitly approved product override when one exists for that message.
3. Otherwise use the product's own translation where the message is product-specific, or the shared translation where the message is common.
4. For a regional locale with no regional translation, fall back to its approved parent-language catalogue where available.
5. If a translation is missing, incomplete, invalid or unavailable, show the original English source message rather than a blank string, message ID or broken placeholder.

Fallback must work without internet access. Missing translations must be reported by the validation tooling, not silently treated as completed translation work. An intentionally empty value must be explicitly represented and reviewed; an absent or invalid entry must never be interpreted as an intentional blank.

The interface locale, document proofing language, and regional formatting preferences are separate settings. Changing the language used for spellchecking a document must not unexpectedly change the product interface language.

### Message syntax and translation safety

The catalogue format and runtime must support:

- Named placeholders with documented meaning and type. Translators must be able to reorder placeholders naturally for their language.
- Placeholder parity checks so a translation cannot accidentally omit, rename or corrupt a required value.
- Plural messages using the correct language-specific plural categories from Unicode CLDR, including every required category and an `other` fallback.
- Select-style message variants where grammar or wording genuinely depends on a supplied value.
- A documented, consistent message-format syntax and escaping rules. Malformed patterns must be rejected before release.
- Preservation of product data, file-format syntax, code samples, keyboard shortcuts, URLs, identifiers and other non-translatable tokens.
- Complete sentences or context-aware messages rather than concatenating translated sentence fragments.

Use a maintained, deterministic message-format implementation with a versioned compatibility contract. Do not invent language-specific plural rules in product code or implement separate, conflicting interpolation engines in individual products.

### Locale standards and regional formatting

The localisation system must:

- Use canonical BCP 47 language tags for language, script and region distinctions. Validate and normalise tags consistently.
- Use Unicode CLDR-backed rules for locale-sensitive dates, times, numbers, decimal and grouping separators, percentages, currencies, measurements and plural behaviour.
- Keep time-zone selection explicit; a locale or country must not be treated as a time zone.
- Support right-to-left languages, bidirectional text isolation, mixed-direction text, script shaping, combining marks and complex-script input.
- Use direction-aware layouts and controls. Do not assume that every interface element should be mechanically mirrored in an RTL layout.
- Preserve the underlying numeric value and canonical stored data when displaying localised formatting. Localised display strings must not corrupt calculations, sorting, interchange or saved file formats.
- Keep interface language, document language, regional format and system-locale detection independently testable.

A product may use the operating system's locale as its initial default, but a user's explicit local preference must take precedence. Store preferences locally; do not introduce customer accounts, cloud profiles or synchronisation.

### Translation workflow and language governance

Provide a documented contribution workflow that allows a translator to:

- Start a new locale from the complete English source catalogue.
- Translate shared messages first, then product-specific messages.
- Submit partial catalogues without making unfinished translations appear complete.
- See the message ID, source English, product, context, placeholders, plural pattern and glossary guidance together.
- Review changes through a pull request before they become an approved catalogue revision.

Maintain a Brightdesk terminology glossary so product names, commands, controls and technical terms remain consistent across all ten products. Record translator attribution, source/provenance information, review status and whether machine-assisted translation was used. Machine-generated translations must not be represented as human-reviewed or approved without the required review.

Translation content must be created from the plain meaning and context of Brightdesk's own English source messages. Do not copy another vendor's translated interface, proprietary catalogue or translation memory. Third-party translation data may be used only after its source, licence, attribution and redistribution rights have been reviewed and cleared.

### Catalogue validation and release acceptance

Add automated checks and regression tests for:

- Unique, stable message IDs and valid catalogue/schema versions.
- Valid, canonical locale tags and declared source-language metadata.
- Duplicate, missing, unexpected and malformed catalogue entries.
- Correct product ownership and explicit shared-message overrides.
- Valid message-format syntax, placeholder names and placeholder parity.
- Required plural categories and valid plural/select variants.
- Accidental empty strings, untranslated source text, broken Unicode, invalid escaping and damaged non-translatable tokens.
- Missing-translation and completion reports for every locale and product, with intentional English fallback shown honestly.
- Regional fallback, product override precedence and deterministic English fallback.
- RTL and bidirectional rendering cases, long translated strings, text expansion, combining marks and complex scripts.
- Regression fixtures covering all ten products and representative locales.

Validation must distinguish a technically well-formed catalogue from a linguistically reviewed translation. A passing structural check does not prove translation accuracy. Locale readiness must show separate states for catalogue completeness, technical validation, linguistic review and product integration.

### Packaging, updates and offline behaviour

- Ship a complete English source catalogue with every product so the interface always has a usable offline fallback.
- Include approved translations in the installer or deliver them as versioned, integrity-checked language resources through official Brightdesk update infrastructure.
- Use authenticated manifests, exact catalogue revisions and SHA-256 asset hashes for downloadable resources. Validate a resource before making it active.
- Install updates atomically. A failed, interrupted, incompatible or corrupt update must leave the last known-good local catalogue available.
- Keep installed translations available offline. The product must not require an internet connection, external translation API, third-party runtime download or remote translation service to display its interface.
- Acquire external source material only during controlled engineering or release preparation. Customer products may access the internet only for official Brightdesk product updates and approved Brightdesk language-resource discovery, downloads and updates.
- Never upload customer documents, typed text, selections, application content or personal data for translation.

### Implementation sequence

1. Define and version the translation catalogue schema, message-ID rules, locale metadata and lookup/fallback contract.
2. Add shared/common and product-specific catalogue fixtures, including a reviewed example of a product override.
3. Implement the parser, lookup, plural/interpolation handling and validation without duplicating the runtime in each product.
4. Add glossary, translator context, attribution, review status and per-product/per-locale completion reports.
5. Integrate the shared contract into all ten product repositories and keep product-specific wording with its owning product.
6. Add local preference handling, regional formatting, RTL and complex-script verification.
7. Add offline-safe packaging and official Brightdesk resource updates with integrity checks, atomic activation and rollback.
8. Verify the complete workflow on Windows, macOS and Linux before describing any language or product as supported.

These are implementation requirements, not claims that the translation runtime, catalogue files, translation coverage or product integrations already exist.

## Development

Requirements:

- Node.js **26.14.0**

Current commands:

```bash
npm test
npm run check:catalogue
npm run check:words
npm run words:report
```

These commands validate the dictionary catalogue, the message resolver and the interface wording. They do not prove translation quality, regional formatting or product integration. Add focused commands and regression tests as those capabilities are built.

## Status and evidence

No worldwide dictionary coverage claim should be made until actual dictionary pack payloads, licence records, engine compatibility tests, official release assets and online, offline and combined-mode integration checks are available.

No translation-language or localisation-runtime support claim should be made until the corresponding catalogue exists, its schema and fallback tests pass, required linguistic review is recorded, and every claimed product integration has been verified on its supported operating systems. Unsupported, incomplete or unverified languages and product integrations must remain clearly identified.


## Development toolchain

Brightdesk Localization uses Node.js **26.15.1 LTS** for validation, dictionary-candidate generation and GitHub-hosted CI. This is a developer/build requirement only. Customers receive signed Brightdesk language resources through the approved Brightdesk delivery path, not through this repository's developer environment.
