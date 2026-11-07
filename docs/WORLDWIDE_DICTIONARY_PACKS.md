# Worldwide spelling dictionaries

## Owner requirement

Brightdesk must grow broad, practical spelling-dictionary coverage for languages and regional variants around the world. The same shared language-pack system must serve exactly the ten approved products: Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do and Workspace.

A language appearing in a catalogue is not proof that a usable dictionary is packaged, compatible with the spelling engine or available offline. Public claims must be based on a built pack, licence review, engine compatibility tests and verified release asset.

## Current evidence

- **catalogue/dictionaries.json** is a pinned metadata snapshot of the **wooorm/dictionaries** repository at commit **8cfea406b505e4d7df52d5a19bce525df98c54ab**. The source snapshot date is 9 September 2024.
- The upstream repository's latest commit was checked on 7 November 2026 and still resolves to that same commit. The current snapshot contains 92 unique language/locale entries.
- **catalogue/dictionary-pack-index.json** tracks all 92 entries. At this foundation stage, zero entries are marked verified or installable; all remain **not-built**.
- The source repository's dictionary files total approximately 300 MB before compression. Some individual entries are unusually large, so putting every dictionary into every Suite and product installer would inflate all eleven customer installers unnecessarily.
- The current Suite dictionary metadata marks the source entries **nspell-subset-review-required**. Engine compatibility is not established merely because a source folder exists.
- The four current general UI translation JSON files in the Suite are interface-language packs, not spelling dictionaries. They must not be counted as dictionary coverage.

## Distribution architecture

1. **Pinned source acquisition happens during Brightdesk's build/release preparation**, never from a customer's running product. Each pack build uses the exact upstream commit recorded in the catalogue and stores the original licence and attribution evidence.
2. Build one versioned **.bddict** asset per locale. Each pack contains its dictionary files, manifest, SHA-256 integrity values, source revision, licence expression, licence text and upstream attribution.
3. Test every pack against the actual Brightdesk spelling engine before marking it **verified**. Test decoding, dictionary load, representative words, diacritics, script handling and important affix/compound rules. A pack that fails or lacks representative test evidence remains unavailable.
4. Publish verified assets and the generated pack index through the official **Brightdesk-Localization** release channel. The index records the locale, version, exact asset filename, size, SHA-256, licence and compatibility evidence.
5. Customer products may check and download a selected language pack only as an official Brightdesk resource update. Runtime URLs must point only to the official Brightdesk release channel; customers' products must never fetch dictionaries directly from upstream dictionary projects or other third parties.
6. Verify the complete asset hash before installation. Install into a per-locale folder atomically, preserve existing user data, and retain local integrity checks so spellchecking works offline after installation.
7. Keep language selection local. Multiple dictionaries may be installed at once. The editor roadmap includes per-document language selection and mixed-language passages where the product's editing model supports them.

## Pack index status

The allowed states are:

- **not-built**: no distributable package has been generated.
- **licence-review**: original redistribution rights or notices still need review.
- **engine-review**: data exists, but engine compatibility tests are incomplete.
- **unsupported**: the current engine or product cannot reliably support the source.
- **verified**: a pack exists, its licence and source are checked, its complete asset hash is recorded, and commit-linked compatibility tests passed.

Only **verified** entries may expose a download asset. The validator rejects installable assets attached to any other state.

## Licence and language coverage safeguards

Dictionary data is not automatically free to redistribute. Preserve each upstream licence expression, full licence text where supplied, authorship and source attribution. Entries with unresolved or incompatible terms must not be packaged or distributed until reviewed.

The current 92-entry catalogue is the starting baseline, not a claim to cover every language spoken worldwide. Further language sources may be added only after source authenticity, licence compatibility, writing-system support and test quality are established. Be transparent about unsupported languages and regional variants.

## Validation

Use Node.js **24.22.2**:

- **npm run check:catalogue** validates the pinned source catalogue and the full 92-entry availability index.
- **npm test** validates unique IDs/locales, pinned source revisions, official-only distribution, licence alignment and the rule that unverified packs cannot be downloaded.
- The repository's quality workflow uses an already registered self-hosted runner; it does not request paid hosted runners.

## Customer requirements

- No customer accounts, sign-in, passwords, subscriptions or paid tiers.
- Normal spelling checks use installed local dictionaries and work offline.
- Customer internet access is restricted to official Brightdesk Suite, product and language-resource updates.
- No runtime access to third-party dictionary hosts, no cloud storage or remote spelling service.
- Keep product scope fixed at the ten approved Brightdesk products. Brightdesk-AI and Localization are engineering infrastructure, not customer applications.
