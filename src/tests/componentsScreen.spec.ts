// testspec.pdf — Components Screen (F22–F29)

import { expect, test, type Locator, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { Card } from "../model/Card.ts";
import { SKCollection } from "../model/SKCollection.ts";
import { AnkiFileReader } from "../repository/AnkiPackConnector.ts";
import {
  EXAMPLE_APKG,
  EXAMPLE_APKG_PATH,
  MockRepository,
  auth,
  distinctFlashcards,
  componentCard,
  componentDialog,
  componentsHeading,
  createComponent,
  isCoveredBy,
  makeCard,
  mouseClickAt,
  openApp,
  practiceHeading,
  practiceTerms,
  tutorialPanel,
  tutorialTitle,
  uniqueId,
} from "./helpers.ts";

const generateButton = (page: Page) => page.getByRole("button", { name: "Generate", exact: true });

/**
 * With a popup open over the Components screen: the popup is drawn on top,
 * clicks aimed at the screen beneath are swallowed, and typing reaches `input`.
 */
async function expectPopupOwnsInput(page: Page, popup: Locator, overlay: string, input: Locator) {
  await expect(componentsHeading(page)).toBeAttached(); // still the screen underneath
  expect(await isCoveredBy(page, generateButton(page), overlay), "popup covers the screen").toBe(true);

  await mouseClickAt(page, generateButton(page));
  await expect(popup).toBeVisible();
  await expect(practiceHeading(page)).toBeHidden();

  await input.click();
  await page.keyboard.type("typed into popup");
  await expect(input).toHaveValue("typed into popup");
  await expect(popup).toBeVisible();
}

function apkgFile(): File {
  return new File([readFileSync(EXAMPLE_APKG_PATH)], "Japanese.apkg");
}

test.describe("Unit: Anki import", () => {
  // sql.js finds its own wasm under Node, so pass an empty config.
  const nodeSqlConfig = {};

  test("F29: importing the example .apkg yields every flashcard and tag", async () => {
    const cards = await AnkiFileReader.readAnkiData(apkgFile(), nodeSqlConfig);

    expect(cards).toHaveLength(EXAMPLE_APKG.parsedCards);
    expect(new Set(cards.map((card) => card.ankiPackage)).size).toBe(1);
    expect(cards.every((card) => card.ankiPackage !== undefined)).toBe(true);
    expect([...new Set(cards.flatMap((card) => card.tags))].sort()).toEqual([...EXAMPLE_APKG.tags].sort());

    const collection = SKCollection.getInstance().getCards();
    expect(cards.every((card) => collection.some((stored) => stored.Equals(card)))).toBe(true);
  });

  test("F29: a fresh import deletes previously imported Anki cards first", async () => {
    const collection = SKCollection.getInstance();
    const custom = new Card({ term: `custom-${uniqueId()}`, definition: "mine" });
    const stale = new Card({
      term: `stale-${uniqueId()}`,
      definition: "old import",
      tags: ["verb"],
      ankiPackage: `previous-${uniqueId()}`,
    });
    collection.addCards([custom, stale]);

    await AnkiFileReader.readAnkiData(apkgFile(), nodeSqlConfig);
    const latest = await AnkiFileReader.readAnkiData(apkgFile(), nodeSqlConfig);
    const latestPackage = latest[0].ankiPackage;

    const ankiCards = collection.getCards().filter((card) => card.ankiPackage !== undefined);
    expect(ankiCards.some((card) => card.id === stale.id)).toBe(false);
    expect(ankiCards.every((card) => card.ankiPackage === latestPackage)).toBe(true);
    expect(ankiCards).toHaveLength(EXAMPLE_APKG.uniqueCards);
    expect(collection.getCards().some((card) => card.id === custom.id)).toBe(true);
  });
});

test.describe("Components screen", () => {
  test("F22: logging out returns to the Login page and revokes the login", async ({ page }) => {
    await openApp(page);

    const logout = auth.logout(page);
    await expect(logout).toBeEnabled();
    await logout.click();

    await expect(auth.loginHeading(page)).toBeVisible();
    await expect(componentsHeading(page)).toBeHidden();

    // The token is revoked: a reload does not sign the user back in.
    await page.reload();
    await expect(auth.loginHeading(page)).toBeVisible();
    await expect(componentsHeading(page)).toBeHidden();
  });

  test("F23: Generate with at least one component goes to the Practice page", async ({ page }) => {
    const tag = `generate-${uniqueId()}`;
    const card = makeCard({ term: `term-${tag}`, definition: "generated", tags: [tag] });
    await openApp(page, new MockRepository([card]));
    await createComponent(page, { name: `Generate ${tag}`, tags: [tag] });

    await expect(generateButton(page)).toBeEnabled();
    await generateButton(page).click();

    await expect(practiceHeading(page)).toBeVisible();
    await expect(componentsHeading(page)).toBeHidden();
    await expect(practiceTerms(page)).toHaveText([card.term]);
  });

  test("F24: Generate can't be clicked when there are no components", async ({ page }) => {
    await openApp(page);
    await expect(page.locator(".component")).toHaveCount(0);

    await expect(generateButton(page)).toBeDisabled();
  });

  test("F24: Generate can't be clicked after the last component is deleted", async ({ page }) => {
    await openApp(page);
    const name = `Last ${uniqueId()}`;
    await createComponent(page, { name });
    await expect(generateButton(page)).toBeEnabled();

    // There is no component-delete control yet; this locator follows the spec's wording.
    await page.getByRole("heading", { name, level: 3 }).click();
    await componentDialog(page).getByRole("button", { name: /delete( component)?/i }).click({ timeout: 5_000 });

    await expect(componentCard(page, name)).toHaveCount(0);
    await expect(generateButton(page)).toBeDisabled();
  });

  test("F25: Create Component opens the Edit Component popup, which owns all input", async ({ page }) => {
    await openApp(page);

    await page.getByRole("button", { name: "Add component" }).click();

    const dialog = componentDialog(page);
    await expect(dialog.getByRole("heading", { name: "Build Component" })).toBeVisible();
    await expectPopupOwnsInput(page, dialog, ".edit-component-overlay", dialog.getByLabel("Component Name"));

    // Enter in the tag field adds a tag rather than submitting or leaking to the page.
    const tagInput = dialog.getByLabel("Associated Tags");
    await tagInput.fill("entered");
    await tagInput.press("Enter");
    await expect(dialog.getByRole("button", { name: "Remove entered tag" })).toBeVisible();
    await expect(dialog).toBeVisible();
  });

  test("F26: clicking a component opens the Edit Component popup, which owns all input", async ({ page }) => {
    await openApp(page);
    const name = `Edit ${uniqueId()}`;
    await createComponent(page, { name, tags: ["existing"] });

    await page.getByRole("heading", { name, level: 3 }).click();

    const dialog = componentDialog(page);
    await expect(dialog.getByRole("heading", { name: "Edit Component" })).toBeVisible();
    await expect(dialog.getByLabel("Component Name")).toHaveValue(name);
    await expect(dialog.getByRole("button", { name: "Remove existing tag" })).toBeVisible();
    // Generate is live here (a component exists), so a leaked click would leave the screen.
    await expectPopupOwnsInput(page, dialog, ".edit-component-overlay", dialog.getByLabel("Associated Tags"));
  });

  test("F27: the tutorial button shows the tutorial on top until it is closed", async ({ page }) => {
    await openApp(page);

    await page.getByRole("button", { name: "Open tutorial" }).click();

    const panel = tutorialPanel(page);
    await expect(panel).toBeVisible();
    expect(await isCoveredBy(page, panel, ".tutorial-panel"), "tutorial is drawn on top").toBe(true);

    // It takes input.
    await expect(tutorialTitle(page)).toHaveText("Hey! Welcome to Sentence Kit!");
    await panel.getByRole("button", { name: "Next" }).click();
    await expect(tutorialTitle(page)).toHaveText("Import Your File");
    await panel.getByRole("button", { name: "Back" }).click();
    await expect(tutorialTitle(page)).toHaveText("Hey! Welcome to Sentence Kit!");

    // It stays until closed.
    await expect(panel).toBeVisible();
    await page.getByRole("button", { name: "Close tutorial" }).click();
    await expect(panel).toBeHidden();
  });

  test("F27: the Components screen does not take input while the tutorial is open", async ({ page }) => {
    await openApp(page);
    await createComponent(page, { name: `Behind ${uniqueId()}` });
    await page.getByRole("button", { name: "Open tutorial" }).click();
    await expect(tutorialPanel(page)).toBeVisible();

    // Clicks aimed at controls outside the tutorial panel must not reach them.
    await mouseClickAt(page, page.getByRole("button", { name: "Add component" }));
    await mouseClickAt(page, page.getByRole("button", { name: "Custom Cards..." }));

    await expect(componentDialog(page)).toHaveCount(0);
    await expect(componentsHeading(page)).toBeVisible();
    await expect(tutorialPanel(page)).toBeVisible();
  });

  test("F28: 'Add custom card' on the Components screen opens the Add Custom Card popup on top", async ({
    page,
  }) => {
    await openApp(page);

    await page.getByRole("button", { name: /add custom card/i }).click({ timeout: 5_000 });

    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("heading", { name: "Add Custom Card" })).toBeVisible();
    await expectPopupOwnsInput(page, dialog, ".add-card-overlay", dialog.getByLabel("Target Language Term"));
  });

  test("F29: importing an .apkg file saves its flashcards and tags to the backend", async ({ page }) => {
    const custom = makeCard({ term: `custom-${uniqueId()}`, definition: "mine" });
    const repository = await openApp(page, new MockRepository([custom]));

    await page.locator('input[type="file"]').setInputFiles(EXAMPLE_APKG_PATH);

    await expect(page.getByTitle("Japanese.apkg")).toBeVisible({ timeout: 15_000 });
    // Every distinct flashcard in the file reaches the backend.
    await expect.poll(() => distinctFlashcards(repository.ankiRecords())).toBe(EXAMPLE_APKG.distinctFlashcards);
    const tags = [...new Set(repository.ankiRecords().flatMap((record) => record.tags))].sort();
    expect(tags).toEqual([...EXAMPLE_APKG.tags].sort());
    expect(repository.find(custom.term)).toBeDefined();
  });

  test("F29: a fresh .apkg import deletes previously imported Anki cards from the backend", async ({ page }) => {
    const custom = makeCard({ term: `custom-${uniqueId()}`, definition: "mine" });
    const stale = makeCard({
      term: `stale-${uniqueId()}`,
      definition: "old import",
      tags: ["verb"],
      ankiPackage: "previous-import",
    });
    const repository = await openApp(page, new MockRepository([custom, stale]));

    await page.locator('input[type="file"]').setInputFiles(EXAMPLE_APKG_PATH);
    await expect(page.getByTitle("Japanese.apkg")).toBeVisible({ timeout: 15_000 });

    await expect.poll(() => repository.find(stale.term)).toBeUndefined();
    await expect.poll(() => distinctFlashcards(repository.ankiRecords())).toBe(EXAMPLE_APKG.distinctFlashcards);
    expect(new Set(repository.ankiRecords().map((record) => record.ankiPackage)).size).toBe(1);
    expect(repository.find(custom.term)).toBeDefined();
  });
});
