import { expect, test } from "@playwright/test";
import { Card } from "../src/model/Card.ts";
import { SKCollection } from "../src/model/SKCollection.ts";

test("card insertion reports duplicates for single and batch additions", () => {
  const collection = SKCollection.getInstance();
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
