"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {
  createTranslationResolver,
  validateTranslationCatalogue,
} = require("../src/translation-catalogue");

const root = path.join(__dirname, "..", "catalogue");
const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const load = (locale) =>
  readJson(path.join(root, "translations", locale, "common.json"));
const english = load("en");
const locales = fs
  .readdirSync(path.join(root, "translations"))
  .filter((locale) => locale !== "en")
  .sort();
const translations = locales.map(load);

test("the shared messages exist in every language the apps offer", () => {
  const offered = readJson(path.join(root, "interface", "index.json"))
    .languages.map((language) => language.code)
    .filter((code) => code !== "en-AU")
    .sort();
  assert.deepEqual(locales, offered);
  for (const catalogue of translations) {
    validateTranslationCatalogue(catalogue);
    assert.deepEqual(
      Object.keys(catalogue.messages),
      Object.keys(english.messages),
      catalogue.locale,
    );
    for (const [id, entry] of Object.entries(catalogue.messages)) {
      assert.ok(entry.translation, `${catalogue.locale} ${id}`);
      assert.deepEqual(
        entry.context,
        english.messages[id].context,
        `${catalogue.locale} ${id}`,
      );
    }
  }
});

test("counted messages have exactly the plural forms each language uses", () => {
  for (const { locale, messages } of translations) {
    const needed = new Intl.PluralRules(locale).resolvedOptions()
      .pluralCategories;
    for (const [id, { translation }] of Object.entries(messages)) {
      if (translation.kind === "plural") {
        assert.deepEqual(
          Object.keys(translation.options).sort(),
          [...needed].sort(),
          `${locale} ${id}`,
        );
      }
    }
  }
});

test("a plural form without the number is only used where it means one exact number", () => {
  for (const { locale, messages } of translations) {
    const rules = new Intl.PluralRules(locale);
    for (const [form, text] of Object.entries(
      messages["items.selected"].translation.options,
    )) {
      if (text.includes("{count}")) continue;
      const numbers = Array.from(
        { length: 1001 },
        (_, number) => number,
      ).filter((number) => rules.select(number) === form);
      assert.equal(numbers.length, 1, `${locale} ${form}`);
    }
  }
});

test("an unreviewed translation shows English, and a reviewed one is shown", () => {
  const ask = (catalogues) =>
    createTranslationResolver({
      commonCatalogues: [english, ...catalogues],
    }).resolveMessage({
      product: "pages",
      locale: "ru-RU",
      messageId: "items.selected",
      values: { count: 3 },
    });
  const unreviewed = structuredClone(load("ru-RU"));
  unreviewed.messages["items.selected"].status = "needs-review";
  assert.equal(ask([unreviewed]).text, "3 items selected");

  const reviewed = structuredClone(unreviewed);
  reviewed.messages["items.selected"].status = "reviewed";
  assert.equal(ask([reviewed]).text, "Выбрано 3 элемента");
});
