# What the licence files of the 92 dictionaries say

The word lists that come with the products are recorded in [their own page](bundled-word-lists.md).

**No dictionary is cleared for distribution.** This page helps a reviewer decide where to start. It is not legal advice.

The licence files, and the opening comments of the rules files (`.aff`), were read on 23 December 2026 at the pinned commit `8cfea406b505e4d7df52d5a19bce525df98c54ab` of [wooorm/dictionaries](https://github.com/wooorm/dictionaries). The full record, with the exact file for each dictionary, is in `catalogue/dictionary-licence-evidence.json`.

| Finding | Dictionaries |
| --- | --- |
| The licence file disagrees with the catalogue or with itself | 5 |
| No licence statement in the dictionary's own files | 3 |
| Only a standard licence text | 5 |
| Version, holder or a file is missing | 12 |
| Words from several sources | 10 |
| Terms and makers are stated | 57 |
| **Total** | **92** |

## The licence file disagrees with the catalogue or with itself

| Dictionary | What was found |
| --- | --- |
| Breton (`br`) | The licence file says LGPL, MPL and GPL without versions, but the rules file says in Breton that all rights are strictly reserved. Ask the makers. |
| Korean (`ko`) | The licence file says the built files ko.aff and ko.dic are under GPL version 3, because most of the word data is CC BY-SA. The catalogue gives a choice of GPL-2.0, LGPL-2.1 or MPL-1.1, which the file gives only for part of the source. |
| Mongolian (`mn`) | The licence file contradicts itself: its Mongolian introduction says that distributing a changed version is forbidden, and its English part allows it under LPPL 1.3 or later. Ask the author. |
| Low German (`nds`) | The licence file says GPL version 2 or later. The catalogue says GPL-3.0 only. |
| Vietnamese (`vi`) | The licence file says GPL version 3. The catalogue says GPL-2.0. |

## No licence statement in the dictionary's own files

| Dictionary | What was found |
| --- | --- |
| Bulgarian (`bg`) | The licence file holds installation instructions and names no licence. It points to a file README.bgOffice that is not in the pinned folder. |
| Estonian (`et`), Basque (`eu`) | The pinned folder has no licence file. The licence is stated only in the readme and package file of the collection. |

## Only a standard licence text

| Dictionary | What was found |
| --- | --- |
| Friulian (`fur`) | The file holds the standard GPL-2.0 text with a separate 2004 notice for a word database (GDB TF) at the end. How that notice relates to the dictionary needs review. |
| Western Frisian (`fy`) | The licence file holds only the standard GPL text. The rules file names the Fryske Akademy as copyright holder but no licence. |
| Galician (`gl`), Turkmen (`tk`), Ukrainian (`uk`) | The file holds only the standard text of the licence. Neither it nor the opening comments of the rules file say who owns the dictionary or that the licence applies to it. |

## Version, holder or a file is missing

| Dictionary | What was found |
| --- | --- |
| Greek (Polyton) (`el-polyton`) | The file says GPL, latest version, without a number. It also credits hyphenation work under LPPL. |
| Croatian (`hr`) | The file says LGPL and SISSL without a version for either. |
| Hungarian (`hu`) | The file says GPL, LGPL and MPL and refers to a file COPYING that is not in the pinned folder. |
| Armenian (`hy`), Western Armenian (`hyw`), Slovak (`sk`) | The file names the licences but no copyright holder. |
| Georgian (`ka`) | The file holds the MIT text without a copyright line, although the MIT text itself requires that line to be kept. |
| Norwegian Bokmål (`nb`), Norwegian Nynorsk (`nn`) | The file says GNU General Public License without a version. The catalogue says GPL-2.0. |
| Polish (`pl`) | The file says GPL, LGPL, MPL and Creative Commons ShareAlike 1.0, without versions for the first three. The catalogue gives versions and leaves out Creative Commons. |
| Portuguese (`pt`) | The file says LGPL version 3 and Mozilla Public License without a version for the second. |
| Slovenian (`sl`) | The file says GPL and LGPL. Their versions, and how the four named creators share the rights, need review. |

## Words from several sources

| Dictionary | What was found |
| --- | --- |
| Catalan (`ca`), Catalan (Valencia) (`ca-valencia`) | The rules file names the makers and GPL-2.0-or-later or LGPL-2.1-or-later. It also lists published dictionaries as sources, and how they were used needs review. |
| Czech (`cs`) | The current editor writes that he does not know who added to and changed the files in the past. |
| English (`en`), English (Australia) (`en-au`), English (Canada) (`en-ca`), English (United Kingdom) (`en-gb`) | The words come from SCOWL and several other lists, each with its own notice. See docs/licence-reviews/en-au.md for the questions this raises. |
| English (South Africa) (`en-za`) | The words come from the British English list and, before that, from Aspell lists. Each step needs to be traced. |
| Interlingua (`ia`) | The words were extracted from several published dictionaries. Whether that was permitted is not stated. |
| Icelandic (`is`) | The original word list is public domain. Words with extra information come from the Icelandic Wiktionary under CC BY-SA 3.0, which requires credit and the same licence for changed versions. |

## Questions that apply to many dictionaries

- According to the catalogue, 24 dictionaries are offered only under GPL or AGPL. A reviewer must decide whether Brightdesk may offer them as separate downloads and what has to come with them.
- The catalogue copies the licence label from the collection's package files. For all 92 the two are the same, so the label adds no evidence of its own.
- A newer version of a dictionary, or the original project's own site, may answer some of these points. That was not checked here.
