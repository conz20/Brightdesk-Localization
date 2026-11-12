# English (Australia) dictionary — licence review evidence

**Review status: PENDING — NOT CLEARED FOR REDISTRIBUTION**  
**Prepared:** 12 November 2026  
**Purpose:** Evidence hand-off for a qualified human rights/licensing review. This document is not legal advice, a legal opinion, or a clearance decision.

No customer-facing pack may be built, signed, indexed as verified, bundled, or distributed on the basis of this document. The catalogue status must remain `not-built`.

## 1. Exact source snapshot

- **Repository:** [wooorm/dictionaries](https://github.com/wooorm/dictionaries)
- **Pinned commit:** `8cfea406b505e4d7df52d5a19bce525df98c54ab`
- **Dictionary directory:** `dictionaries/en-AU/`
- **Upstream package:** `dictionary-en-au` version `3.0.0`
- **Package metadata licence expression:** `(MIT AND BSD)`
- **Package author/contributors:** Titus Wormer; Thomas Beverley.
- **Upstream README scope note:** the `(MIT AND BSD)` expression is stated for the dictionary and affix files; the README separately identifies the remainder of the package as MIT, copyright Titus Wormer.

The following five source files are pinned in `catalogue/dictionary-source-integrity.json`. Their Git blob IDs must be rechecked against the pinned commit before any future build:

| File | Git blob SHA |
|---|---|
| `index.aff` | `9e7cb1e2f1c2cc3faff5a7ae2d5c041091017bdb` |
| `index.dic` | `c7e8ccb71535d1c854ee0ba71cf27cfc93ac48ba` |
| `license` | `ba8e81a2847b17228734e98530c5ad52e25ae526` |
| `readme.md` | `636c1a5061a38642da871295390e276e8ecb453e` |
| `package.json` | `617a6eb400561a88221e29196f87c32642a15967` |

The repository-root `license` file is a separate MIT notice, blob `32e7a3d93ca5a2b8cce57405841a44e78f3fbb55`, at the same pinned commit. It is separately pinned in `catalogue/dictionary-source-integrity.json` and included in the candidate archive as `UPSTREAM_PACKAGE_LICENSE.txt`. This is a conservative notice-preservation step; it is not a legal conclusion about the scope of that notice or whether additional conditions apply.

### Build-specific provenance clarification

The exact pinned `dictionaries/en-AU/license` file ends with the recorded build command:

```text
mk-list --accents=strip en_AU 60
```

The same source notice says the normal dictionary uses SCOWL size 60. It separately says the size-80 level includes the UK Advanced Cryptics Dictionary (UKACD), and separately records that accent information was taken from UKACD. Therefore the notice's general UKACD paragraph must not be treated as proof that the complete UKACD word list is present in this particular size-60 output; equally, the size-60 command alone is not proof that no UKACD-derived material or conditions are relevant. The reviewer must determine whether any UKACD-derived data remains in this exact generated en-AU file, including the stated accent information, and whether the UKACD verbatim-document condition is triggered.

The same notice says WordNet 1.6 was used to create the inflections database. The size-60 build description includes inflections added to the 12Dicts material via that inflections database. This is a concrete provenance link that warrants checking for WordNet-derived content in the delivered `.dic` file and preserving the complete applicable WordNet notice and disclaimer. It is not resolved merely by the package-level `(MIT AND BSD)` expression.

The source notice also says the Australian and other normal English dictionaries are generated from SCOWL size 60, while the separately named large dictionaries use size 70. Brightdesk's pinned command explicitly selects `en_AU` size 60; do not substitute assumptions based on the large-dictionary variants.

This clarification narrows the review questions but does not answer them. The reviewer still needs to inspect the exact output and establish which upstream material is actually present, which terms apply to those portions, and which notices must accompany the proposed Brightdesk binary distribution.

## 2. What the upstream evidence says

The upstream English dictionary README says the data is generated from SCOWL through the Hunspell dictionary-generation script. The en-AU licence/provenance file says the English dictionaries come from SCOWL and identifies additional source material and notices. In particular, it records:

- **SCOWL / collective word-list work:** copyright attributed to Kevin Atkinson (2000–2018), with a permission grant covering use, copying, modification, distribution and sale, subject to retaining the copyright and permission notices in copies and supporting documentation.
- **VarCon:** copyright and permission notices attributed to Kevin Atkinson (2000–2016) and Benjamin Titze (2016), with notice-retention conditions.
- **Ispell-derived material:** copyright attributed to Geoff Kuenning (1993), with BSD-style source and binary redistribution conditions, disclaimer, modification-marking requirements, and a restriction on using his name for endorsement or promotion without prior written permission.
- **UK Advanced Cryptics Dictionary (UKACD):** the file states that if UKACD is used in software or redistributed, its copyright notice must be prominently displayed and the UKACD document included verbatim.
- **WordNet:** the file includes Princeton University copyright and licence terms requiring its notice and statements to appear on copies, including modifications, and restricting use of Princeton's name in advertising or publicity.
- **Other acknowledged sources:** the file describes Moby, 12Dicts, ENABLE, Brian Kelk's word list, and other source material as public domain or otherwise usable, with attribution or source-credit language in some cases.

This is a layered provenance inventory, not a single simple licence. The reviewer must inspect the complete pinned `license` file, not rely only on this summary or the package.json expression. The exact scope of each grant, source chain, notice, and restriction must be assessed against the actual `.aff` and `.dic` data and the planned Brightdesk distribution format.

## 3. Candidate archive scope

Localization PR #7 adds a private, deterministic **candidate-only** ZIP builder. Its intended contents are the original `.aff` and `.dic` files, the complete upstream dictionary licence/provenance file, the upstream README, and upstream package metadata. The generated archive is marked `candidate-only`, has `installable: false`, and has no product-installable `manifest.json`.

The successful CI run created the archive only in temporary private runner storage. It was not uploaded as a workflow artifact, committed to the repository, signed for customers, added to the pack index, or released. The root MIT notice identified above is now included as `UPSTREAM_PACKAGE_LICENSE.txt`. Its scope and any additional package-level obligations still require human review.

## 4. Questions the reviewer must resolve

Record a reasoned answer with evidence for each item. “Licence expression present” or “notice file included” is not, by itself, a sufficient answer.

1. **Rights and provenance:** Are the upstream grants adequate for Brightdesk to redistribute the exact pinned Australian `.aff` and `.dic` files, including every incorporated source and contributor? Are there any untraced, later-added, or third-party sources requiring separate permission?
2. **Licence scope:** Does `(MIT AND BSD)` accurately describe the dictionary and affix files in this revision? Which exact portions are under each licence, and how do the additional source notices in the provenance file apply?
3. **UKACD condition:** Is UKACD content present in this generated en-AU dictionary, and if so, does the candidate and eventual customer pack satisfy the stated prominent-notice and verbatim-document condition?
4. **WordNet condition:** Is WordNet-derived material present in this generated en-AU dictionary? If so, are all required notices preserved in every relevant redistribution form, and are the publicity/name restrictions respected?
5. **Ispell/VarCon/SCOWL conditions:** Are source and binary notice requirements, modification marking, and endorsement restrictions satisfied by an unmodified data pack and by any later repackaging?
6. **MIT package remainder:** Confirm the scope of the repository-root MIT notice over the README, metadata, and other retained package material. The candidate now includes the exact pinned notice as `UPSTREAM_PACKAGE_LICENSE.txt`; determine whether any additional package-level conditions or notices apply.
7. **Brightdesk distribution:** Is redistribution inside a free, locally installed commercial/non-commercial desktop software suite permitted under the applicable terms? Identify any required source availability, notices, attribution placement, or restrictions on the installer, pack, documentation, and update channel.
8. **Change control:** What exact changes, if any, may Brightdesk make to the source data? What must be marked as modified? The current candidate builder preserves the upstream data files unchanged.
9. **Conclusion:** Is this exact source snapshot cleared for the proposed Brightdesk distribution? If yes, state the permitted scope and conditions. If no or uncertain, list the blocker and required evidence.

## 5. Required reviewer record

Do not change the pack-index status until a reviewer has completed and approved a separate evidence record containing:

- reviewer name or accountable role, review date, and review scope;
- exact source repository, commit, file blob IDs, and package version reviewed;
- the full licence texts and provenance evidence reviewed, with stable paths and SHA-256 digests;
- a separate finding for every relevant upstream source, licence, notice, and restriction;
- explicit permission or a reasoned basis for the proposed redistribution scope;
- required attribution and notice files, and confirmation they are included in the final pack;
- any modification, source-availability, or downstream distribution conditions;
- a signed/approved conclusion and the precise pack/build revision it covers.

A review of this source revision does not automatically clear later upstream revisions, other locales, other dictionary sources, or different package contents.

## 6. Current gate

| Gate | Current finding |
|---|---|
| Exact source revision and five file identities pinned | Evidence recorded |
| Upstream licence/provenance file inspected | Evidence recorded; human assessment pending |
| Root package MIT notice pinned and included in candidate | Evidence recorded; legal scope assessment pending |
| Human redistribution clearance | **Pending — not cleared** |
| Windows, macOS and Linux engine qualification | Incomplete |
| Production signing and official customer delivery | Not approved |
| Ten-product integration | Not started for this candidate |
| Pack index | `not-built` — must remain unchanged |

**Release decision: BLOCKED.** Do not distribute this candidate or describe en-AU as an available Brightdesk dictionary until every applicable gate has been satisfied and recorded.
