# Brightdesk Localization

Shared language resources and regional formatting for Brightdesk.

<badge>Bootstrap repository — implementation not yet present</badge>

## Purpose

Keep translations and locale-sensitive behaviour consistent across the ten Brightdesk products without forcing product-specific content into one monolithic catalogue.

## Current status

The verified repository currently contains only this README. No translation catalogues, locale schemas, runtime package, language data or validation tests have been confirmed.

## Planned foundations

- Translation catalogues with stable message identifiers.
- Locale selection, system-language fallback and English fallback.
- Date, time, number, currency and measurement formatting.
- Locale-aware parsing where product data requires it.
- Plural rules, right-to-left direction and bidirectional text support.
- Translator context, missing-string reports and catalogue validation.
- Versioned resource bundles consumed by product repositories.

## Boundaries

Product-specific terminology and domain messages remain owned by the relevant product team. Shared resources should define common labels and formatting rules only. Do not translate file-format syntax or persisted canonical data in a way that breaks interoperability.

## Initial acceptance gate

Define the catalogue format, locale identifiers and fallback rules. Add tests for missing keys, plural forms, date/number edge cases and right-to-left layout. Connect one product through a versioned interface before claiming ecosystem-wide localisation.

No language coverage should be claimed until the actual catalogue and rendered UI are verified.