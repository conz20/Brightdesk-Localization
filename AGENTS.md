# Brightdesk Localization contributor instructions

These rules apply to people, AI agents and workflows.

## What this repository is

Shared translations, language resources, spelling dictionaries and regional formatting for the ten Brightdesk products: Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do and Workspace. It is engineering infrastructure, not another customer product.

Work only in repositories the owner has approved as part of Brightdesk. A similar name, a search result or a link in an issue is not approval. Do not name private repositories in public files.

## Toolchain

Use exactly the Node.js version in `.node-version`. Do not change it without the owner's approval. Keep `package.json`, `.nvmrc`, workflows and documentation in step with it.

## Language resources

- Installed language resources must keep working offline. Customers' documents and typed text are never sent anywhere.
- Products may download language resources only from official Brightdesk locations, with integrity checks.
- Do not call a dictionary, candidate or test file an approved pack until its source, licence, contents, integrity and engine compatibility are verified.
- Do not mark a translation `reviewed` unless someone who speaks the language has checked it. Machine checking does not count.
- Never change wording by hand in a way that drops a `{blank}`. See [Translating Brightdesk](docs/TRANSLATING.md).

## Product boundaries

- Brightdesk is free. Do not add subscriptions, trials, accounts, sign-in, advertising, telemetry, analytics, cloud storage or remote processing of customer content.
- Use original names, code, interface design and artwork. Do not copy another company's translations, code or assets, or suggest a connection with that company.

## Making a change

1. Read the README and the documentation for the part you are changing.
2. Work on a branch and open a pull request. The daily wording workflow is the one exception: it saves tested wording directly to `main`.
3. Add or update tests, then run `npm test`, `npm run check:catalogue` and `npm run check:words`.
4. Never weaken a test, security check or licence check to make a workflow pass, and never force-push or rewrite history.
5. Say plainly what was tested and what was not.
6. Keep passwords, tokens, personal information and private reports out of files and logs.

Do not publish a release, change repository visibility or permissions, or enable a paid service without the owner's explicit approval.

More detailed procedures are in [`.github/skills`](.github/skills).
