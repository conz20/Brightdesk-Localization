"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const {
  INTERFACE_PRODUCTS,
  combineProducts,
  keepCorrections,
  findCorrections,
  exportProduct,
  validateInterfaceWords,
  summarizeInterfaceWords,
  renderStatusPage,
  readCatalogue,
  writeCatalogue,
  readProductFiles,
  compareProduct,
} = require("../src/interface-words");

const root = path.join(__dirname, "..");
const catalogueDir = path.join(root, "catalogue", "interface");

function languageFile(code, name, translations) {
  return {
    code,
    name,
    nativeName: name,
    direction: "ltr",
    proofingCode: code,
    translations,
  };
}

function fixture() {
  return {
    pages: {
      revision: "a".repeat(40),
      languages: {
        "de-DE": languageFile("de-DE", "German", {
          "card.more": "Mehr zu {name}",
          "top.open": "Öffnen",
        }),
        "en-AU": languageFile("en-AU", "English (Australia)", {
          "top.open": "Open",
          "card.more": "More for {name}",
        }),
      },
      windowWords: {
        "de-DE": { Record: "Datensatz", "Page {page}": "Seite {page}" },
      },
    },
    decks: {
      revision: "b".repeat(40),
      languages: {
        "de-DE": languageFile("de-DE", "German", { "top.open": "Öffnen" }),
        "en-AU": languageFile("en-AU", "English (Australia)", {
          "top.open": "Open",
        }),
      },
      windowWords: { "de-DE": { Record: "Aufnehmen" } },
    },
  };
}

test("combining and exporting returns every app file exactly, including order", () => {
  const products = fixture();
  const catalogue = combineProducts(products);
  validateInterfaceWords(catalogue);
  for (const [product, files] of Object.entries(products)) {
    const output = exportProduct(catalogue, product);
    assert.equal(
      JSON.stringify(output.languages),
      JSON.stringify(files.languages),
    );
    assert.equal(
      JSON.stringify(output.windowWords),
      JSON.stringify(files.windowWords),
    );
  }
});

test("one wording is shared and only a genuinely different wording is kept per product", () => {
  const german = combineProducts(fixture()).locales["de-DE"];
  assert.equal(german.keys["top.open"], "Öffnen");
  assert.deepEqual(german.windowWords.Record, {
    shared: "Datensatz",
    products: { decks: "Aufnehmen" },
  });
});

test("imported wording always starts as needing review", () => {
  const catalogue = combineProducts(fixture());
  assert.equal(catalogue.locales["de-DE"].reviewStatus, "needs-review");
  assert.equal(catalogue.locales["en-AU"].reviewStatus, "source");
});

test("a review is kept while the wording is unchanged and dropped when it changes", () => {
  const previous = combineProducts(fixture());
  previous.locales["de-DE"].reviewStatus = "reviewed";
  previous.locales["de-DE"].review = {
    reviewer: "A. Speaker",
    date: "2026-12-22",
  };
  assert.equal(
    combineProducts(fixture(), previous).locales["de-DE"].reviewStatus,
    "reviewed",
  );

  const changed = fixture();
  changed.pages.windowWords["de-DE"].Record = "Eintrag";
  const result = combineProducts(changed, previous).locales["de-DE"];
  assert.equal(result.reviewStatus, "needs-review");
  assert.equal("review" in result, false);
});

test("a review is dropped when the English behind it changes", () => {
  const previous = combineProducts(fixture());
  previous.locales["de-DE"].reviewStatus = "reviewed";
  previous.locales["de-DE"].review = {
    reviewer: "A. Speaker",
    date: "2026-12-22",
  };
  const changed = fixture();
  changed.pages.languages["en-AU"].translations["top.open"] = "Open a file";
  assert.equal(
    combineProducts(changed, previous).locales["de-DE"].reviewStatus,
    "needs-review",
  );
});

test("a language cannot be called reviewed without saying who reviewed it and when", () => {
  const catalogue = combineProducts(fixture());
  catalogue.locales["de-DE"].reviewStatus = "reviewed";
  assert.throws(() => validateInterfaceWords(catalogue), /reviewer and date/);
});

test("lost, renamed or added blanks are refused", () => {
  const words = combineProducts(fixture());
  words.locales["de-DE"].windowWords["Page {page}"] = "Seite {seite}";
  assert.throws(
    () => validateInterfaceWords(words),
    /de-DE.*Page \{page\}.*blanks/,
  );

  const keys = combineProducts(fixture());
  keys.locales["de-DE"].keys["card.more"] = "Mehr";
  assert.throws(
    () => validateInterfaceWords(keys),
    /de-DE.*card\.more.*blanks/,
  );
});

test("empty, missing and unused wording is refused", () => {
  const empty = combineProducts(fixture());
  empty.locales["de-DE"].keys["top.open"] = " ";
  assert.throws(() => validateInterfaceWords(empty), /top\.open/);

  const missing = combineProducts(fixture());
  delete missing.locales["de-DE"].windowWords.Record;
  assert.throws(() => validateInterfaceWords(missing), /Record/);

  const unused = combineProducts(fixture());
  unused.locales["de-DE"].windowWords.Unused = "Unbenutzt";
  assert.throws(() => validateInterfaceWords(unused), /Unused.*not used/);
});

test("words that match built-in object names are ordinary words", () => {
  const products = fixture();
  products.pages.windowWords["de-DE"].constructor = "Erbauer";
  const catalogue = combineProducts(products);
  validateInterfaceWords(catalogue);
  assert.equal(
    exportProduct(catalogue, "pages").windowWords["de-DE"].constructor,
    "Erbauer",
  );
});

test("a correction made here survives an import, and new app wording still arrives", () => {
  const catalogue = combineProducts(fixture());
  catalogue.locales["de-DE"].windowWords["Page {page}"] = "Seite Nr. {page}";
  catalogue.locales["de-DE"].keys["top.open"] = "Aufmachen";
  const latest = fixture();
  latest.pages.windowWords["de-DE"].Record = "Eintrag";
  latest.pages.windowWords["de-DE"].Print = "Drucken";
  const merged = keepCorrections(catalogue, fixture(), latest);
  assert.deepEqual(merged.pages.windowWords["de-DE"], {
    Record: "Eintrag",
    "Page {page}": "Seite Nr. {page}",
    Print: "Drucken",
  });
  assert.equal(
    merged.pages.languages["de-DE"].translations["top.open"],
    "Aufmachen",
  );
  assert.equal(
    merged.decks.languages["de-DE"].translations["top.open"],
    "Aufmachen",
  );
  const again = combineProducts(merged, catalogue);
  assert.deepEqual(keepCorrections(again, latest, latest), merged);
});

test("corrections for one app name only the files they change", () => {
  const catalogue = combineProducts(fixture());
  const { pages } = fixture();
  assert.deepEqual(findCorrections(catalogue, "pages", pages, pages).files, []);

  catalogue.locales["de-DE"].windowWords["Page {page}"] = "Seite Nr. {page}";
  const current = structuredClone(pages);
  current.windowWords["de-DE"].Record = "Eintrag";
  const { corrected, files } = findCorrections(
    catalogue,
    "pages",
    pages,
    current,
  );
  assert.deepEqual(files, ["src/window-words/de-DE.json"]);
  assert.deepEqual(corrected.windowWords["de-DE"], {
    Record: "Eintrag",
    "Page {page}": "Seite Nr. {page}",
  });
  assert.deepEqual(
    findCorrections(catalogue, "pages", pages, corrected).files,
    [],
  );
});

test("an import stops when the same wording changed here and in an app", () => {
  const catalogue = combineProducts(fixture());
  catalogue.locales["de-DE"].windowWords["Page {page}"] = "Seite Nr. {page}";
  const latest = fixture();
  latest.pages.windowWords["de-DE"]["Page {page}"] = "Blatt {page}";
  assert.throws(
    () => keepCorrections(catalogue, fixture(), latest),
    /pages de-DE Page \{page\}/,
  );
  latest.pages.windowWords["de-DE"]["Page {page}"] = "Seite Nr. {page}";
  assert.doesNotThrow(() => keepCorrections(catalogue, fixture(), latest));
});

test("wording that an app removed does not come back", () => {
  const catalogue = combineProducts(fixture());
  catalogue.locales["de-DE"].windowWords["Page {page}"] = "Seite Nr. {page}";
  const latest = fixture();
  delete latest.pages.windowWords["de-DE"]["Page {page}"];
  assert.equal(
    "Page {page}" in
      keepCorrections(catalogue, fixture(), latest).pages.windowWords["de-DE"],
    false,
  );
});

test("unknown products and disagreeing language details are refused", () => {
  assert.throws(
    () => combineProducts({ loop: fixture().pages }),
    /unknown product/,
  );
  const products = fixture();
  products.decks.languages["de-DE"].direction = "rtl";
  assert.throws(() => combineProducts(products), /language details/);
});

test("files survive a round trip on disk and differences from an app are named", () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "brightdesk-words-"));
  try {
    const catalogue = combineProducts(fixture());
    writeCatalogue(directory, catalogue);
    assert.deepEqual(readCatalogue(directory), catalogue);

    const app = path.join(directory, "app");
    const files = fixture().pages;
    for (const [folder, group] of [
      ["languages", files.languages],
      ["window-words", files.windowWords],
    ]) {
      fs.mkdirSync(path.join(app, "src", folder), { recursive: true });
      for (const [code, value] of Object.entries(group)) {
        fs.writeFileSync(
          path.join(app, "src", folder, code + ".json"),
          JSON.stringify(value, null, 2) + "\n",
        );
      }
    }
    assert.deepEqual(
      compareProduct(catalogue, "pages", readProductFiles(app)),
      [],
    );
    files.windowWords["de-DE"].Record = "Eintrag";
    fs.writeFileSync(
      path.join(app, "src", "window-words", "de-DE.json"),
      JSON.stringify(files.windowWords["de-DE"], null, 2) + "\n",
    );
    assert.deepEqual(
      compareProduct(catalogue, "pages", readProductFiles(app)),
      ["src/window-words/de-DE.json"],
    );
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test("the checked-in catalogue is valid and covers the Suite and all ten products", () => {
  const catalogue = readCatalogue(catalogueDir);
  validateInterfaceWords(catalogue);
  assert.deepEqual(Object.keys(catalogue.index.products), INTERFACE_PRODUCTS);
  assert.equal(INTERFACE_PRODUCTS.length, 11);
  const summary = summarizeInterfaceWords(catalogue);
  assert.equal(summary.locales.length, 34);
  const rightToLeft = ["ar-SA", "fa-IR", "he-IL", "ur-PK"];
  for (const locale of summary.locales) {
    assert.equal(
      locale.direction,
      rightToLeft.includes(locale.code) ? "rtl" : "ltr",
      locale.code,
    );
  }
});

test("the status page matches the checked-in catalogue", () => {
  const page = fs.readFileSync(
    path.join(root, "docs", "INTERFACE_LANGUAGE_STATUS.md"),
    "utf8",
  );
  assert.equal(
    page,
    renderStatusPage(readCatalogue(catalogueDir)),
    "Run npm run words:report",
  );
});
