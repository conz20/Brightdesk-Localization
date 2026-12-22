# Worldwide spelling dictionaries

## Owner requirement

Brightdesk must grow broad, practical spelling-dictionary coverage for languages and regional variants around the world. The same shared language-pack system must serve exactly the ten approved products: Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do and Workspace.

A language appearing in a catalogue is not proof that a usable dictionary is packaged, compatible with the spelling engine or available offline. Public claims must be based on a built pack, licence review, engine compatibility tests and verified release asset.

## Required operating modes

The shared dictionary system must support **online, offline and combined (hybrid) operation** across all ten products. These are complementary modes, not competing alternatives.

- **Online:** When connected, Brightdesk can check the official Brightdesk dictionary catalogue, discover available language packs, download selected packs and check for pack updates. Dictionary files must come only from official Brightdesk distribution. Spellchecking itself still runs locally after a pack is installed.
- **Offline:** Installed dictionaries remain available and spellchecking continues without an internet connection. Language selection and installed-pack settings remain local. A pack that has not been installed cannot be downloaded until an approved Brightdesk connection is available.
- **Combined (hybrid):** Brightdesk uses installed local dictionaries immediately and checks the official Brightdesk source for additional packs and updates when a connection is available. If the connection is lost, it automatically continues with installed dictionaries without interrupting local spellchecking.

Internet access is optional for normal spelling checks. Brightdesk must not send document text to a remote spelling service; online access is for official catalogue, dictionary-pack and update delivery. No customer account, subscription or third-party runtime dictionary host is required.

These are required behaviours for the architecture. They are not a claim that the runtime integration or any dictionary pack is already complete or verified.

## Current evidence

- **catalogue/dictionaries.json** is a pinned metadata snapshot of the **wooorm/dictionaries** repository at commit **8cfea406b505e4d7df52d5a19bce525df98c54ab**. The source snapshot date is 9 September 2024.
- The upstream repository's latest commit was checked on 7 November 2026 and still resolves to that same commit. The current snapshot contains 92 unique language/locale entries.
- **catalogue/dictionary-pack-index.json** tracks all 92 entries. Zero entries are marked verified or installable; all remain **not-built**. A new source-integrity file pins the exact upstream Git blob IDs for the English (Australia) affix, dictionary, licence, readme and package metadata.
- The source repository's dictionary files total approximately 300 MB before compression. Some individual entries are unusually large, so putting every dictionary into every Suite and product installer would inflate all eleven customer installers unnecessarily.
- The current Suite dictionary metadata marks the source entries **nspell-subset-review-required**. Engine compatibility is not established merely because a source folder exists.
- The four current general UI translation JSON files in the Suite are interface-language packs, not spelling dictionaries. They must not be counted as dictionary coverage.
- The licence file of each of the 92 entries was read on 23 December 2026. [What the licence files say](licence-reviews/README.md) lists the ones that disagree with the catalogue, have no licence statement or need their sources traced. It clears nothing for distribution.

## Additional source discovery candidates

The pinned wooorm snapshot is not the only possible source of language coverage. A 7 November 2026 repository-tree inspection found additional candidate collections:

- **LibreOffice/dictionaries** — 68 top-level folders with Hunspell .aff/.dic files.
- **JetBrains/hunspell-dictionaries** — 53 top-level folders with Hunspell .aff/.dic files.
- **elastic/hunspell** — its configuration enumerates a wider range of variants and records source/license metadata, but some records explicitly say the licence is unavailable or "None".
- **plainlib/dictionaries** — a 120+ language/variant aggregate is useful for discovery, but its README says the authoritative licence remains the original upstream licence and it does not provide a complete machine-readable per-file licence list.

The current 92-entry catalogue contains **59 distinct primary language subtags**; the remaining entries include regional or script variants. A conservative primary-subtag comparison against LibreOffice folder names surfaced 28 candidate folder codes not represented by the current baseline:

**af, an, ar, as, be, bn, bo, bs, ckb, gu, gug, hi, id, kmr, kn, lij, lo, mr, no, or, pa, sa, si, sq, sw, ta, te, th.**

The follow-up tree inspection identified **27 additional primary-language candidates** with a visible .aff and .dic file pair. The no source folder is different: it contains separate nb_NO and nn_NO dictionary pairs, which map to the existing Bokmål (nb) and Nynorsk (nn) baseline entries. It is therefore tracked as a regional-variant review group, not counted as a new primary language. The proposed locale tags and exact source-file paths are recorded in **catalogue/dictionary-source-discovery.json**.

The candidate filenames, locale mappings and evidence status are recorded in `catalogue/dictionary-source-discovery.json`. A separate, pinned source review is recorded in `catalogue/dictionary-license-review.json`. It covers all 27 additional primary-language candidates and the Norwegian Bokmål/Nynorsk regional files, with the observed licence declarations, evidence-file paths and unresolved blockers.

The review found declared licence references for some candidates, but not automatic clearance. Examples include mixed wordlist provenance, source chains involving third-party corpora, ShareAlike conditions, missing full notices, ambiguous links between a generic COPYING file and the actual spelling files, and one README reference to a CC0 file that is absent from the pinned tree. Three candidates have no licence/attribution evidence in the inspected folder. The Norwegian files include material with CC BY 4.0 and CLARIN PUB +BY attribution requirements, plus inherited affix files whose provenance still needs review.

**Distribution clearance: zero.** Every candidate remains blocked from packaging and the approved pack index. The review records declared terms for evidence only; it does not interpret them as legal approval. The full licence text, author rights, source dataset terms, attribution, modification/share-alike duties and any other redistribution obligations must be reviewed before a pack can be built.

This is a discovery shortlist only. The registry marks every entry **discovery-only**, **licence review pending** and **engine compatibility not tested**. Some source folders have no obvious licence file; others include one or more notices that still need to be read and matched to the actual dictionary files. A visible licence filename is not proof that redistribution is permitted. None of these candidates is added to the approved dictionary catalogue or pack index.

Pinned source revisions checked on 7 November 2026:
- LibreOffice/dictionaries:  c0865a85eb67dc377f2cf8e8fe2c4fa9e53f0dcb (latest commit 6 November 2026).
- JetBrains/hunspell-dictionaries:  d333eb4b532941468e9edaa7658cefaf4606714f (latest commit 23 February 2018; discovery-only due to age).
- elastic/hunspell:  cc1e74c4ca711f0625f6b73f883197794379aa97 (latest commit 25 October 2014; discovery-only due to age and mixed/unknown licence metadata).

These counts are repository folder counts, not unique-language counts and not verified downloadable-pack counts. Collections overlap and may contain different versions, naming conventions, duplicate variants, unsupported rules or restrictive/unresolved licences. Do not merge them directly into the approved catalogue. For each new candidate, first map the exact source commit, locale tag, dictionary files, authors, redistribution licence and full notice; then run the same compatibility and integrity gates as existing entries.

Discovery references: [LibreOffice dictionaries](https://github.com/LibreOffice/dictionaries), [JetBrains Hunspell dictionaries](https://github.com/JetBrains/hunspell-dictionaries), [Elastic Hunspell configuration](https://github.com/elastic/hunspell/blob/master/conf.yaml), and [plainlib dictionary collection](https://github.com/plainlib/dictionaries/blob/main/README.md).

## Spelling-engine compatibility review

The pinned candidate affix files have now been compared with the documented feature table for **nspell 2.1.5**, the version declared by Brightdesk Suite. The full static inventory, including source blob hashes, is recorded in `catalogue/dictionary-engine-review.json`.

- **14 of 27** additional candidates contain no directive documented as unsupported by nspell other than `SET`.
- **13 of 27** contain at least one additional directive that nspell 2.1.5 documents as unsupported, including examples such as `MAP`, `BREAK`, `CIRCUMFIX`, `IGNORE`, `COMPLEXPREFIXES`, `AF` and `COMPOUNDFLAG`.
- The engine documentation also marks `SET` as unsupported. Brightdesk has a decoding layer that reads the declared encoding and decodes both files before passing text to nspell, but the `SET` line remains in the affix text. That complete path still needs an executable regression test against real dictionary files.
- Some dictionaries have very large affix-rule tables; the engine must be measured for parsing time and memory. Thai and Lao need word segmentation that the current product text matcher does not provide. The Tibetan source describes syllable-level checking and does not handle compound words through Hunspell alone.
- Norwegian Bokmål and Nynorsk each use their own source affix file. The current nspell feature table marks `COMPOUNDFLAG` unsupported for both, and Bokmål also uses `CHECKCOMPOUNDTRIPLE` and `SIMPLIFIEDTRIPLE`.

This is a **static feature comparison only**. It does not prove a dictionary loads, gives correct results, handles the script correctly, or performs acceptably. The engine review currently records **zero compatibility-verified candidates**. All actual parser tests, representative word tests, tokenizer checks, performance tests and product integration checks remain outstanding.

## Distribution architecture

1. **Pinned source acquisition happens during Brightdesk's build/release preparation**, never from a customer's running product. Each pack build uses the exact upstream commit recorded in the catalogue and stores the original licence and attribution evidence.
2. Build one versioned .bddict asset per locale. Each pack contains its dictionary files, manifest, SHA-256 integrity values, source revision, licence expression, licence text and upstream attribution.
3. Test every pack against the actual Brightdesk spelling engine before marking it **verified**. Test decoding, dictionary load, representative words, diacritics, script handling and important affix/compound rules. A pack that fails or lacks representative test evidence remains unavailable.
4. Publish verified assets and the generated pack index through the official **Brightdesk-Localization** release channel. The index records the locale, version, exact asset filename, size, SHA-256, licence and compatibility evidence.
5. Customer products may check the official Brightdesk dictionary catalogue and download selected language packs or updates only through the official Brightdesk resource channel. Runtime URLs must point only to the official Brightdesk release channel; customers' products must never fetch dictionaries directly from upstream dictionary projects or other third parties.
6. In online mode, use the official catalogue to discover available packs, retrieve approved pack metadata, download selected packs and check for updates. Downloaded packs are verified before installation.
7. In offline mode, load installed packs from local storage and continue spellchecking without network access. Keep language selection, installed-pack records and integrity checks available locally.
8. In combined mode, prefer installed local dictionaries for immediate checking while connected; use the official Brightdesk channel for pack discovery and updates. On connection loss, automatically continue with installed local dictionaries.
9. Keep the spelling engine local in every mode. Do not transmit document text to an online spelling service. Keep language selection local. Multiple dictionaries may be installed at once; the editor roadmap includes per-document language selection and mixed-language passages where the product's editing model supports them.

## Pack index status

The allowed states are:

- **not-built**: no distributable package has been generated.
- **licence-review**: original redistribution rights or notices still need review.
- **engine-review**: data exists, but engine compatibility tests are incomplete.
- **unsupported**: the current engine or product cannot reliably support the source.
- **verified**: a built pack has source-linked redistribution-clearance evidence (review date, exact source revision and licence, evidence-file path and SHA-256, explicit permission to redistribute, and confirmation that required notices are included); its exact Hunspell 1.7.6 + ICU4X 2.4.0 engine result is recorded; its asset SHA-256 and size are recorded; and dated, commit-linked compatibility tests have passed on Windows, macOS and Linux. Recognizing a licence expression in the catalogue is not legal clearance.

Only **verified** entries may expose a download asset. The validator rejects installable assets attached to any other state.

## Pack verification evidence contract

The pack-index validator now treats a recognized licence expression as syntax metadata only. It is not a legal approval. A pack may move to `verified` only when its record includes:

- A reviewed clearance record tied to the exact pinned catalogue/source revision and exact licence expression.
- A stable review evidence path and SHA-256 digest, review date, reviewer role, explicit redistribution permission, and confirmation that the required licence/attribution notices are included.
- Exact spelling-engine compatibility metadata for Hunspell 1.7.6 and ICU4X 2.4.0.
- A dated test report linked to both the test-suite commit and the Engine commit, with successful coverage recorded for Windows, macOS and Linux.
- The final .bddict asset name, byte size and SHA-256 digest.

These fields are release gates, not a substitute for an actual legal review, the presence and hash verification of the evidence file, or executed build and test jobs. The pack builder/release process must inspect the evidence file and compare its digest; this repository currently has no cleared pack evidence or built dictionary asset. All 92 index entries therefore remain `not-built`.

## Licence and language coverage safeguards

Dictionary data is not automatically free to redistribute. Preserve each upstream licence expression, full licence text where supplied, authorship and source attribution. Entries with unresolved or incompatible terms must not be packaged or distributed until reviewed.

The English (Australia) dictionary from this pinned baseline has passed the real native Hunspell/ICU4X compatibility test on the private macOS ARM64 runner. The test checks Australian roots and inflections, common US spellings and locale-aware text checking. This is engine evidence for one platform only. It is not licensing clearance, full platform qualification or a product release. The shared engine PR recording that test remains open for review.

A private candidate builder is being added for this one dictionary. It retains the exact original `.aff`, `.dic`, full dictionary licence/provenance file, readme, package metadata and separately pinned repository-root MIT notice in a ZIP candidate with `candidate-only` status and `installable: false`. It deliberately has no product-installable `manifest.json`, is generated only in temporary private CI storage, and is not uploaded or published. The approved pack index remains unchanged with every entry at `not-built`.

The current 92-entry catalogue is the starting baseline, not a claim to cover every language spoken worldwide. Further language sources may be added only after source authenticity, licence compatibility, writing-system support and test quality are established. Be transparent about unsupported languages and regional variants.

## Validation

Use Node.js **26.14.0**:

- **npm run check:catalogue** validates the pinned source catalogue and the full 92-entry availability index.
- **npm test** validates unique IDs/locales, pinned source revisions, official-only distribution, licence alignment and the rule that unverified packs cannot be downloaded.
- The repository's quality workflow runs these checks on a standard GitHub-hosted Ubuntu runner for every pull request and every change to `main`.

## Customer requirements

- No customer accounts, sign-in, passwords, subscriptions or paid tiers.
- Support online, offline and combined (hybrid) dictionary operation across all ten products.
- Online mode may discover, download and update language packs only through the official Brightdesk resource channel.
- Offline mode must continue spellchecking with installed local dictionaries and must not require a network connection.
- Combined mode must use installed dictionaries immediately, check official Brightdesk resources when connected, and fall back automatically to installed dictionaries when disconnected.
- Spellchecking stays local in every mode; document text is never sent to a remote spelling service.
- No runtime access to third-party dictionary hosts, no cloud storage and no paid language service.
- Keep product scope fixed at the ten approved Brightdesk products. Brightdesk-AI and Localization are engineering infrastructure, not customer products.
