# Brightdesk translation catalogue contract — version 1

**Status:** The schema and shared offline resolver were merged to `main` in PR #8 on 14 November 2026. This is an engineering contract, not evidence of completed translations or product integration.

## Separation of resource types

Translation catalogues are separate from spelling dictionaries, hyphenation resources, document proofing language and regional-format preferences. The translation runtime must not load the dictionary pack index or treat a dictionary locale as a completed interface translation.

## Catalogue identity and ownership

Every catalogue declares:

- `schemaVersion: 1`.
- A canonical BCP 47 `locale` and a `sourceLocale`.
- `product: "common"` for messages shared by products, or one of the ten approved product identifiers.
- Stable language-neutral message IDs. IDs identify meaning and ownership; English wording belongs in the `source` field.
- Context for the intended meaning, the UI location and the tone.
- Named placeholder definitions, including the value type and translator explanation.

The JSON Schema is `schemas/translation-catalogue.schema.json`. The runtime also checks canonical locale casing, exact placeholder parity, source/translation pattern compatibility and catalogue-set ownership; JSON Schema alone cannot express all of those cross-field rules.

## Message patterns

Version 1 defines three structured pattern kinds:

- `text`: a string with named placeholders such as `{fileName}`.
- `plural`: a named numeric argument and CLDR plural-category forms. The `other` form is mandatory.
- `select`: a named string or boolean argument and explicit value forms. The `other` form is mandatory.

Plural selection uses the Node.js runtime's `Intl.PluralRules`; Brightdesk does not embed hand-written language-specific plural rules. Numeric placeholders are formatted with `Intl.NumberFormat` for the resolved locale. Placeholders must be declared, supplied with the correct type and preserved between the English source and the translation. Missing or extra values are errors rather than empty substitutions.

The V1 pattern model is intentionally structured and limited. It is not a full ICU MessageFormat parser: nested patterns, ordinal plurals, offsets and ICU apostrophe escaping are not supported. Those require a separately reviewed, versioned compatibility decision before adoption; do not implement ad-hoc message parsing in product repositories.

## Message entry and review status

Each entry includes an English `source` pattern, `context`, `placeholders` and `status`. A `translation` pattern is included only where a translated value exists.

| Status | Translation value | Runtime behavior |
| --- | --- | --- |
| `source` | Absent | Use the English source in the source locale |
| `missing` | Absent | Fall back to English |
| `draft` | Required | Retain for review; do not activate |
| `needs-review` | Required | Retain for review; do not activate |
| `reviewed` | Required | Eligible for runtime lookup |

A structurally valid catalogue is not proof of linguistic quality. The runtime uses only `reviewed` translations. The release process must separately record translator attribution, provenance, review and completion evidence.

## Common messages and product ownership

- `common` catalogues own messages whose meaning and wording are genuinely shared.
- A product catalogue's `messages` map owns messages specific to that product.
- A product catalogue's `overrides` map may replace a common translation when product context genuinely requires different wording.
- Each override must retain exactly the common message's English source pattern. An override cannot silently redefine the shared message's meaning.
- A product-specific message ID cannot duplicate a common message ID. Use an explicit override instead.

## Deterministic lookup and offline fallback

The shared resolver searches the requested locale and then progressively less-specific BCP 47 parents. For each locale candidate, precedence is:

1. A reviewed product override.
2. A reviewed product-specific message.
3. A reviewed common message.

If no reviewed value is available, the resolver uses the English source pattern from the source-locale catalogue. It never returns a message ID, blank placeholder or unreviewed translation as if it were complete. The same lookup works without an internet connection.

Changing an interface locale does not change the document's proofing language, regional formatting preference or time zone. Those remain separate, locally stored settings.

## Privacy and integration boundary

The resolver operates only on catalogue objects supplied by the caller. It has no network client, telemetry, cloud translation or remote AI behavior. It does not receive documents or user selections except for named placeholder values needed to render a message.

Product repositories must consume one shared contract and must not create separate interpolation or plural-rule engines. Before any product is described as integrated, it requires a pinned local copy or approved library reference, product UI tests, RTL/Unicode checks and Windows, macOS and Linux verification.

## Initial shared English source catalogue

PR #8 added `catalogue/translations/en/common.json`, a source-only `common` catalogue with 22 shared command, label and status messages. The entries carry context and review status `source`; they have no translated values. A count message uses the structured plural pattern and an integer placeholder. The test suite loads this real file, validates it with the runtime and resolves it offline for a product request. These are initial shared source messages, not a complete product vocabulary or evidence that a translated locale is ready.

## Current evidence boundary

PR #8 added the schema, shared runtime and an initial source-only English common catalogue. It did not add a translated locale, approve any translated value, complete a translator workflow, or integrate any of the ten products. Those remain separate release gates.

The 22 messages were translated into 15 languages on 22 December 2026, reusing the products' own wording where it exists. The translations were machine-written and every entry is `needs-review`, so the resolver keeps showing English until a speaker of the language marks an entry `reviewed`.

The wording the products already use is held separately in `catalogue/interface`. See [Translating Brightdesk](TRANSLATING.md).
