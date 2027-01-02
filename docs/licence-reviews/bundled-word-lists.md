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

## Added from the packages of Ubuntu 24.04

The notes of these nine in the record leave something open, such as a version or a name. The packages of Debian and Ubuntu
have a copyright file that people there have reviewed. It names the makers and the licence of each list, and it is what the
products rely on. No lawyer has checked it.

| Language | File | Licence in the copyright file | Package |
| --- | --- | --- | --- |
| Czech (`cs`) | `cs-CZ-3-0.bdic` | GPL-2.0 | hunspell-cs 1:24.2.1-1 |
| Indonesian (`id`) | `id-ID-3-0.bdic` | LGPL-3.0 | hunspell-id 1:24.2.1-1 |
| Korean (`ko`) | `ko-3-0.bdic` | GPL-3.0-or-later | hunspell-ko 0.7.94-2 |
| Norwegian (`nb`) | `nb-NO-3-0.bdic` | GPL-2.0 | hunspell-no 1:24.2.1-1 |
| Polish (`pl`) | `pl-PL-3-0.bdic` | GPL OR LGPL OR MPL OR Apache-2.0 OR CC-SA-1.0 | hunspell-pl 1:24.2.1-1 |
| Brazilian Portuguese (`pt-BR`) | `pt-BR-3-0.bdic` | LGPL-3.0 OR MPL | hunspell-pt-br 1:24.2.1-1 |
| Slovak (`sk`) | `sk-SK-3-0.bdic` | GPL-2.0 OR LGPL-2.1 OR MPL-1.1 | hunspell-sk 1:24.2.1-1 |
| Ukrainian (`uk`) | `uk-UA-5-0.bdic` | GPL-2.0-or-later OR LGPL-2.1-or-later OR MPL-1.1 | hunspell-uk 1:24.2.1-1 |
| Vietnamese (`vi`) | `vi-VN-3-0.bdic` | GPL-2.0 | hunspell-vi 1:24.2.1-1 |

Measured on Brightdesk's own wording, which is right, 1% to 4% of the words were marked in Czech, Polish, Brazilian
Portuguese, Slovak and Ukrainian, and 7% to 11% in Indonesian, Korean, Norwegian and Vietnamese. Most are product names,
English terms and joined words.

Left out of the converted lists: Hungarian, because the converter loses many of its word forms.

## Checked with Hunspell itself

The products also carry Hunspell 1.7.3 (MPL-1.1, GPL-2.0 or LGPL-2.1; built by `@farscrl/hunspell-wasm` 1.0.1, MIT) for
languages the built-in checker has no good list for. It reads the makers' own files, so the products carry the source
itself, in `src/own-spelling/`. No lawyer has checked these licences.

| Language | Licence in the copyright file | Package | Right words marked |
| --- | --- | --- | --- |
| Arabic (`ar`) | GPL-2.0-or-later OR LGPL-2.1-or-later OR MPL-1.1 | hunspell-ar 3.2-1.2 | 0.4% |
| Hungarian (`hu`) | GPL-3.0-or-later OR LGPL-3.0-or-later OR MPL-2.0 | hunspell-hu 1:24.2.1-1 | 0.4% |
| Filipino (`fil`) | GPL-2.0-or-later | myspell-tl 0.4-0-22 | 4.4% |
| Finnish (`fi`) | GPL-2.0-only | @cspell/dict-fi-fi 1.1.6 | 2.3% |
| Malay (`ms`) | GFDL-1.1-or-later AND GPL-1.0-or-later | MyEja, 30 October 2012 | 2.0% |
| Urdu (`ur`) | LGPL-2.0-or-later | hunspell-ur 0.64 | 1.5% |

## Made by Brightdesk

On 1 January 2027 the lists that exist for these twenty languages were measured and were not good enough: they marked up to
65% of right words, or there was no list. So on 3 January 2027 Brightdesk made its own, from free word lists, free texts and
the translations of free programs. They are in `src/own-spelling/` of every product, and its `README.txt` names every source.

Each list as a whole is GPL-3.0-only, because some sources ask for it. The other licences of the sources can be used under it:
Apache-2.0, BSD-3-Clause, MIT, MPL-2.0, Unicode-3.0, CC0-1.0, CC BY 4.0, CC BY-SA 4.0 (one way, to GPL version 3),
LGPL-2.1 or later and GPL-2.0-or-later. Left out for their licence: JW300, the Book of Mormon, texts for non-commercial use
only (Masakhane, NaijaSenti, UD_Tamil-TTB), the ODbL dictionaries Alar and Olam, texts without a licence, and the older
Bengali list, which is GPL-2.0-only. No lawyer has checked this, and speakers of these languages have not read the lists yet.

The table gives the share of right words marked as wrong, in text that was not used to make the list, and how many words
with one mistake were noticed.

| Language | Program wording | Everyday text | Mistakes noticed |
| --- | --- | --- | --- |
| Amharic (`am`) | 5.3% | 13.2% | 92% |
| Bengali (`bn`) | 1.4% | 4.2% | 97% |
| Burmese (`my`) | 0.3% | 3.6% | 56% |
| Gujarati (`gu`) | 2.6% | not measured | 93% |
| Hausa (`ha`) | 1.9% | 4.0% | 96% |
| Hindi (`hi`) | 0.6% | 2.8% | 94% |
| Igbo (`ig`) | 1.9% | 9.1% | 97% |
| Kannada (`kn`) | about 2.5% | about 16% | 80% |
| Khmer (`km`) | 0.1% | 1.1% | 55% |
| Malayalam (`ml`) | about 2.5% | about 12.5% | 77% |
| Marathi (`mr`) | 3.1% | 9.4% | 93% |
| Nepali (`ne`) | 3.5% | 13.7% | 96% |
| Punjabi (`pa`) | 0.6% | 4.6% | 89% |
| Sinhala (`si`) | 1.6% | 8.6% | 95% |
| Swahili (`sw`) | 2.3% | 3.9% | 94% |
| Tamil (`ta`) | about 2.7% | about 12.6% | 76% |
| Telugu (`te`) | about 3.2% | about 22% | 77% |
| Thai (`th`) | 0.1% | 1.0% | 66% |
| Yoruba (`yo`) | 1.2% | 4.0% | 99% |
| Zulu (`zu`) | 9.4% | 12.4% | 83% |

Khmer, Burmese and Thai have no spaces between words, so a mistake often leaves parts that are words themselves.

## Chinese and Japanese

They have no words a list can check. In such a text the products check only the English words.
