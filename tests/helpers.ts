// Shared helpers for the Sentence Kit test suite (see testspec.pdf, Part 4).
//
// Every UI test intercepts `/api/cards` and `/api/components` with in-memory
// mock repositories, so the suite never touches server/repository/*.json and
// does not need the API server running. The mocks keep their data across page
// reloads, which is how the "sign back in" / persistence requirements are
// simulated.

import { expect, type Locator, type Page, type Route } from "@playwright/test";
import { fileURLToPath } from "node:url";
import type { CardRecord } from "../model/Card.ts";
import type { ComponentRecord } from "../model/Component.ts";

/** Absolute path of the example Anki deck used for import tests. */
export const EXAMPLE_APKG_PATH = fileURLToPath(
  new URL("../../server/repository/Japanese.apkg", import.meta.url),
);

/** Facts about EXAMPLE_APKG_PATH used to check that an import was complete. */
export const EXAMPLE_APKG = {
  /** Notes with Front/Back fields and at least one tag. */
  parsedCards: 568,
  /** Cards left after duplicate notes are merged in the app. */
  uniqueCards: 567,
  /** Distinct term + definition pairs, i.e. distinct flashcards. */
  distinctFlashcards: 566,
  tags: [
    "verb",
    "grammar",
    "expression",
    "noun",
    "adjective",
    "adverb",
    "sentence",
    "onomatopoeia",
    "game",
    "phrase",
    "suffix",
    "prefecture",
    "city",
    "geography",
    "honorific",
    "counter",
    "irregular",
  ],
} as const;

/**
 * The spec asks for "a reasonable limit" on tags per custom card without naming
 * one. Tests treat anything above this as unreasonable.
 */
export const REASONABLE_TAG_LIMIT = 20;

/** Short unique suffix so tests never collide on shared state. */
export function uniqueId(): string {
  return crypto.randomUUID().slice(0, 8);
}

/** Build a stored card record, as the server would return it. */
/** Number of distinct term + definition pairs among `records`. */
export function distinctFlashcards(records: CardRecord[]): number {
  return new Set(records.map((record) => `${record.term}\u0000${record.definition}`)).size;
}

export function makeCard(fields: Omit<CardRecord, "id" | "tags"> & { tags?: string[] }): CardRecord {
  return { id: crypto.randomUUID(), tags: [], ...fields };
}

/** Build `count` cards that all carry `tag`, with predictable terms/definitions. */
export function makeTaggedCards(tag: string, count: number): CardRecord[] {
  return Array.from({ length: count }, (_, index) =>
    makeCard({ term: `${tag}-term-${index}`, definition: `${tag}-definition-${index}`, tags: [tag] }),
  );
}

function sameCard(a: CardRecord, b: CardRecord): boolean {
  return (
    a.term === b.term &&
    a.definition === b.definition &&
    a.tags.every((tag) => b.tags.includes(tag))
  );
}

/**
 * In-memory stand-in for the repository API (server/repository/RepositoryApi.ts).
 * Mirrors its routes and duplicate handling.
 */
export class MockRepository {
  public readonly records: CardRecord[];
  public readonly requests: { method: string; path: string; body: unknown }[] = [];

  constructor(initial: CardRecord[] = []) {
    this.records = initial.map((record) => ({ ...record, tags: [...record.tags] }));
  }

  /** Start answering `/api/cards` requests made by `page`. */
  public async install(page: Page): Promise<void> {
    await page.route("**/api/cards**", (route) => this.handle(route));
  }

  public find(term: string): CardRecord | undefined {
    return this.records.find((record) => record.term === term);
  }

  public ankiRecords(): CardRecord[] {
    return this.records.filter((record) => record.ankiPackage !== undefined);
  }

  private async handle(route: Route): Promise<void> {
    const request = route.request();
    const method = request.method();
    const path = new URL(request.url()).pathname;
    const parts = path.split("/").filter(Boolean);
    const raw = request.postData();
    const body: unknown = raw ? JSON.parse(raw) : undefined;
    this.requests.push({ method, path, body });

    if (method === "GET" && parts.length === 2) {
      return route.fulfill({ json: this.records });
    }

    if (method === "POST" && parts.length === 2) {
      for (const record of body as CardRecord[]) {
        if (!this.records.some((existing) => sameCard(existing, record))) {
          this.records.push(record);
        }
      }
      return route.fulfill({ status: 201, json: { ok: true } });
    }

    if (method === "PUT" && parts.length === 3) {
      const index = this.records.findIndex((record) => record.id === decodeURIComponent(parts[2]));
      if (index !== -1) this.records[index] = body as CardRecord;
      return route.fulfill({ status: index === -1 ? 404 : 200, json: { ok: index !== -1 } });
    }

    if (method === "DELETE" && parts.length === 3) {
      const index = this.records.findIndex((record) => record.id === decodeURIComponent(parts[2]));
      if (index !== -1) this.records.splice(index, 1);
      return route.fulfill({ status: index === -1 ? 404 : 200, json: { ok: index !== -1 } });
    }

    return route.fulfill({ status: 405, json: { error: "Method not allowed" } });
  }
}

/**
 * In-memory stand-in for the `/api/components` routes
 * (server/repository/RepositoryApi.ts). Mirrors its routes and duplicate
 * handling (dedup by id, like ComponentRepository on the server).
 */
export class MockComponentRepository {
  public readonly records: ComponentRecord[];

  constructor(initial: ComponentRecord[] = []) {
    this.records = initial.map((record) => ({ ...record, tags: [...record.tags] }));
  }

  /** Start answering `/api/components` requests made by `page`. */
  public async install(page: Page): Promise<void> {
    await page.route("**/api/components**", (route) => this.handle(route));
  }

  private async handle(route: Route): Promise<void> {
    const request = route.request();
    const method = request.method();
    const path = new URL(request.url()).pathname;
    const parts = path.split("/").filter(Boolean);
    const raw = request.postData();
    const body: unknown = raw ? JSON.parse(raw) : undefined;

    if (method === "GET" && parts.length === 2) {
      return route.fulfill({ json: this.records });
    }

    if (method === "POST" && parts.length === 2) {
      for (const record of body as ComponentRecord[]) {
        if (!this.records.some((existing) => existing.id === record.id)) {
          this.records.push(record);
        }
      }
      return route.fulfill({ status: 201, json: { ok: true } });
    }

    if (method === "PUT" && parts.length === 3) {
      const index = this.records.findIndex((record) => record.id === decodeURIComponent(parts[2]));
      if (index !== -1) this.records[index] = body as ComponentRecord;
      return route.fulfill({ status: index === -1 ? 404 : 200, json: { ok: index !== -1 } });
    }

    if (method === "DELETE" && parts.length === 3) {
      const index = this.records.findIndex((record) => record.id === decodeURIComponent(parts[2]));
      if (index !== -1) this.records.splice(index, 1);
      return route.fulfill({ status: index === -1 ? 404 : 200, json: { ok: index !== -1 } });
    }

    return route.fulfill({ status: 405, json: { error: "Method not allowed" } });
  }
}

// ---------------------------------------------------------------------------
// App navigation
// ---------------------------------------------------------------------------

export const componentsHeading = (page: Page): Locator =>
  page.getByRole("heading", { name: "Components", level: 1 });

export const practiceHeading = (page: Page): Locator =>
  page.getByRole("heading", { name: "Practice", level: 1 });

export const customCardsHeading = (page: Page): Locator =>
  page.getByRole("heading", { name: "Custom Cards", level: 1 });

/** Number of cards the running app holds in its SKCollection. */
export async function appCardCount(page: Page): Promise<number> {
  return page.evaluate(async () => {
    // Same module URL as the app's own import, so this is the app's singleton.
    const modulePath = "/src/model/SKCollection.ts";
    const module = await import(/* @vite-ignore */ modulePath);
    return module.SKCollection.getInstance().getCards().length as number;
  });
}

/**
 * Open the app on the Components screen, backed by `repository`, and wait for
 * the repository's cards to be loaded.
 *
 * Note: the app currently starts on the Components screen. Once login is wired
 * up, sign in here so every non-auth test keeps starting from Components.
 */
export async function openApp(
  page: Page,
  repository = new MockRepository(),
  components = new MockComponentRepository(),
): Promise<MockRepository> {
  await repository.install(page);
  await components.install(page);
  await page.goto("/");
  await expect(componentsHeading(page)).toBeVisible();
  const expected = repository.records.length;
  await expect.poll(() => appCardCount(page)).toBeGreaterThanOrEqual(expected);
  return repository;
}

// ---------------------------------------------------------------------------
// Components screen
// ---------------------------------------------------------------------------

export interface ComponentInput {
  name: string;
  tags?: string[];
  type?: "word" | "grammar";
}

export const componentDialog = (page: Page): Locator => page.getByRole("dialog");

/** The rendered component tile with the given name. */
export function componentCard(page: Page, name: string): Locator {
  return page
    .locator(".component")
    .filter({ has: page.getByRole("heading", { name, exact: true, level: 3 }) });
}

/** Type each tag into the dialog's tag field and press Enter. */
export async function addTags(input: Locator, tags: string[]): Promise<void> {
  for (const tag of tags) {
    await input.fill(tag);
    await input.press("Enter");
  }
}

/** Fill in the Build/Edit Component popup that is currently open, then press Done. */
export async function fillComponentDialog(page: Page, { name, tags = [], type }: ComponentInput) {
  const dialog = componentDialog(page);
  await dialog.getByLabel("Component Name").fill(name);
  if (type) {
    const toggle = dialog.getByRole("switch", { name: "Switch between Word and Grammar" });
    if ((await toggle.getAttribute("aria-checked")) !== String(type === "grammar")) {
      await toggle.click();
    }
  }
  await addTags(dialog.getByLabel("Associated Tags"), tags);
  await dialog.getByRole("button", { name: "Done" }).click();
  await expect(dialog).toBeHidden();
}

export async function createComponent(page: Page, component: ComponentInput): Promise<void> {
  await page.getByRole("button", { name: "Add component" }).click();
  await fillComponentDialog(page, component);
  await expect(componentCard(page, component.name)).toBeVisible();
}

export async function setComponentQuantity(page: Page, name: string, quantity: number) {
  const card = componentCard(page, name);
  const increase = card.getByRole("button", { name: `Increase ${name} quantity` });
  const decrease = card.getByRole("button", { name: `Decrease ${name} quantity` });
  const current = async () => Number(await card.locator(".component-quantity-controls span").innerText());
  while ((await current()) < quantity) await increase.click();
  while ((await current()) > quantity) await decrease.click();
  await expect(card.locator(".component-quantity-controls span")).toHaveText(String(quantity));
}

export async function generate(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Generate", exact: true }).click();
  await expect(practiceHeading(page)).toBeVisible();
}

/**
 * Click at the centre of `target` with the real mouse, so whatever is on top at
 * that point receives the click. Used to check popups block the page beneath.
 */
export async function mouseClickAt(page: Page, target: Locator): Promise<void> {
  const box = await target.boundingBox();
  if (!box) throw new Error("Target is not rendered");
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

/** Whether the top-most element at `target`'s centre lies inside `container`. */
export async function isCoveredBy(page: Page, target: Locator, container: string): Promise<boolean> {
  const box = await target.boundingBox();
  if (!box) throw new Error("Target is not rendered");
  return page.evaluate(
    ({ x, y, selector }) => document.elementFromPoint(x, y)?.closest(selector) != null,
    { x: box.x + box.width / 2, y: box.y + box.height / 2, selector: container },
  );
}

// ---------------------------------------------------------------------------
// Custom cards
// ---------------------------------------------------------------------------

export interface CustomCardInput {
  term: string;
  definition: string;
  tags?: string[];
}

export async function openCustomCards(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Custom Cards..." }).click();
  await expect(customCardsHeading(page)).toBeVisible();
}

/** Fill in the Add/Edit Custom Card popup that is currently open, then submit it. */
export async function fillCustomCardDialog(page: Page, { term, definition, tags = [] }: CustomCardInput) {
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Target Language Term").fill(term);
  await dialog.getByLabel("English Translation").fill(definition);
  await addTags(dialog.getByLabel("Associated Tags"), tags);
  await dialog.getByRole("button", { name: /^(Done|Save Changes)$/ }).click();
  await expect(dialog).toBeHidden();
}

/** Add a custom card from the Custom Cards screen. */
export async function addCustomCard(page: Page, card: CustomCardInput): Promise<void> {
  await page.getByRole("button", { name: "+ Add Card" }).click();
  await fillCustomCardDialog(page, card);
}

/** The rendered custom card with the given term. */
export function customCard(page: Page, term: string): Locator {
  return page
    .locator(".custom-card")
    .filter({ has: page.getByRole("heading", { name: term, exact: true }) });
}

// ---------------------------------------------------------------------------
// Practice screen
// ---------------------------------------------------------------------------

/** The text currently shown on each practice term, in order. */
export const practiceTerms = (page: Page): Locator => page.locator(".practice-terms-box .term-shown");

/** Open the app with `count` tagged cards and go to Practice with `quantity` terms drawn. */
export async function openPracticeScreen(page: Page, { count = 10, quantity = 3 } = {}) {
  const tag = `practice-${uniqueId()}`;
  const cards = makeTaggedCards(tag, count);
  const repository = await openApp(page, new MockRepository(cards));
  const name = `Practice ${tag}`;
  await createComponent(page, { name, tags: [tag] });
  await setComponentQuantity(page, name, quantity);
  await generate(page);
  await expect(practiceTerms(page)).toHaveCount(Math.min(quantity, count));
  return { tag, cards, repository, componentName: name };
}

// ---------------------------------------------------------------------------
// Tutorial
// ---------------------------------------------------------------------------

export const tutorialPanel = (page: Page): Locator => page.locator(".tutorial-panel");

export const tutorialTitle = (page: Page): Locator =>
  tutorialPanel(page).getByRole("heading", { level: 2 });

/** Every tutorial mascot image currently in the DOM has finished loading with real pixels. */
export async function expectTutorialImagesLoaded(page: Page): Promise<void> {
  const images = page.locator(".tutorial-overlay img");
  await expect(images.first()).toBeVisible();
  await expect
    .poll(() =>
      images.evaluateAll((elements) =>
        elements.every((img) => (img as HTMLImageElement).complete && (img as HTMLImageElement).naturalWidth > 0),
      ),
    )
    .toBe(true);
}

export async function tutorialNext(page: Page): Promise<void> {
  await tutorialPanel(page).getByRole("button", { name: /^(Next|Finish)$/ }).click();
}

/**
 * Walk the whole tutorial from the welcome step to the end, doing the actions
 * the tutorial waits on. Returns the step titles seen, in order.
 */
export async function completeTutorial(page: Page): Promise<string[]> {
  const seen: string[] = [];
  const expectStep = async (title: string) => {
    await expect(tutorialTitle(page)).toHaveText(title);
    seen.push(title);
  };

  if (!(await tutorialPanel(page).isVisible())) {
    await page.getByRole("button", { name: "Open tutorial" }).click();
  }

  await expectStep("Hey! Welcome to Sentence Kit!");
  await tutorialNext(page);
  await expectStep("Import Your File");
  await tutorialNext(page);
  await expectStep("Add A Component");
  await page.getByRole("button", { name: "Add component" }).click();
  await expectStep("Build Your Component");
  await fillComponentDialog(page, { name: `Tutorial ${uniqueId()}` });
  await expectStep("Your Components");
  await tutorialNext(page);
  await expectStep("Custom Cards");
  await tutorialNext(page);
  await expectStep("Ready to Practice?");
  await page.getByRole("button", { name: "Generate", exact: true }).click();
  await expect(practiceHeading(page)).toBeVisible();
  await expectStep("Your Terms");
  await tutorialNext(page);
  await expectStep("Write Your Sentence");
  await tutorialNext(page);
  await expectStep("Translate and Reroll");
  await tutorialNext(page);
  await expectStep("You're All Set!");
  await tutorialNext(page);
  await expect(tutorialPanel(page)).toBeHidden();
  return seen;
}

// ---------------------------------------------------------------------------
// Login / signup / recovery
//
// These screens are not built yet (src/view/Login.tsx, ForgotPassword.tsx and
// AccountRecovery.tsx are stubs), so the locators below are written against
// the labels and button text the spec describes. Update them here, in one
// place, once the real screens exist.
// ---------------------------------------------------------------------------

export interface TestAccount {
  username: string;
  email: string;
  password: string;
}

export function newAccount(): TestAccount {
  const id = uniqueId();
  return { username: `user_${id}`, email: `user_${id}@example.com`, password: `Pass-${id}-word!` };
}

export const auth = {
  loginHeading: (page: Page) => page.getByRole("heading", { name: /log ?in|sign ?in/i }),
  signupHeading: (page: Page) => page.getByRole("heading", { name: /sign ?up|create (an )?account/i }),
  forgotPasswordHeading: (page: Page) => page.getByRole("heading", { name: /forgot password/i }),
  recoveryHeading: (page: Page) =>
    page.getByRole("heading", { name: /reset password|account recovery|new password/i }),

  username: (page: Page) => page.getByLabel(/username/i),
  email: (page: Page) => page.getByLabel(/e-?mail/i),
  password: (page: Page) => page.getByLabel(/^password$/i),
  confirmPassword: (page: Page) => page.getByLabel(/confirm password/i),
  newPassword: (page: Page) => page.getByLabel(/^new password$/i),
  confirmNewPassword: (page: Page) => page.getByLabel(/confirm (new )?password/i),

  goToSignup: (page: Page) =>
    page.getByRole("link", { name: /sign ?up|create (an )?account/i })
      .or(page.getByRole("button", { name: /^(sign ?up|create (an )?account)$/i }))
      .first(),
  submitSignup: (page: Page) => page.getByRole("button", { name: /sign ?up|create (an )?account/i }),
  submitLogin: (page: Page) => page.getByRole("button", { name: /^(log ?in|sign ?in)$/i }),
  forgotPassword: (page: Page) =>
    page.getByRole("link", { name: /forgot password/i })
      .or(page.getByRole("button", { name: /forgot password/i }))
      .first(),
  submitRecovery: (page: Page) => page.getByRole("button", { name: /send|reset|submit|recover/i }),
  logout: (page: Page) => page.getByRole("button", { name: /log ?out/i }),
};

/** From a fresh visit, go to the signup form and create `account`. */
export async function signUp(page: Page, account: TestAccount, confirmPassword = account.password) {
  await page.goto("/");
  await expect(auth.loginHeading(page)).toBeVisible();
  await auth.goToSignup(page).click();
  await expect(auth.signupHeading(page)).toBeVisible();
  await auth.username(page).fill(account.username);
  if ((await auth.email(page).count()) > 0) await auth.email(page).fill(account.email);
  await auth.password(page).fill(account.password);
  await auth.confirmPassword(page).fill(confirmPassword);
  await auth.submitSignup(page).click();
}

/** From the login page, sign in with the given credentials. */
export async function logIn(page: Page, username: string, password: string) {
  await expect(auth.loginHeading(page)).toBeVisible();
  await auth.username(page).fill(username);
  await auth.password(page).fill(password);
  await auth.submitLogin(page).click();
}

/** Assert `message` is visible and sits above `field` on the page. */
export async function expectMessageAbove(message: Locator, field: Locator): Promise<void> {
  await expect(message).toBeVisible();
  const messageBox = await message.boundingBox();
  const fieldBox = await field.boundingBox();
  expect(messageBox, "message is rendered").not.toBeNull();
  expect(fieldBox, "field is rendered").not.toBeNull();
  expect(messageBox!.y + messageBox!.height).toBeLessThanOrEqual(fieldBox!.y + 1);
}
