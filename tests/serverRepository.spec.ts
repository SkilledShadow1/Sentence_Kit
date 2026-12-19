// Unit tests for the data server's storage and routing (server/repository).
// The UI tests replace the server with mocks, so these are the only tests that
// run the real server code. Each test stores into its own temporary file, so
// server/repository/*.json is never touched.

import { expect, test } from "@playwright/test";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";
import { Card, type CardRecord } from "../src/model/Card.ts";
import { Component, type ComponentRecord } from "../src/model/Component.ts";
import { FileRepository } from "../server/repository/FileRepository.ts";
import { handleComponentRequest, handleRepositoryRequest } from "../server/repository/RepositoryApi.ts";

let folder: string;

test.beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), "sentence-kit-test-"));
});

test.afterEach(() => {
  rmSync(folder, { recursive: true, force: true });
});

// Configured the same way as the real repositories in server/repository/Repository.ts.
function cardRepository(file = join(folder, "cards.json")) {
  return new FileRepository<CardRecord, Card>(
    file,
    (record) => Card.fromRecord(record),
    (card) => card.toRecord(),
    (a, b) => a.Equals(b),
  );
}

function componentRepository(file = join(folder, "components.json")) {
  return new FileRepository<ComponentRecord, Component>(
    file,
    (record) => Component.fromRecord(record),
    (component) => component.toRecord(),
    (a, b) => a.id === b.id,
  );
}

const stored = (file: string) => JSON.parse(readFileSync(file, "utf-8")) as { id: string }[];

test.describe("Unit: server card storage", () => {
  test("a missing storage file is created empty", async () => {
    const file = join(folder, "new.json");

    expect(await cardRepository(file).readAll()).toEqual([]);
    expect(existsSync(file)).toBe(true);
    expect(stored(file)).toEqual([]);
  });

  test("added cards are written to the file and read back with their IDs", async () => {
    const file = join(folder, "cards.json");
    const card = new Card({ term: "perro", definition: "dog", tags: ["noun"] });

    expect(await cardRepository(file).addOne(card)).toBe(true);

    expect(stored(file).map((record) => record.id)).toEqual([card.id]);
    const [read] = await cardRepository(file).readAll();
    expect(read.toRecord()).toEqual(card.toRecord());
  });

  test("a card equal to a stored one is not added again", async () => {
    const repository = cardRepository();
    await repository.addOne(new Card({ term: "perro", definition: "dog", tags: ["noun"] }));

    expect(await repository.addOne(new Card({ term: "perro", definition: "dog", tags: ["noun"] }))).toBe(false);
    expect(await repository.readAll()).toHaveLength(1);
  });

  test("addMany adds only the cards not stored yet and returns them", async () => {
    const repository = cardRepository();
    const existing = new Card({ term: "perro", definition: "dog" });
    await repository.addOne(existing);
    const copy = new Card({ term: "perro", definition: "dog" });
    const fresh = new Card({ term: "gato", definition: "cat" });

    const added = await repository.addMany([copy, fresh]);

    expect(added.map((card) => card.id)).toEqual([fresh.id]);
    expect((await repository.readAll()).map((card) => card.term).sort()).toEqual(["gato", "perro"]);
  });

  test("update replaces the card with the same ID and reports unknown IDs", async () => {
    const repository = cardRepository();
    const card = new Card({ term: "perro", definition: "dog" });
    await repository.addOne(card);

    const edited = Card.fromRecord({ ...card.toRecord(), definition: "hound" });
    expect(await repository.update(edited)).toBe(true);
    expect((await repository.readAll())[0].definition).toBe("hound");

    expect(await repository.update(new Card({ term: "nuevo", definition: "new" }))).toBe(false);
    expect(await repository.readAll()).toHaveLength(1);
  });

  test("delete removes the card with that ID and reports unknown IDs", async () => {
    const repository = cardRepository();
    const keep = new Card({ term: "perro", definition: "dog" });
    const remove = new Card({ term: "gato", definition: "cat" });
    await repository.addMany([keep, remove]);

    expect(await repository.delete(remove.id)).toBe(true);
    expect(await repository.delete(remove.id)).toBe(false);
    expect((await repository.readAll()).map((card) => card.id)).toEqual([keep.id]);
  });

  test("many writes at once are all kept", async () => {
    const repository = cardRepository();
    const cards = Array.from({ length: 25 }, (_, index) => new Card({ term: `term-${index}`, definition: "d" }));

    const results = await Promise.all(cards.map((card) => repository.addOne(card)));

    expect(results.every(Boolean)).toBe(true);
    expect(await repository.readAll()).toHaveLength(cards.length);
  });
});

test.describe("Unit: server component storage", () => {
  test("components are stored by ID, so equal names are still separate components", async () => {
    const repository = componentRepository();
    const first = new Component("Noun", ["noun"], "word");
    const second = new Component("Noun", ["noun"], "word");

    await repository.addMany([first, second]);
    expect(await repository.addOne(first)).toBe(false);

    const read = await repository.readAll();
    expect(read.map((component) => component.id).sort()).toEqual([first.id, second.id].sort());
  });

  test("a component's name, tags, type and color survive storage", async () => {
    const repository = componentRepository();
    const component = new Component("Verbs", ["verb", "irregular"], "grammar", undefined, "#ffcc00");

    await repository.addOne(component);

    expect((await repository.readAll())[0].toRecord()).toEqual(component.toRecord());
  });
});

/** A minimal stand-in for Node's request and response objects. */
function fakeRequest(method: string, url: string): IncomingMessage {
  return Object.assign(Readable.from([]), { method, url }) as unknown as IncomingMessage;
}

function fakeResponse() {
  const response = { status: 0, body: "" };
  const res = {
    writeHead(status: number) {
      response.status = status;
      return res;
    },
    end(body: string) {
      response.body = body;
    },
  };
  return { response, res: res as unknown as ServerResponse };
}

test.describe("Unit: server request routing", () => {
  test("requests outside /api/cards and /api/components are left for other handlers", async () => {
    const { response, res } = fakeResponse();

    expect(await handleRepositoryRequest(fakeRequest("GET", "/api/other"), res)).toBe(false);
    expect(await handleComponentRequest(fakeRequest("GET", "/api/cards"), res)).toBe(false);
    expect(await handleRepositoryRequest(fakeRequest("GET", "/"), res)).toBe(false);
    expect(response.status).toBe(0);
  });

  for (const [name, handler, path] of [
    ["cards", handleRepositoryRequest, "/api/cards"],
    ["components", handleComponentRequest, "/api/components"],
  ] as const) {
    test(`unsupported methods on /api/${name} get a 405`, async () => {
      for (const [method, url] of [
        ["PATCH", path],
        ["GET", `${path}/some-id/extra`],
        ["DELETE", path],
      ]) {
        const { response, res } = fakeResponse();

        expect(await handler(fakeRequest(method, url), res)).toBe(true);
        expect(response.status, `${method} ${url}`).toBe(405);
        expect(JSON.parse(response.body)).toEqual({ error: "Method not allowed" });
      }
    });
  }
});
