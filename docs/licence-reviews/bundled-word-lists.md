# Word lists that come with the ten products

On 1 January 2027 the project owner approved adding spelling languages on the strength of the open-source licences their
makers state, without a lawyer's review. This page records what was checked. It is not legal advice.

The lists are the files Electron 45.8.2 publishes, like the English ones already in the products. They are separate from the
92-entry catalogue and its downloadable packs, which all stay `not-built`.

## Added

| Language | File | Licence stated by the makers |
| --- | --- | --- |
| French (`fr`) | `fr-FR-3-0.bdic` | MPL-2.0 |
| Italian (`it`) | `it-IT-3-0.bdic` | GPL-2.0-or-later |
| Russian (`ru`) | `ru-RU-3-0.bdic` | BSD-3-Clause |
| Dutch (`nl`) | `nl-NL-3-0.bdic` | BSD-3-Clause OR CC-BY-3.0 |
| Swedish (`sv`) | `sv-SE-3-0.bdic` | LGPL-3.0-only |
| Persian (`fa`) | `fa-IR-9-0.bdic` | Apache-2.0 |
| Romanian (`ro`) | `ro-RO-3-0.bdic` | GPL-2.0-or-later OR LGPL-2.1-or-later OR MPL-1.1 |

Each licence fits the one in `catalogue/dictionary-licence-evidence.json`. For Italian, "version 2 or later" includes the
version 3 recorded there. The makers' notes, licence texts and source files are in `resources/spelling-sources`, taken from
[Chromium's dictionary collection](https://chromium.googlesource.com/chromium/deps/hunspell_dictionaries/+/7829d0c2864eb4a17d3d28e09160621ed1f76728).

## Left out, because the note and the record do not agree clearly

| Language | What was found |
| --- | --- |
| German | The note says LGPL. The record says GPL-2.0 or GPL-3.0. |
| Hebrew | The note says GPL without a version. The record says AGPL-3.0. |
| Turkish | The note is about a newer list than the one Electron 45.8.2 uses. The record says MIT, and the note Apache-2.0. |
| Spanish, Greek | The note says GPL without a version. The record gives versions and other choices. |
| Danish | The note names no licence. |

## Not good enough yet

Vietnamese, Hindi and Tamil. On 1 January 2027 their lists marked many right words as wrong, such as "là" and "và" in
Vietnamese.
