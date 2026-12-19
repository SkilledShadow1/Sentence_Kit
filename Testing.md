# Testing

This is a guide to the Sentence Kit test suite: what it covers, how to run it, and how to read the results.

## How to run the tests

Same commands as `Instructions.md`:

1. Install the browsers Playwright needs (one time only):

```bash
npx playwright install
```

2. Run the test suite:

```bash
npm test
```

The tests do not need the data server (`npm run server`) running. Playwright starts the app itself (`npm run dev`, see `playwright.config.ts`). UI tests answer `/api/cards` and `/api/components` with in-memory mock repositories (see `tests/helpers.ts`), and the server's own storage tests write to temporary files, so the suite never reads or writes `server/repository/*.json`.

### Reading the results

Playwright prints one line per test, then a summary such as `106 passed (10s)`. A failing test prints its file, line, the step that failed, and the expected vs. received values. Run `npx playwright show-report` afterwards to browse the results in a browser. Test names start with the requirement ID they check (for example `F24: Generate can't be clicked when there are no components`), so a failure points straight to the requirement at risk.

Some `[WebServer] ... console.error` lines such as `Repository API error 500: server down` are printed during a passing run. They come from the test that deliberately makes the data server fail, and are expected.

## What is tested

Test names reference requirement IDs from our Requirements Specification (Part 4). Tests for behavior that has no requirement ID of its own (model internals, the server, and requirements added during implementation, see `Changelog.md`) are described by what they check.

### Functional

- **Components screen** (`componentsScreen.spec.ts`): F22 (Logout is shown but disabled), F23 (Generate opens Practice), F24 (Generate is disabled with no components, including after deleting the last one), F25 (Create Component opens the popup), F26 (clicking a component opens it for editing), F29 (importing an `.apkg` file, re-importing to replace earlier imported cards, and rejecting an invalid file). Added requirement: components get distinct automatic colors, and a picked preset color is used, saved, and can be cleared.
- **Edit Component popup** (`editComponent.spec.ts`): F17 (adding and removing tags, sharing tags across components, tags deciding which cards are drawn), F18 (renaming), F19 (Word/Grammar switch), F20 (the X button). Added requirements: delete asks for confirmation and cancelling keeps the component; the popup suggests the five most-used tags. Typing a known tag in different capitals reuses the existing spelling.
- **Custom Cards screen** (`customCards.spec.ts`): F10 (adding a card), F11 (editing a card), F12 (deleting a card), F13 (the back button), F28 (the Cards button opens the Cards screen, which lists custom and imported cards, and + Add Card opens the popup), F16 (the tutorial, including its Back button), F27 (the tutorial stays open until its close button is pressed). The Add Card popup can be closed without saving. Added requirement: the search box (matches term or definition, ignoring case) and the "Filter by tag" dropdown, alone and combined.
- **Practice screen** (`practiceScreen.spec.ts`): F30 (tutorial on this screen), F31 (Reroll), F32 (Translate All), F33 (translating one term), F34 (the back arrow).

### Data

- F15: custom cards, imported Anki cards and components all repopulate after a reload (`customCards.spec.ts`).
- F29: an import stores every distinct flashcard and tag from the deck, and a second import replaces the earlier Anki cards without touching custom cards (`componentsScreen.spec.ts`).
- **Card model** (`card.spec.ts`): terms and definitions are trimmed and blank ones rejected; tags are trimmed with empty and duplicate tags dropped; Anki HTML leftovers (`<br>`, `<div>`, `&nbsp;`) are stripped; cards keep their ID through a save-and-restore round trip; records without an ID are rejected; `Equals` compares content, not ID.
- **Card collection** (`SKCollection.spec.ts`): duplicate detection; removing by ID; finding cards by tag (`deckSearch`); tag lists and counts; separating custom cards from Anki cards; replacing all Anki cards at once.
- **Data server storage** (`serverRepository.spec.ts`): the real `FileRepository` used by the server, set up exactly as in `server/repository/Repository.ts`. Covers creating a missing file, adding, skipping duplicates, update and delete (including unknown IDs), many simultaneous writes all being kept, and components keeping their name, tags, type and color.
- **API client** (`apiClient.spec.ts`): `src/repository/AnkiApiClient.ts` against a stubbed `fetch`. Covers the URLs and methods used, records turned back into `Card`/`Component` objects with their IDs, URL-encoded IDs, no request for an empty batch, and errors that name the HTTP status.

### Interaction

- F25/F26: the component popup sits on top of the page, swallows clicks aimed at the screen beneath (e.g. Generate) and keeps typing in its own fields; Enter in the tag field adds a tag instead of submitting (`componentsScreen.spec.ts`).
- F16/F30: the tutorial opens only from its button, walks every step in order, waits for the user's actions where a step asks for one, and its images load over both screens and the popup.
- F31/F33: rerolling and single-term translation only affect the terms acted on.
- Choosing a suggested tag adds it to the component and removes it from the suggestions (`editComponent.spec.ts`).

### Constraint

- F24: Generate is disabled whenever there are no components.
- Done is disabled in the component popup until it has a name, and in the Add Card popup until both term and definition are filled in (whitespace alone doesn't count).
- A component's term quantity stays between 0 and 50.
- F14: a custom card holds at most `MAX_CARD_TAGS` (20) tags. Exactly 20 is accepted, 21 is rejected, duplicates don't count toward the limit, Anki cards are exempt, and the Add Card popup stops accepting tags past the limit (`card.spec.ts`, `customCards.spec.ts`).
- Asking for more practice terms than a component has cards shows each card once, never repeating one; a component whose tags match no cards gives an empty Practice screen instead of an error (`practiceScreen.spec.ts`).
- If the data server fails, the app still opens, components can be built and Generate works (`apiClient.spec.ts`). The server returns 405 for unsupported methods and ignores URLs outside `/api/cards` and `/api/components` (`serverRepository.spec.ts`).

## What is not tested automatically

These are checked by hand:

- **Saving through the real running server.** UI tests use mock repositories, and the server tests call the storage and routing code directly rather than over HTTP. To check end to end: run `npm run server` and `npm run dev`, add a custom card and a component, reload the page, and confirm both are still there; then confirm they appear in `server/repository/repository.json` and `repositoryComponents.json`.
- **Visual appearance and other browsers.** The suite runs only in Playwright's default browser (Chromium) and does not check colors, fonts or layout. Tests check that component colors differ and that a picked color is applied, but not that they look good. Check styling by eye, ideally in Chrome and Firefox.
- **Tutorial wording.** Tests confirm every step appears in order with its images, but not that the text is accurate or helpful. Read through it with the **?** button.

## Test organization

All tests use **[Playwright Test](https://playwright.dev/)** (config: `playwright.config.ts`). UI tests use Playwright's `page` to drive the real app in a browser. Unit tests are ordinary Playwright tests that don't use `page` and call the model, client or server classes directly in Node. Unit test groups are named `Unit: ...`.

| File | Covers |
| --- | --- |
| `tests/helpers.ts` | Shared setup, not a test file: mock repositories for `/api/cards` and `/api/components`, navigation helpers (`openApp`, `createComponent`, `generate`, ...) and tutorial helpers. |
| `tests/card.spec.ts` | Unit: the `Card` model (cleanup, tag limit, records, equality). |
| `tests/SKCollection.spec.ts` | Unit: the `SKCollection` card collection. |
| `tests/serverRepository.spec.ts` | Unit: the data server's file storage and request routing. |
| `tests/apiClient.spec.ts` | Unit: the browser API client; UI: the app keeps working when the server fails. |
| `tests/componentsScreen.spec.ts` | F22–F26, F29: Components screen, Anki import (unit and UI), quantity limits, component colors. |
| `tests/editComponent.spec.ts` | F17–F20: Edit Component popup, the `Component` model, name validation, delete confirmation, tag suggestions. |
| `tests/customCards.spec.ts` | F10–F16, F27, F28: Custom Cards screen, Add Card validation, search and filter, persistence after reload, the tutorial. |
| `tests/practiceScreen.spec.ts` | F30–F34: Practice screen, drawing terms, and its edge cases. |
