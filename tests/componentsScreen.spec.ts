// testspec.pdf — Components Screen (F22–F29)

import { expect, test, type Locator, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { Card } from "../src/model/Card.ts";
import { SKCollection } from "../src/model/SKCollection.ts";
import { AnkiFileReader } from "../src/repository/AnkiPackConnector.ts";
import {
  EXAMPLE_APKG,
  EXAMPLE_APKG_PATH,
  MockComponentRepository,
  MockRepository,
  setComponentQuantity,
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

    // Deleting asks for confirmation first.
    page.once("dialog", (dialog) => dialog.accept());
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

  test("F29: a file that is not a valid Anki package is rejected without breaking the app", async ({ page }) => {
    const errors: Error[] = [];
    page.on("pageerror", (error) => errors.push(error));
    const custom = makeCard({ term: `custom-${uniqueId()}`, definition: "mine" });
    const repository = await openApp(page, new MockRepository([custom]));

    const failure = page.waitForEvent("console", (message) => message.text().includes("Failed to read Anki file"));
    await page.locator('input[type="file"]').setInputFiles({
      name: "broken.apkg",
      mimeType: "application/octet-stream",
      buffer: Buffer.from("this is not an Anki package"),
    });

    await failure;
    await expect(page.getByTitle("broken.apkg")).toHaveCount(0);
    expect(repository.ankiRecords()).toEqual([]);
    expect(repository.find(custom.term)).toBeDefined();
    await createComponent(page, { name: `After bad import ${uniqueId()}` });
    expect(errors).toEqual([]);
  });

  test("F22: the Logout button is shown but disabled, since there are no accounts", async ({ page }) => {
    await openApp(page);

    const logout = page.getByRole("button", { name: /logout/i });
    await expect(logout).toBeVisible();
    await expect(logout).toBeDisabled();
  });

  test("a component's term quantity stays between 0 and 50", async ({ page }) => {
    await openApp(page);
    const name = `Quantity ${uniqueId()}`;
    await createComponent(page, { name });
    const card = componentCard(page, name);
    const quantity = card.locator(".component-quantity-controls span");

    await setComponentQuantity(page, name, 0);
    await card.getByRole("button", { name: `Decrease ${name} quantity` }).click();
    await expect(quantity).toHaveText("0");

    await setComponentQuantity(page, name, 50);
    await card.getByRole("button", { name: `Increase ${name} quantity` }).click();
    await expect(quantity).toHaveText("50");
  });
});

test.describe("Component colors", () => {
  const background = (page: Page, name: string) =>
    componentCard(page, name).evaluate((element) => getComputedStyle(element).backgroundColor);

  test("components without a picked color each get a different automatic color", async ({ page }) => {
    await openApp(page);
    const names = [1, 2, 3, 4].map((index) => `Auto ${index} ${uniqueId()}`);
    for (const name of names) await createComponent(page, { name });

    const colors = await Promise.all(names.map((name) => background(page, name)));
    expect(new Set(colors).size).toBe(names.length);
  });

  test("a picked preset color is used and saved, and clicking it again goes back to automatic", async ({
    page,
  }) => {
    const components = new MockComponentRepository();
    await openApp(page, new MockRepository(), components);
    const name = `Colored ${uniqueId()}`;
    await createComponent(page, { name });
    const automatic = await background(page, name);

    await page.getByRole("heading", { name, level: 3 }).click();
    const preset = componentDialog(page).getByRole("button", { name: "Use color #9DB7F5" });
    await preset.click();
    await expect(preset).toHaveAttribute("aria-pressed", "true");
    await componentDialog(page).getByRole("button", { name: "Done" }).click();

    expect(await background(page, name)).toBe("rgb(157, 183, 245)");
    await expect.poll(() => components.records.find((record) => record.name === name)?.color).toBe("#9DB7F5");

    await page.getByRole("heading", { name, level: 3 }).click();
    await componentDialog(page).getByRole("button", { name: "Use color #9DB7F5" }).click();
    await componentDialog(page).getByRole("button", { name: "Done" }).click();

    expect(await background(page, name)).toBe(automatic);
  });
});
