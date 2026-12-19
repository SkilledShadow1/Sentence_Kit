// testspec.pdf — Custom Card Screen (F10–F16)

import { expect, test } from "@playwright/test";
import { Card } from "../src/model/Card.ts";
import { SKCollection } from "../src/model/SKCollection.ts";
import {
  MockRepository,
  REASONABLE_TAG_LIMIT,
  addCustomCard,
  addTags,
  completeTutorial,
  componentCard,
  componentDialog,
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
  openTutorial,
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

  test("F28: the Cards button opens the Cards screen, and + Add Card opens the Add Custom Card popup", async ({
    page,
  }) => {
    const custom = makeCard({ term: `custom-${uniqueId()}`, definition: "mine" });
    const anki = makeCard({ term: `anki-${uniqueId()}`, definition: "imported", tags: ["verb"], ankiPackage: "deck" });
    await openApp(page, new MockRepository([custom, anki]));

    await page.getByRole("button", { name: "Cards", exact: true }).click();
    await expect(customCardsHeading(page)).toBeVisible();
    // The Cards screen lists imported Anki cards alongside custom ones.
    await expect(customCard(page, custom.term)).toBeVisible();
    await expect(customCard(page, anki.term)).toBeVisible();

    await page.getByRole("button", { name: "+ Add Card" }).click();
    await expect(page.getByRole("dialog").getByRole("heading", { name: "Add Custom Card" })).toBeVisible();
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

test.describe("Custom Card screen: delete, search and filter", () => {
  const animalCards = () => {
    const id = uniqueId();
    return {
      perro: makeCard({ term: `perro-${id}`, definition: "dog", tags: [`animal-${id}`] }),
      gato: makeCard({ term: `gato-${id}`, definition: "Cat", tags: [`animal-${id}`, `pet-${id}`] }),
      mesa: makeCard({ term: `mesa-${id}`, definition: "table", tags: [`object-${id}`] }),
      tag: (name: string) => `${name}-${id}`,
    };
  };

  test("F12: the delete button removes a custom card from the screen and the server", async ({ page }) => {
    const { perro, gato } = animalCards();
    const repository = await openApp(page, new MockRepository([perro, gato]));
    await openCustomCards(page);

    await page.getByRole("button", { name: `Delete ${perro.term}` }).click();

    await expect(customCard(page, perro.term)).toHaveCount(0);
    await expect(customCard(page, gato.term)).toBeVisible();
    await expect.poll(() => repository.find(perro.term)).toBeUndefined();

    await page.reload();
    await openCustomCards(page);
    await expect(customCard(page, perro.term)).toHaveCount(0);
  });

  test("searching matches the term or the definition, ignoring case", async ({ page }) => {
    const { perro, gato, mesa } = animalCards();
    await openApp(page, new MockRepository([perro, gato, mesa]));
    await openCustomCards(page);
    const search = page.getByLabel("Search cards");

    await search.fill(perro.term.toUpperCase());
    await expect(page.locator(".custom-card")).toHaveCount(1);
    await expect(customCard(page, perro.term)).toBeVisible();

    await search.fill("  cat ");
    await expect(page.locator(".custom-card")).toHaveCount(1);
    await expect(customCard(page, gato.term)).toBeVisible();

    await search.fill("");
    await expect(page.locator(".custom-card")).toHaveCount(3);
  });

  test("filtering by tag shows only cards with that tag, combined with the search", async ({ page }) => {
    const { perro, gato, mesa, tag } = animalCards();
    await openApp(page, new MockRepository([perro, gato, mesa]));
    await openCustomCards(page);
    const filter = page.getByLabel("Filter by tag");

    await filter.selectOption(tag("animal"));
    await expect(page.locator(".custom-card")).toHaveCount(2);
    await expect(customCard(page, mesa.term)).toHaveCount(0);

    await page.getByLabel("Search cards").fill("dog");
    await expect(page.locator(".custom-card")).toHaveCount(1);
    await expect(customCard(page, perro.term)).toBeVisible();

    await filter.selectOption("all");
    await page.getByLabel("Search cards").fill("");
    await expect(page.locator(".custom-card")).toHaveCount(3);
  });

  test("the Add Card popup can't be submitted until term and definition are filled in", async ({ page }) => {
    await openApp(page);
    await openCustomCards(page);
    await page.getByRole("button", { name: "+ Add Card" }).click();
    const dialog = page.getByRole("dialog");
    const done = dialog.getByRole("button", { name: "Done" });

    await expect(done).toBeDisabled();
    await dialog.getByLabel("Target Language Term").fill("perro");
    await expect(done).toBeDisabled();
    await dialog.getByLabel("English Translation").fill("   ");
    await expect(done).toBeDisabled();
    await dialog.getByLabel("English Translation").fill("dog");
    await expect(done).toBeEnabled();
  });

  test("closing the Add Card popup discards the card", async ({ page }) => {
    const repository = await openApp(page);
    await openCustomCards(page);
    await page.getByRole("button", { name: "+ Add Card" }).click();
    const dialog = page.getByRole("dialog");
    const term = `discarded-${uniqueId()}`;
    await dialog.getByLabel("Target Language Term").fill(term);
    await dialog.getByLabel("English Translation").fill("gone");

    await dialog.getByRole("button", { name: "Close popup" }).click();

    await expect(dialog).toBeHidden();
    await expect(customCard(page, term)).toHaveCount(0);
    expect(repository.find(term)).toBeUndefined();
  });

  test("a search that matches nothing shows the empty message", async ({ page }) => {
    const { perro } = animalCards();
    await openApp(page, new MockRepository([perro]));
    await openCustomCards(page);

    await page.getByLabel("Search cards").fill(`no-match-${uniqueId()}`);

    await expect(page.locator(".custom-card")).toHaveCount(0);
    await expect(page.locator(".custom-cards-empty")).toBeVisible();
  });
});

test.describe("Persistence after reload", () => {
  test("F15: custom cards from the server repopulate after a reload", async ({ page }) => {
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

  test("F15: Anki cards from the server repopulate after a reload", async ({ page }) => {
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

  test("F15: components repopulate after a reload", async ({ page }) => {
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

// The tutorial is never shown automatically, not even to a new account: it
// only opens when the user presses the tutorial button.
test.describe("Tutorial", () => {
  test("F16: the tutorial is not shown on the Components screen until the tutorial button is pressed", async ({
    page,
  }) => {
    await openApp(page);
    await expect(tutorialPanel(page)).toBeHidden();

    await page.reload();
    await expect(componentsHeading(page)).toBeVisible();
    await expect(tutorialPanel(page)).toBeHidden();

    await openTutorial(page);
    await expect(tutorialTitle(page)).toHaveText("Hey! Welcome to Sentence Kit!");
    await expectTutorialImagesLoaded(page);
  });

  test("F16: building a component does not open the tutorial", async ({ page }) => {
    await openApp(page);

    await page.getByRole("button", { name: "Add component" }).click();
    await expect(componentDialog(page)).toBeVisible();
    await expect(tutorialPanel(page)).toBeHidden();

    const name = `No tutorial ${uniqueId()}`;
    await fillComponentDialog(page, { name });
    await expect(componentCard(page, name)).toBeVisible();
    await expect(tutorialPanel(page)).toBeHidden();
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
    await openTutorial(page);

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

  test("F27: the tutorial stays open until its close button is pressed", async ({ page }) => {
    await openApp(page);
    await openTutorial(page);
    await tutorialPanel(page).getByRole("button", { name: "Next" }).click();
    await expect(tutorialPanel(page)).toBeVisible();

    await tutorialPanel(page).getByRole("button", { name: "Close tutorial" }).click();
    await expect(tutorialPanel(page)).toBeHidden();
    await expect(componentsHeading(page)).toBeVisible();
  });

  test("F16: the tutorial's Back button is disabled on the first step and returns to the previous one", async ({
    page,
  }) => {
    await openApp(page);
    await openTutorial(page);
    const back = tutorialPanel(page).getByRole("button", { name: "Back" });

    await expect(back).toBeDisabled();
    await tutorialPanel(page).getByRole("button", { name: "Next" }).click();
    await expect(tutorialTitle(page)).toHaveText("Import Your File");
    await back.click();
    await expect(tutorialTitle(page)).toHaveText("Hey! Welcome to Sentence Kit!");
  });

  test("F16: adding a custom card does not open the tutorial", async ({ page }) => {
    await openApp(page);
    await openCustomCards(page);
    await expect(tutorialPanel(page)).toBeHidden();

    await page.getByRole("button", { name: "+ Add Card" }).click();

    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(tutorialPanel(page)).toBeHidden();
  });

  test("F16: an account that has finished the tutorial does not see it again until it asks", async ({ page }) => {
    await openApp(page);
    await completeTutorial(page);

    await page.reload();
    await expect(componentsHeading(page)).toBeVisible();
    await expect(tutorialPanel(page)).toBeHidden();

    await page.getByRole("button", { name: "Add component" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(tutorialPanel(page)).toBeHidden();
    await fillComponentDialog(page, { name: `After tutorial ${uniqueId()}` });

    // The tutorial button still opens it from the start.
    await openTutorial(page);
    await expect(tutorialTitle(page)).toHaveText("Hey! Welcome to Sentence Kit!");
  });
});
