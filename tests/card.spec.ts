// Unit tests for the Card model: input cleanup, the custom-card tag limit, and
// conversion to and from stored records.

import { expect, test } from "@playwright/test";
import { Card, MAX_CARD_TAGS } from "../src/model/Card.ts";

const tagsOf = (count: number) => Array.from({ length: count }, (_, index) => `tag-${index}`);

test.describe("Unit: Card input cleanup", () => {
  test("term and definition are trimmed", () => {
    const card = new Card({ term: "  perro  ", definition: "\tdog\n" });

    expect(card.term).toBe("perro");
    expect(card.definition).toBe("dog");
  });

  test("a blank term or definition is rejected", () => {
    expect(() => new Card({ term: "   ", definition: "dog" })).toThrow(/term/);
    expect(() => new Card({ term: "perro", definition: "" })).toThrow(/definition/);
  });

  test("tags are trimmed, and empty or repeated tags are dropped", () => {
    const card = new Card({
      term: "perro",
      definition: "dog",
      tags: [" noun ", "noun", "", "   ", "animal", "animal "],
    });

    expect(card.tags).toEqual(["noun", "animal"]);
  });

  test("Anki HTML leftovers are stripped from term, definition and tags", () => {
    const card = new Card({
      term: "<div>食べる</div>",
      definition: "to eat<br>&nbsp;",
      tags: ["<div>verb</div>"],
    });

    expect(card.term).toBe("食べる");
    expect(card.definition).toBe("to eat");
    expect(card.tags).toEqual(["verb"]);
  });

  test("a card keeps its own copy of the tags it was given", () => {
    const tags = ["noun"];
    const card = new Card({ term: "perro", definition: "dog", tags });
    tags.push("changed later");

    expect(card.tags).toEqual(["noun"]);
  });
});

test.describe("Unit: Card tag limit (F14)", () => {
  test(`a custom card accepts exactly ${MAX_CARD_TAGS} tags`, () => {
    const card = new Card({ term: "many", definition: "tags", tags: tagsOf(MAX_CARD_TAGS) });

    expect(card.tags).toHaveLength(MAX_CARD_TAGS);
  });

  test(`a custom card with ${MAX_CARD_TAGS + 1} tags is rejected`, () => {
    expect(() => new Card({ term: "many", definition: "tags", tags: tagsOf(MAX_CARD_TAGS + 1) })).toThrow(
      /more than/,
    );
  });

  test("the limit counts tags after duplicates are removed", () => {
    const repeated = [...tagsOf(MAX_CARD_TAGS), ...tagsOf(MAX_CARD_TAGS)];

    expect(new Card({ term: "many", definition: "tags", tags: repeated }).tags).toHaveLength(MAX_CARD_TAGS);
  });

  test("cards imported from Anki are not limited", () => {
    const card = new Card({
      term: "many",
      definition: "tags",
      tags: tagsOf(MAX_CARD_TAGS + 10),
      ankiPackage: "deck",
    });

    expect(card.tags).toHaveLength(MAX_CARD_TAGS + 10);
  });
});

test.describe("Unit: Card records", () => {
  test("every new card gets its own ID", () => {
    const first = new Card({ term: "perro", definition: "dog" });
    const second = new Card({ term: "perro", definition: "dog" });

    expect(first.id).not.toBe(second.id);
  });

  test("a card survives a round trip through its stored record", () => {
    const card = new Card({ term: "perro", definition: "dog", tags: ["noun"], ankiPackage: "deck" });

    const restored = Card.fromRecord(card.toRecord());

    expect(restored.toRecord()).toEqual(card.toRecord());
  });

  test("a stored record without an ID is rejected", () => {
    expect(() => Card.fromRecord({ id: " ", term: "perro", definition: "dog", tags: [] })).toThrow(/ID/);
  });

  test("changing a record's tags does not change the card", () => {
    const card = new Card({ term: "perro", definition: "dog", tags: ["noun"] });

    card.toRecord().tags.push("changed");

    expect(card.tags).toEqual(["noun"]);
  });

  test("Anki notes with empty fields get placeholder text", () => {
    const card = Card.fromAKPGCard({ fields: ["", ""], tags: ["noun"] } as never, "deck");

    expect(card.term).toBe("Placeholder");
    expect(card.definition).toBe("Placeholder");
    expect(card.ankiPackage).toBe("deck");
  });

  test("Equals compares term, definition and tags, not ID", () => {
    const card = new Card({ term: "perro", definition: "dog", tags: ["noun", "animal"] });

    expect(card.Equals(new Card({ term: "perro", definition: "dog", tags: ["animal", "noun"] }))).toBe(true);
    expect(card.Equals(new Card({ term: "perro", definition: "hound", tags: ["noun", "animal"] }))).toBe(false);
    expect(card.Equals(new Card({ term: "perro", definition: "dog", tags: ["noun"] }))).toBe(false);
  });
});
