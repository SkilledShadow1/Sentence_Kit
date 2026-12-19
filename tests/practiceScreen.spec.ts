// testspec.pdf — Practice Screen (F30–F34)

import { expect, test, type Page } from "@playwright/test";
import { Card } from "../src/model/Card.ts";
import { Component } from "../src/model/Component.ts";
import { SKCollection } from "../src/model/SKCollection.ts";
import {
  completeTutorial,
  componentCard,
  componentsHeading,
  createComponent,
  expectTutorialImagesLoaded,
  generate,
  openApp,
  openPracticeScreen,
  openTutorial,
  practiceHeading,
  practiceTerms,
  tutorialNext,
  tutorialPanel,
  tutorialTitle,
  uniqueId,
} from "./helpers.ts";

const PRACTICE_STEPS = ["Your Terms", "Write Your Sentence", "Translate and Reroll", "You're All Set!"];

const shownTerms = (page: Page) => practiceTerms(page).allInnerTexts();

test.describe("Unit: drawing practice terms", () => {
  test("F31: drawing again from a component re-randomizes the cards", () => {
    const collection = SKCollection.getInstance();
    const tag = `random-${uniqueId()}`;
    collection.addCards(
      Array.from({ length: 20 }, (_, index) => new Card({ term: `${tag}-${index}`, definition: "x", tags: [tag] })),
    );
    const component = new Component("Random", [tag], "word");

    const draws = new Set(Array.from({ length: 50 }, () => component.getRandomFlashcard(collection).term));

    expect(draws.size).toBeGreaterThan(1);
    for (const term of draws) expect(term.startsWith(tag)).toBe(true);
  });

  test("F32/F33: each drawn card carries the English translation to show", () => {
    const collection = SKCollection.getInstance();
    const tag = `translate-${uniqueId()}`;
    collection.addCard(new Card({ term: `perro-${tag}`, definition: "dog", tags: [tag] }));

    const [card] = new Component("Translate", [tag], "word").getListOfFlashcards(collection);

    expect(card.term).toBe(`perro-${tag}`);
    expect(card.definition).toBe("dog");
  });

  test("a component whose tags match no cards draws nothing", () => {
    const component = new Component("Empty", [`missing-${uniqueId()}`], "word");

    expect(component.getListOfFlashcards(SKCollection.getInstance())).toEqual([]);
  });

  test("drawn cards are labelled with the component's type and ID", () => {
    const collection = SKCollection.getInstance();
    const tag = `typed-${uniqueId()}`;
    collection.addCard(new Card({ term: `term-${tag}`, definition: "x", tags: [tag] }));
    const component = new Component("Typed", [tag], "grammar");

    const [card] = component.getListOfFlashcards(collection);

    expect(card.type).toBe("grammar");
    expect(card.componentId).toBe(component.id);
  });
});

test.describe("Practice screen edge cases", () => {
  test("asking for more terms than a component has cards shows each card once", async ({ page }) => {
    const { cards } = await openPracticeScreen(page, { count: 2, quantity: 5 });

    const shown = await shownTerms(page);
    expect(shown.sort()).toEqual(cards.map((card) => card.term).sort());
  });

  test("a component whose tags match no cards generates an empty practice screen", async ({ page }) => {
    const errors: Error[] = [];
    page.on("pageerror", (error) => errors.push(error));
    await openApp(page);
    await createComponent(page, { name: `Empty ${uniqueId()}`, tags: [`missing-${uniqueId()}`] });

    await generate(page);

    await expect(practiceTerms(page)).toHaveCount(0);
    await page.getByRole("button", { name: "Reroll" }).click();
    await expect(practiceTerms(page)).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});

test.describe("Practice screen", () => {
  test("F30: the practice tutorial is not shown until the tutorial button is pressed", async ({ page }) => {
    await openApp(page);
    const tag = `tutorial-${uniqueId()}`;
    await createComponent(page, { name: `Tutorial ${tag}`, tags: [tag] });

    await generate(page);
    await expect(tutorialPanel(page)).toBeHidden();

    await openTutorial(page);
    await expect(tutorialTitle(page)).toHaveText("Your Terms");
  });

  test("F30: an account that has finished the tutorial is not shown it again", async ({ page }) => {
    await openApp(page);
    await completeTutorial(page);
    await page.locator("button.back-arrow").click();
    await expect(componentsHeading(page)).toBeVisible();

    await generate(page);

    await expect(tutorialPanel(page)).toBeHidden();
  });

  test("F30: the practice tutorial shows its images and text in order and can be completed", async ({ page }) => {
    await openPracticeScreen(page);

    await openTutorial(page);

    for (const [index, title] of PRACTICE_STEPS.entries()) {
      await expect(tutorialTitle(page)).toHaveText(title);
      await expect(tutorialPanel(page).locator(".tutorial-text p").nth(1)).not.toBeEmpty();
      const isLast = index === PRACTICE_STEPS.length - 1;
      await expect(
        page.getByAltText(isLast ? "Sentence Kit parrot mascot" : "Sentence Kit parrot pointing to the feature"),
      ).toBeVisible();
      await expectTutorialImagesLoaded(page);
      await tutorialNext(page);
    }

    await expect(tutorialPanel(page)).toBeHidden();
    await expect(practiceHeading(page)).toBeVisible();
  });

  test("F31: Reroll re-randomizes the practice words", async ({ page }) => {
    const { cards } = await openPracticeScreen(page, { count: 30, quantity: 3 });
    const pool = cards.map((card) => card.term);
    const first = await shownTerms(page);

    let next = first;
    for (let attempt = 0; attempt < 10 && next.join() === first.join(); attempt++) {
      await page.getByRole("button", { name: "Reroll" }).click();
      await expect(practiceTerms(page)).toHaveCount(3);
      next = await shownTerms(page);
    }

    expect(next.join(), "terms changed after rerolling").not.toBe(first.join());
    expect(new Set(next).size).toBe(3);
    for (const term of next) expect(pool).toContain(term);
  });

  test("F32: Translate all turns every practice word into its English equivalent", async ({ page }) => {
    const { cards } = await openPracticeScreen(page, { count: 5, quantity: 3 });
    const before = await shownTerms(page);
    const englishFor = new Map(cards.map((card) => [card.term, card.definition]));

    await page.getByRole("button", { name: /translate (all|terms)/i }).click();

    await expect(practiceTerms(page)).toHaveText(before.map((term) => englishFor.get(term)!));
    await expect(page.locator(".practice-terms-box .translated")).toHaveText(before.map(() => "translated"));
  });

  test("F33: translating a selected word turns only that word into English", async ({ page }) => {
    const { cards } = await openPracticeScreen(page, { count: 5, quantity: 3 });
    const before = await shownTerms(page);
    const englishFor = new Map(cards.map((card) => [card.term, card.definition]));

    await page.locator(".practice-terms-box .term").nth(1).getByRole("button").click();

    await expect(practiceTerms(page)).toHaveText([before[0], englishFor.get(before[1])!, before[2]]);
  });

  test("F34: the back arrow returns to the Components screen", async ({ page }) => {
    const { componentName } = await openPracticeScreen(page);

    await page.locator("button.back-arrow").click();

    await expect(componentsHeading(page)).toBeVisible();
    await expect(practiceHeading(page)).toBeHidden();
    // The user's components are still there.
    await expect(componentCard(page, componentName)).toBeVisible();
  });
});
