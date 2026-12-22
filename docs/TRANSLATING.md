# Translating Brightdesk

This guide is for anyone correcting or reviewing Brightdesk's wording. You do not need to be a programmer.

## Where the words are

Each language has one file in [`catalogue/interface/words`](../catalogue/interface/words), such as `fr-FR.json` for French. It has two parts:

- `windowWords`: the English is on the left and the translation is on the right.
- `keys`: a name is on the left, such as `ribbon.home`, and the translation is on the right. Look up the same name in `en-AU.json` to see the English.

Some entries have two or more translations because apps use the word differently:

```json
"Record": { "shared": "Datensatz", "products": { "decks": "Aufnehmen" } }
```

Here Decks says "Aufnehmen" (record sound) and every other app says "Datensatz" (a row of data).

[Interface language status](INTERFACE_LANGUAGE_STATUS.md) lists every language and the wording most worth checking.

## Rules

1. Change only the translation, never the English or the name on the left.
2. Keep anything in curly brackets exactly as it is, such as `{count}`. You may move it within the sentence.
3. Do not translate product names, such as Brightdesk.
4. Translate from Brightdesk's own English. Do not copy another company's translated software.
5. Translate what the word does in the app, not only its dictionary meaning.

## Recording a review

Mark a language as reviewed only when someone who speaks it well has read the whole file. Near the top of the file, change the status and add who reviewed it:

```json
"reviewStatus": "reviewed",
"review": { "reviewer": "Name or GitHub username", "date": "2026-12-22" }
```

Machine checking does not count as a review. If the wording or its English later changes through an import, the language returns to `needs-review`.

## Shared messages

[`catalogue/translations`](../catalogue/translations) holds 22 messages meant for every app, such as "Saving…". Each entry shows its English, its translation and where it appears. When a speaker has checked an entry, change its `status` from `needs-review` to `reviewed`.

Counted messages have one form for each plural the language uses, such as `one` and `few` in Russian. Keep every form.

## Checking a change

```bash
npm run words:report
npm test
```

The first command updates the status page. The second refuses empty, missing or damaged wording.

## Sending words to an app

```bash
node scripts/interface-words.js apply --product pages --app /path/to/brightdesk-pages
```

This writes the corrections made here into that app's `window-words` folder and leaves the app's newer wording alone. Run the app's own tests afterwards, then open a pull request in the app. In Brightdesk Pages, `npm run words:update` does this step.

`export --product pages --output <folder>` writes a full copy of an app's wording to another folder, for checking.

**Take care with `src/languages`.** Pages refuses an installed language file that differs from its own copy, so changing those files can affect people who already installed that language. `apply` never changes them; it names them instead. Files in `window-words` do not have this problem.

## Bringing in changes made in the apps

The apps still hold their own copies. Each day the [Refresh interface wording](../.github/workflows/refresh-interface-words.yml) workflow brings their changes in, runs every test and saves the result only if all of them pass. It can also be started by hand from the Actions tab.

To do the same on a computer, put up-to-date checkouts of the Suite and all ten apps in one folder, then run:

```bash
node scripts/interface-words.js check --apps /path/to/folder
node scripts/interface-words.js import --apps /path/to/folder
```

`check` names every file that differs. `import` brings in new and changed wording and keeps corrections made here. If the same wording was changed both here and in an app, it stops and names the wording, so a person can choose.
