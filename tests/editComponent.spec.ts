// testspec.pdf — Edit Component Pop-up (F17–F21)

import { expect, test } from "@playwright/test";
import { Card } from "../src/model/Card.ts";
import { Component } from "../src/model/Component.ts";
import { SKCollection } from "../src/model/SKCollection.ts";
import {
  MockRepository,
  addTags,
  componentCard,
  componentDialog,
  componentsHeading,
  createComponent,
  customCard,
  generate,
  makeCard,
  openApp,
  openCustomCards,
  practiceTerms,
  uniqueId,
} from "./helpers.ts";

const tagsOf = (component: Component) => [...component.tags.keys()];

test.describe("Unit: Component model", () => {
  test("F17: tags can be added to and removed from a component", () => {
    const component = new Component("Verbs", ["verb"], "word");

    component.addTag("irregular");
    expect(tagsOf(component)).toEqual(["verb", "irregular"]);

    component.removeTag("verb");
    expect(tagsOf(component)).toEqual(["irregular"]);
  });

  test("F17: changing a component's tags changes which cards it draws", () => {
    const collection = SKCollection.getInstance();
    const id = uniqueId();
    const first = new Card({ term: `first-${id}`, definition: "1", tags: [`a-${id}`] });
    const second = new Card({ term: `second-${id}`, definition: "2", tags: [`b-${id}`] });
    collection.addCards([first, second]);
    const component = new Component("Draws", [`a-${id}`], "word");

    expect(component.getListOfFlashcards(collection).map((card) => card.term)).toEqual([`first-${id}`]);

    component.addTag(`b-${id}`);
    expect(component.getListOfFlashcards(collection).map((card) => card.term).sort()).toEqual(
      [`first-${id}`, `second-${id}`],
    );

    component.removeTag(`a-${id}`);
    expect(component.getListOfFlashcards(collection).map((card) => card.term)).toEqual([`second-${id}`]);
  });

  test("F17: a tag created from scratch becomes available to every component", () => {
    const collection = SKCollection.getInstance();
    const tag = `fresh-${uniqueId()}`;
    expect(collection.getTags()).not.toContain(tag);

    const card = new Card({ term: `card-${tag}`, definition: "fresh", tags: [tag] });
    collection.addCard(card);
    expect(collection.getTags()).toContain(tag);

    const one = new Component("One", [tag], "word");
    const two = new Component("Two", [tag], "grammar");
    expect(one.getListOfFlashcards(collection).map((c) => c.term)).toEqual([card.term]);
    expect(two.getListOfFlashcards(collection).map((c) => c.term)).toEqual([card.term]);

    collection.removeCard(card.id);
    expect(collection.getTags()).not.toContain(tag);
  });

  test("F18: renaming a component changes its name but not its identity", () => {
    const original = new Component("Old name", ["noun"], "word");

    // Editing rebuilds the component with the same ID (see useDesign editComponent).
    const renamed = new Component("New name", tagsOf(original), original.type, original.id);

    expect(renamed.name).toBe("New name");
    expect(renamed.id).toBe(original.id);
    expect(tagsOf(renamed)).toEqual(["noun"]);
  });

  test("F19: switching a component between Word and Grammar changes the cards it hands out", () => {
    const collection = SKCollection.getInstance();
    const tag = `type-${uniqueId()}`;
    collection.addCard(new Card({ term: `term-${tag}`, definition: "typed", tags: [tag] }));
    const component = new Component("Typed", [tag], "word");
    expect(component.getListOfFlashcards(collection)[0].type).toBe("word");

    component.type = "grammar";
    expect(component.getListOfFlashcards(collection)[0].type).toBe("grammar");

    component.type = "word";
    expect(component.getListOfFlashcards(collection)[0].type).toBe("word");
  });
});

test.describe("Edit Component pop-up", () => {
  test("F17: tags can be added to and removed from a component", async ({ page }) => {
    await openApp(page);
    const name = `Tags ${uniqueId()}`;
    await createComponent(page, { name, tags: ["alpha", "beta"] });
    const tile = componentCard(page, name);
    await expect(tile.locator(".component-tag")).toHaveText(["alpha", "beta"]);

    await page.getByRole("heading", { name, level: 3 }).click();
    const dialog = componentDialog(page);
    await expect(dialog.getByRole("heading", { name: "Edit Component" })).toBeVisible();
    await dialog.getByRole("button", { name: "Remove alpha tag" }).click();
    await addTags(dialog.getByLabel("Associated Tags"), ["gamma"]);
    await dialog.getByRole("button", { name: "Done" }).click();

    await expect(tile.locator(".component-tag")).toHaveText(["beta", "gamma"]);

    // Re-opening shows the saved tags.
    await page.getByRole("heading", { name, level: 3 }).click();
    await expect(dialog.locator(".edit-component-tag")).toContainText(["beta", "gamma"]);
  });

  test("F17: a tag created from scratch on one component can be used by other components", async ({ page }) => {
    const tag = `shared-${uniqueId()}`;
    const card = makeCard({ term: `term-${tag}`, definition: "shared", tags: [tag] });
    await openApp(page, new MockRepository([card]));

    await createComponent(page, { name: `First ${tag}`, tags: [tag] });
    await createComponent(page, { name: `Second ${tag}`, tags: [tag] });

    await expect(componentCard(page, `First ${tag}`)).toContainText(tag);
    await expect(componentCard(page, `Second ${tag}`)).toContainText(tag);

    // The new tag is also offered when tagging cards.
    await openCustomCards(page);
    await page.getByRole("button", { name: "+ Add Card" }).click();
    await expect(page.getByRole("dialog").getByRole("button", { name: tag, exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Close popup" }).click();
    await page.getByRole("button", { name: "Back to Components Screen" }).click();

    // Both components draw from the tagged card.
    await generate(page);
    await expect(practiceTerms(page).first()).toBeVisible();
    for (const term of await practiceTerms(page).allInnerTexts()) expect(term).toBe(card.term);
  });

  test("F18: a component can be renamed", async ({ page }) => {
    await openApp(page);
    const oldName = `Before ${uniqueId()}`;
    const newName = `After ${uniqueId()}`;
    await createComponent(page, { name: oldName, tags: ["keep"] });

    await page.getByRole("heading", { name: oldName, level: 3 }).click();
    const nameInput = componentDialog(page).getByLabel("Component Name");
    await expect(nameInput).toHaveValue(oldName);
    await nameInput.fill(newName);
    await componentDialog(page).getByRole("button", { name: "Done" }).click();

    await expect(componentCard(page, newName)).toBeVisible();
    await expect(componentCard(page, newName)).toContainText("keep");
    await expect(componentCard(page, oldName)).toHaveCount(0);
    await expect(page.locator(".component")).toHaveCount(1);
  });

  test("F19: a component can be switched between Word and Grammar", async ({ page }) => {
    const tag = `switch-${uniqueId()}`;
    const card = makeCard({ term: `term-${tag}`, definition: "switch", tags: [tag] });
    await openApp(page, new MockRepository([card]));
    const name = `Switch ${tag}`;
    await createComponent(page, { name, tags: [tag], type: "word" });
    const badge = componentCard(page, name).locator(".component-type");
    await expect(badge).toHaveText("W");

    await page.getByRole("heading", { name, level: 3 }).click();
    const toggle = componentDialog(page).getByRole("switch", { name: "Switch between Word and Grammar" });
    await expect(toggle).toHaveAttribute("aria-checked", "false");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-checked", "true");
    await componentDialog(page).getByRole("button", { name: "Done" }).click();

    await expect(badge).toHaveText("G");
    await generate(page);
    await expect(page.locator(".practice-terms-box .term-type")).toHaveText(["G"]);
  });

  test("F20: the X button closes the Edit Component pop-up", async ({ page }) => {
    await openApp(page);
    const name = `Close ${uniqueId()}`;
    await createComponent(page, { name });

    await page.getByRole("heading", { name, level: 3 }).click();
    const dialog = componentDialog(page);
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Close popup" }).click();

    await expect(dialog).toBeHidden();
    await expect(page.locator(".edit-component-overlay")).toHaveCount(0);
    await expect(componentsHeading(page)).toBeVisible();
    await expect(componentCard(page, name)).toBeVisible();
  });

  test("F21: deleting a tag used by several cards warns first, and cancelling keeps it", async ({ page }) => {
    const tag = `busy-${uniqueId()}`;
    const first = makeCard({ term: `one-${tag}`, definition: "one", tags: [tag] });
    const second = makeCard({ term: `two-${tag}`, definition: "two", tags: [tag] });
    await openApp(page, new MockRepository([first, second]));
    await openCustomCards(page);

    // There is no tag-deletion control yet; this locator follows the spec's wording.
    await page.getByRole("button", { name: new RegExp(`delete (tag )?${tag}`, "i") }).click({ timeout: 5_000 });

    const warning = page.getByRole("dialog").or(page.getByRole("alertdialog")).first();
    await expect(warning).toContainText(/referenced|used by|in use/i);
    await expect(warning.getByRole("button", { name: /continue|delete|yes/i })).toBeVisible();
    await warning.getByRole("button", { name: /cancel|no|keep/i }).click();

    await expect(customCard(page, first.term)).toContainText(tag);
    await expect(customCard(page, second.term)).toContainText(tag);
  });
});
