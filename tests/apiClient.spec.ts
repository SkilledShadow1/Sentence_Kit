// Unit tests for the browser's API client (src/repository/AnkiApiClient.ts),
// run against a stubbed fetch, plus a UI check that the app keeps working when
// the data server fails.

import { expect, test } from "@playwright/test";
import { Card } from "../src/model/Card.ts";
import { Component } from "../src/model/Component.ts";
import { AnkiApiClient, ComponentApiClient } from "../src/repository/AnkiApiClient.ts";
import {
  componentCard,
  componentsHeading,
  createComponent,
  generate,
  practiceTerms,
  uniqueId,
} from "./helpers.ts";

type Call = { url: string; method: string; body: unknown };

let calls: Call[];
let reply: () => Response;
const realFetch = globalThis.fetch;

test.beforeEach(() => {
  calls = [];
  reply = () => Response.json({ ok: true });
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    calls.push({
      url,
      method: init?.method ?? "GET",
      body: init?.body ? JSON.parse(init.body as string) : undefined,
    });
    return reply();
  }) as typeof fetch;
});

test.afterEach(() => {
  globalThis.fetch = realFetch;
});

test.describe("Unit: API client", () => {
  test("getCards turns stored records into cards that keep their IDs", async () => {
    const card = new Card({ term: "perro", definition: "dog", tags: ["noun"] });
    reply = () => Response.json([card.toRecord()]);

    const cards = await AnkiApiClient.getCards();

    expect(calls).toEqual([{ url: "/api/cards", method: "GET", body: undefined }]);
    expect(cards).toHaveLength(1);
    expect(cards[0]).toBeInstanceOf(Card);
    expect(cards[0].toRecord()).toEqual(card.toRecord());
  });

  test("addCards posts every card as a record, and posts nothing for an empty list", async () => {
    const cards = [new Card({ term: "perro", definition: "dog" }), new Card({ term: "gato", definition: "cat" })];

    await AnkiApiClient.addCards([]);
    expect(calls).toEqual([]);

    await AnkiApiClient.addCards(cards);
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe("/api/cards");
    expect(calls[0].method).toBe("POST");
    expect((calls[0].body as { id: string }[]).map((record) => record.id)).toEqual(cards.map((card) => card.id));
  });

  test("update and delete address the record by its URL-encoded ID", async () => {
    const card = Card.fromRecord({ id: "a/b c", term: "perro", definition: "dog", tags: [] });

    await AnkiApiClient.updateCard(card);
    await AnkiApiClient.deleteCard(card.id);

    expect(calls.map(({ url, method }) => `${method} ${url}`)).toEqual([
      "PUT /api/cards/a%2Fb%20c",
      "DELETE /api/cards/a%2Fb%20c",
    ]);
    expect(calls[0].body).toMatchObject({ id: "a/b c", term: "perro" });
  });

  test("components go to /api/components and keep their name, tags, type and ID", async () => {
    const component = new Component("Verbs", ["verb"], "grammar");
    reply = () => Response.json([component.toRecord()]);

    await ComponentApiClient.addComponent(component);
    const [read] = await ComponentApiClient.getComponents();

    expect(calls.map(({ url, method }) => `${method} ${url}`)).toEqual([
      "POST /api/components",
      "GET /api/components",
    ]);
    expect(calls[0].body).toEqual([component.toRecord()]);
    expect(read.toRecord()).toEqual(component.toRecord());
  });

  test("a failed request throws an error naming the status", async () => {
    reply = () => new Response("database offline", { status: 500 });

    await expect(AnkiApiClient.getCards()).rejects.toThrow(/500.*database offline/);
    await expect(ComponentApiClient.deleteComponent("missing")).rejects.toThrow(/500/);
  });
});

test.describe("Data server failing", () => {
  test("the app still opens and the core loop works when every API call fails", async ({ page }) => {
    const errors: Error[] = [];
    page.on("pageerror", (error) => errors.push(error));
    await page.route("**/api/**", (route) => route.fulfill({ status: 500, body: "server down" }));

    await page.goto("/");
    await expect(componentsHeading(page)).toBeVisible();

    const name = `Offline ${uniqueId()}`;
    await createComponent(page, { name, tags: ["none"] });
    await expect(componentCard(page, name)).toBeVisible();
    await generate(page);
    await expect(practiceTerms(page)).toHaveCount(0);

    expect(errors, "no uncaught errors in the page").toEqual([]);
  });
});
