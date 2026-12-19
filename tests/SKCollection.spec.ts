// Unit tests for SKCollection. It is a singleton shared by every test in a
// worker, so each test uses its own unique tags and terms.

import { expect, test } from "@playwright/test";
import { Card } from "../src/model/Card.ts";
import { SKCollection } from "../src/model/SKCollection.ts";
import { uniqueId } from "./helpers.ts";

const collection = SKCollection.getInstance();

test("card insertion reports duplicates for single and batch additions", () => {
  const suffix = crypto.randomUUID();
  const card = new Card({
    term: `term-${suffix}`,
    definition: "definition",
    tags: ["tag"],
  });
  const duplicate = new Card({
    term: `term-${suffix}`,
    definition: "definition",
    tags: ["tag"],
  });
  const newCard = new Card({
    term: `other-${suffix}`,
    definition: "definition",
    tags: ["tag"],
  });

  expect(collection.addCard(card).status).toBe("added");
  expect(collection.addCards([duplicate, newCard]).map((result) => result.status))
    .toEqual(["duplicate", "added"]);
});

test("cards with the same term and definition but different tags are not duplicates", () => {
  const term = `term-${uniqueId()}`;

  expect(collection.addCard(new Card({ term, definition: "d", tags: ["a"] })).status).toBe("added");
  expect(collection.addCard(new Card({ term, definition: "d", tags: ["a", "b"] })).status).toBe("added");
  expect(collection.addCard(new Card({ term, definition: "d", tags: ["b", "a"] })).status).toBe("duplicate");
});

test("removeCard removes only the card with that ID and reports unknown IDs", () => {
  const keep = new Card({ term: `keep-${uniqueId()}`, definition: "d" });
  const remove = new Card({ term: `remove-${uniqueId()}`, definition: "d" });
  collection.addCards([keep, remove]);

  expect(collection.removeCard(remove.id)).toBe(true);
  expect(collection.removeCard(remove.id)).toBe(false);
  expect(collection.getCards().some((card) => card.id === remove.id)).toBe(false);
  expect(collection.getCards().some((card) => card.id === keep.id)).toBe(true);
});

test("deckSearch returns cards carrying any of the given tags", () => {
  const id = uniqueId();
  const noun = new Card({ term: `noun-${id}`, definition: "d", tags: [`noun-${id}`] });
  const verb = new Card({ term: `verb-${id}`, definition: "d", tags: [`verb-${id}`] });
  const both = new Card({ term: `both-${id}`, definition: "d", tags: [`noun-${id}`, `verb-${id}`] });
  const other = new Card({ term: `other-${id}`, definition: "d", tags: [`other-${id}`] });
  collection.addCards([noun, verb, both, other]);

  const ids = (cards: Card[]) => cards.map((card) => card.id).sort();
  expect(ids(collection.deckSearch([`noun-${id}`]))).toEqual(ids([noun, both]));
  expect(ids(collection.deckSearch([`noun-${id}`, `verb-${id}`]))).toEqual(ids([noun, verb, both]));
  expect(collection.deckSearch([`missing-${id}`])).toEqual([]);
  expect(collection.deckSearch([])).toEqual([]);
});

test("getTags lists each tag once and getTagsDetails counts its cards", () => {
  const tag = `counted-${uniqueId()}`;
  collection.addCards([
    new Card({ term: `a-${tag}`, definition: "d", tags: [tag] }),
    new Card({ term: `b-${tag}`, definition: "d", tags: [tag] }),
  ]);

  expect(collection.getTags().filter((existing) => existing === tag)).toHaveLength(1);
  expect(collection.getTagsDetails()).toContain(`${tag} (2)`);
});

test("getCustomCards leaves out cards imported from Anki", () => {
  const custom = new Card({ term: `custom-${uniqueId()}`, definition: "d" });
  const anki = new Card({ term: `anki-${uniqueId()}`, definition: "d", ankiPackage: "deck" });
  collection.addCards([custom, anki]);

  const customIds = collection.getCustomCards().map((card) => card.id);
  expect(customIds).toContain(custom.id);
  expect(customIds).not.toContain(anki.id);
});

test("replaceAnkiCards swaps every Anki card for the new ones and keeps custom cards", () => {
  const custom = new Card({ term: `custom-${uniqueId()}`, definition: "d" });
  const oldAnki = new Card({ term: `old-${uniqueId()}`, definition: "d", ankiPackage: "old" });
  collection.addCards([custom, oldAnki]);
  const newAnki = new Card({ term: `new-${uniqueId()}`, definition: "d", ankiPackage: "new" });

  expect(collection.replaceAnkiCards([newAnki]).map((result) => result.status)).toEqual(["added"]);

  const ids = collection.getCards().map((card) => card.id);
  expect(ids).toContain(custom.id);
  expect(ids).toContain(newAnki.id);
  expect(ids).not.toContain(oldAnki.id);
  expect(collection.getCards().filter((card) => card.ankiPackage !== undefined).map((card) => card.id))
    .toEqual([newAnki.id]);
});
