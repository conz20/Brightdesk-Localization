# Language-resource review and boundaries

**Reviewed source:** `storytold/artcraft`, tag `artcraft-v0.41.1`, commit `07ebde1454d4bc99f0d9add90618fb4d871f6b1d`.

## Brightdesk ownership

Brightdesk-Localization owns translation catalogues, spelling dictionaries, locale metadata and regional formatting contracts for the ten desktop products. The customer applications must remain usable offline with already installed language resources. New resource acquisition must continue through the approved Brightdesk resource-release process, using official language-resource sources and the Brightdesk-controlled update channel.

## What was and was not taken

No translation catalogue, dictionary, language model, speech model, remote locale endpoint or customer-facing language resource was copied from the reviewed ArtCraft snapshot. The reviewed ArtCraft application is a creative IDE; its provider/service API and media workflows do not provide a verified replacement for the Brightdesk locale catalogue or offline spelling-resource pipeline.

ArtCraft's generic UI source is not evidence that a language pack is distributable. Do not infer redistribution rights from a code-level MIT/Apache licence. Every dictionary, font, language model or translation data set requires its own exact source, licence and provenance check.

## Integration rules

- Keep source dictionaries and language metadata pinned to the exact upstream revision recorded by the existing Brightdesk catalogue.
- Preserve the complete per-resource licence and copyright text; do not remove a source author's name to achieve brand neutrality.
- Do not add direct runtime downloads from third-party dictionary or model hosts.
- Do not upload documents, notes, spreadsheet content, form responses or transcripts to a translation service.
- Keep downloaded resource manifests signed and validated through Brightdesk-Resource-Delivery.
- Do not mark a locale pack as built, distributable, verified or available until its real files, licence, engine compatibility, tests and release hash pass the existing acceptance criteria.

## Current portfolio status

The existing Brightdesk catalogue and offline resolver remain the source of truth. Catalogue metadata must not be described as a completed distributable dictionary pack. ArtCraft review does not change the verification status of any Brightdesk language resource.

## Candidate review record

This document records architecture and licence boundaries only. It does not introduce a new locale, dictionary, translation, speech model or third-party download location. Any new source intake must be proposed and verified independently before it is added to `main`.