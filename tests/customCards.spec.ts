// testspec.pdf — Custom Card Screen (F10–F16)

import { expect, test } from "@playwright/test";
import { Card } from "../model/Card.ts";
import { SKCollection } from "../model/SKCollection.ts";
import {
  MockRepository,
  REASONABLE_TAG_LIMIT,
  addCustomCard,
  addTags,
  completeTutorial,
  componentCard,
  componentsHeading,
  createComponent,
  customCard,
  customCardsHeading,
  expectTutorialImagesLoaded,
  fillComponentDialog,
  fillCustomCardDialog,
  generate,
  makeCard,
  openApp,
  openCustomCards,
  practiceTerms,
  tutorialPanel,
  tutorialTitle,
  uniqueId,
} from "./helpers.ts";

test.describe("Unit: custom card model", () => {
  test("F10: a filled-out card is added to the user's custom cards", () => {
    const collection = SKCollection.getInstance();
    const id = uniqueId();
    const card = new Card({
      term: `term-${id}`,
      definition: `definition-${id}`,
      tags: [`tag-${id}`],
    });

    expect(collection.addCard(card).status).toBe("added");

    const stored = collection.getCustomCards().find((custom) => custom.id === card.id);
    expect(stored?.toRecord()).toEqual({
      id: card.id,
      term: `term-${id}`,
      definition: `definition-${id}`,
      tags: [`tag-${id}`],
      ankiPackage: undefined,
    });
  });

  test("F11: editing a card's term, definition and tags keeps its identity", () => {
    const collection = SKCollection.getInstance();
    const id = uniqueId();
    const original = new Card({ term: `old-${id}`, definition: "old", tags: ["old-tag"] });
    collection.addCard(original);

    const edited = Card.fromRecord({
      id: original.id,
      term: `new-${id}`,
      definition: "new",
      tags: ["new-tag", "second-tag"],
    });
    collection.removeCard(original.id);
    collection.addCard(edited);

    const matches = collection.getCards().filter((card) => card.id === original.id);
    expect(matches).toHaveLength(1);
    expect(matches[0].term).toBe(`new-${id}`);
    expect(matches[0].definition).toBe("new");
    expect(matches[0].tags).toEqual(["new-tag", "second-tag"]);
  });

  test("F12: a deleted card is no longer among the custom cards", () => {
    const collection = SKCollection.getInstance();
    const card = new Card({ term: `delete-${uniqueId()}`, definition: "gone" });
    collection.addCard(card);

    expect(collection.removeCard(card.id)).toBe(true);
    expect(collection.getCustomCards().some((custom) => custom.id === card.id)).toBe(false);
    expect(collection.removeCard(card.id)).toBe(false);
  });

  test("F14: a custom card cannot hold an unreasonable number of tags", () => {
    const tags = Array.from({ length: 100 }, (_, index) => `tag-${index}`);

    let card: Card | undefined;
    try {
      card = new Card({ term: `many-tags-${uniqueId()}`, definition: "too many", tags });
    } catch {
      return; // Rejecting the card outright is an acceptable way to enforce the limit.
    }
    expect(card.tags.length).toBeLessThanOrEqual(REASONABLE_TAG_LIMIT);
  });
});

test.describe("Custom Card screen", () => {
  test("F10: a new card with term, definition and tags is saved and shown", async ({ page }) => {
    const repository = await openApp(page);
    await openCustomCards(page);
    const card = { term: `perro-${uniqueId()}`, definition: "dog", tags: ["animal", "noun"] };

    await addCustomCard(page, card);

    const shown = customCard(page, card.term);
    await expect(shown).toBeVisible();
    await expect(shown).toContainText(card.definition);
    await expect(shown.locator(".custom-card-component-tags span")).toHaveText(card.tags);

    // It is in the database...
    await expect
      .poll(() => repository.find(card.term))
      .toMatchObject({
        definition: card.definition,
        tags: card.tags,
      });
    // ...and still shown after a fresh load.
    await page.reload();
    await openCustomCards(page);
    await expect(customCard(page, card.term)).toBeVisible();
  });

  test("F11: editing a card's term, definition and tags persists", async ({ page }) => {
    const original = makeCard({ term: `gato-${uniqueId()}`, definition: "cat", tags: ["animal"] });
    const repository = await openApp(page, new MockRepository([original]));
    await openCustomCards(page);
    const updated = { term: `${original.term}-edited`, definition: "kitty" };

    await page.getByRole("button", { name: `Edit ${original.term}` }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByLabel("Target Language Term")).toHaveValue(original.term);
    await dialog.getByRole("button", { name: "Remove animal tag" }).click();
    await fillCustomCardDialog(page, { ...updated, tags: ["pet"] });

    await expect(customCard(page, original.term)).toHaveCount(0);
    const shown = customCard(page, updated.term);
    await expect(shown).toContainText(updated.definition);
    await expect(shown.locator(".custom-card-component-tags span")).toHaveText(["pet"]);

    await expect
      .poll(() => repository.records.find((record) => record.id === original.id))
      .toMatchObject({ term: updated.term, definition: updated.definition, tags: ["pet"] });

    await page.reload();
    await openCustomCards(page);
    await expect(customCard(page, updated.term)).toContainText(updated.definition);
    await expect(customCard(page, original.term)).toHaveCount(0);
  });

  test("F12: deleting a card removes it from the screen and the database", async ({ page }) => {
    const keep = makeCard({ term: `keep-${uniqueId()}`, definition: "stays" });
    const remove = makeCard({ term: `remove-${uniqueId()}`, definition: "goes" });
    const repository = await openApp(page, new MockRepository([keep, remove]));
    await openCustomCards(page);

    await page.getByRole("button", { name: `Delete ${remove.term}` }).click();

    await expect(customCard(page, remove.term)).toHaveCount(0);
    await expect(customCard(page, keep.term)).toBeVisible();
    await expect.poll(() => repository.find(remove.term)).toBeUndefined();
    expect(repository.find(keep.term)).toBeDefined();

    await page.reload();
    await openCustomCards(page);
    await expect(customCard(page, remove.term)).toHaveCount(0);
  });

  test("F12: each card's delete 'x' button sits at the card's top left", async ({ page }) => {
    const card = makeCard({ term: `corner-${uniqueId()}`, definition: "corner" });
    await openApp(page, new MockRepository([card]));
    await openCustomCards(page);

    const tile = customCard(page, card.term);
    const button = tile.getByRole("button", { name: `Delete ${card.term}` });
    await expect(button).toHaveText(/^\s*[x×✕✖]\s*$/i);

    const tileBox = (await tile.boundingBox())!;
    const buttonBox = (await button.boundingBox())!;
    expect(buttonBox.x + buttonBox.width / 2).toBeLessThan(tileBox.x + tileBox.width / 2);
    expect(buttonBox.y + buttonBox.height / 2).toBeLessThan(tileBox.y + tileBox.height / 2);
  });

  test("F13: the back button returns to the Components screen", async ({ page }) => {
    await openApp(page);
    await openCustomCards(page);

    await page.getByRole("button", { name: "Back to Components Screen" }).click();

    await expect(componentsHeading(page)).toBeVisible();
    await expect(customCardsHeading(page)).toBeHidden();
  });

  test("F14: the card popup stops accepting tags past a reasonable limit", async ({ page }) => {
    await openApp(page);
    await openCustomCards(page);
    await page.getByRole("button", { name: "+ Add Card" }).click();
    const dialog = page.getByRole("dialog");

    await addTags(
      dialog.getByLabel("Associated Tags"),
      Array.from({ length: REASONABLE_TAG_LIMIT + 10 }, (_, index) => `limit-${index}`),
    );

    const selected = await dialog.getByRole("button", { name: /^Remove .* tag$/ }).count();
    expect(selected).toBeLessThanOrEqual(REASONABLE_TAG_LIMIT);
  });
});

test.describe("Persistence after signing back in", () => {
  test("F15: custom cards from the server repopulate on a fresh login", async ({ page }) => {
    const repository = await openApp(page);
    await openCustomCards(page);
    const card = { term: `libro-${uniqueId()}`, definition: "book", tags: ["object"] };
    await addCustomCard(page, card);
    await expect.poll(() => repository.find(card.term)).toBeDefined();

    // Same server data, brand-new page session.
    await page.reload();
    await expect(componentsHeading(page)).toBeVisible();
    await openCustomCards(page);
    await expect(customCard(page, card.term)).toContainText(card.definition);
  });

  test("F15: Anki cards from the server repopulate on a fresh login", async ({ page }) => {
    const tag = `anki-${uniqueId()}`;
    const ankiCard = makeCard({
      term: `anki-term-${tag}`,
      definition: "from anki",
      tags: [tag],
      ankiPackage: `package-${tag}`,
    });
    await openApp(page, new MockRepository([ankiCard]));

    // Prove the Anki card is usable: a component on its tag draws it.
    await createComponent(page, { name: `Anki ${tag}`, tags: [tag] });
    await generate(page);
    await expect(practiceTerms(page)).toHaveText([ankiCard.term]);
  });

  test("F15: components repopulate on a fresh login", async ({ page }) => {
    await openApp(page);
    const name = `Saved ${uniqueId()}`;
    await createComponent(page, { name, tags: ["persist"], type: "grammar" });

    await page.reload();
    await expect(componentsHeading(page)).toBeVisible();

    const tile = componentCard(page, name);
    await expect(tile).toBeVisible();
    await expect(tile).toContainText("persist");
    await expect(tile.locator(".component-type")).toHaveText("G");
  });
});

test.describe("Tutorial for new accounts", () => {
  test("F16: a new account sees the tutorial on the Components screen without asking", async ({
    page,
  }) => {
    await openApp(page);

    await expect(tutorialPanel(page)).toBeVisible();
    await expect(tutorialTitle(page)).toHaveText("Hey! Welcome to Sentence Kit!");
    await expectTutorialImagesLoaded(page);
  });

  test("F16: the tutorial walks through the Components, Edit Component and Practice screens", async ({
    page,
  }) => {
    await openApp(page);

    const steps = await completeTutorial(page);

    expect(steps).toEqual([
      "Hey! Welcome to Sentence Kit!",
      "Import Your File",
      "Add A Component",
      "Build Your Component", // Edit Component popup
      "Your Components",
      "Custom Cards",
      "Ready to Practice?",
      "Your Terms", // Practice screen
      "Write Your Sentence",
      "Translate and Reroll",
      "You're All Set!",
    ]);
  });

  test("F16: the tutorial's images render on the Components screen and over the Edit Component popup", async ({
    page,
  }) => {
    await openApp(page);
    if (!(await tutorialPanel(page).isVisible())) {
      await page.getByRole("button", { name: "Open tutorial" }).click();
    }

    // Welcome step: mascot inside the panel.
    await expect(page.getByAltText("Sentence Kit parrot mascot")).toBeVisible();
    await expectTutorialImagesLoaded(page);

    await tutorialPanel(page).getByRole("button", { name: "Next" }).click();
    await tutorialPanel(page).getByRole("button", { name: "Next" }).click();
    await page.getByRole("button", { name: "Add component" }).click();

    // Edit Component step: pointing mascot next to the popup.
    await expect(tutorialTitle(page)).toHaveText("Build Your Component");
    await expect(page.getByAltText("Sentence Kit parrot pointing to the feature")).toBeVisible();
    await expectTutorialImagesLoaded(page);
  });

  test("F16: a new account sees the tutorial when adding a custom card", async ({ page }) => {
    await openApp(page);
    await openCustomCards(page);

    await page.getByRole("button", { name: "+ Add Card" }).click();

    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(tutorialPanel(page)).toBeVisible();
    await expectTutorialImagesLoaded(page);
  });

  test("F16: an account that has finished the tutorial does not see it again", async ({ page }) => {
    await openApp(page);
    await completeTutorial(page);

    await page.reload();
    await expect(componentsHeading(page)).toBeVisible();
    await expect(tutorialPanel(page)).toBeHidden();

    await page.getByRole("button", { name: "Add component" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(tutorialPanel(page)).toBeHidden();
    await fillComponentDialog(page, { name: `After tutorial ${uniqueId()}` });
  });
});
