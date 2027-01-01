# Word lists that come with the ten products

On 1 January 2027 the project owner approved adding spelling languages on the strength of the open-source licences their
makers state, without a lawyer's review. This page records what was checked. It is not legal advice.

Seven lists are the files Electron 45.8.2 publishes, like the English ones already in the products, and six are converted.
The downloadable packs of the 92-entry catalogue are something else and all stay `not-built`.

## Added from Electron's lists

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

## Added from the files of the 92-entry catalogue

Electron's own lists for these six had licence notes that did not clearly agree with the record. The lists of the catalogue
are other editions, whose licence files state their terms. Their licence and rules files are byte for byte the ones recorded
in `catalogue/dictionary-licence-evidence.json`.

| Language | File | Licence stated by the makers |
| --- | --- | --- |
| German (`de`) | `de-DE-3-0.bdic` | GPL-2.0-only OR GPL-3.0-only |
| Spanish (`es`) | `es-ES-3-0.bdic` | GPL-3.0-or-later OR LGPL-3.0-or-later OR MPL-1.1-or-later |
| Turkish (`tr`) | `tr-TR-4-0.bdic` | MIT |
| Greek (`el`) | `el-GR-3-0.bdic` | MPL-1.1 OR GPL-2.0 OR LGPL-2.1 |
| Hebrew (`he`) | `he-IL-3-0.bdic` | AGPL-3.0-only |
| Danish (`da`) | `da-DK-3-0.bdic` | GPL-2.0 OR LGPL-2.1 OR MPL-1.1 |

They are converted with Chromium's own tool, and [how they are made](../../resources/spelling-sources/HOW-THEY-ARE-MADE.md)
says how. The Danish list loses its grammar notes, and no words. Hebrew is under the AGPL and German under the GPL only, so
these lists must stay separate files with their source available.

## Not good enough yet

Vietnamese, Hindi and Tamil. On 1 January 2027 their lists marked many right words as wrong, such as "là" and "và" in
Vietnamese.
