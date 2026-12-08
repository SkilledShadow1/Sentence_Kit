// Represents a category of flashcards.

import type { Card } from "./Card";
import type { SKCollection } from "./SKCollection";

// Has a name and a list of tags, can get a random flashcard that fits that amount of flags.
export class Component {
  public name: string;
  public readonly tags: Map<string, boolean> = new Map();
  public type: "Word" | "Grammar";

  // Used for editing. Should be generated when this component is created!
  public readonly id: string;

  constructor(name: string, tags: string[], type: "Word" | "Grammar") {
    this.name = name;
    this.id = crypto.randomUUID();
    for (const i of tags) {
      this.tags.set(i, true);
    }
    this.type = type;
  }

  // Adds a tag to the list of tags.
  public addTag(a: string) {
    this.tags.set(a, true);
  }

  // Removes a tag.
  public removeTag(a: string) {
    this.tags.delete(a);
  }

  // Generate a flashcard from SKCollection that corresponds to the tags on this component.
  // This should return whatever a Card.
  public getRandomFlashcard(collection: SKCollection): Card {
    const cards = this.getListOfFlashcards(collection);
    return cards[Math.floor(Math.random() * cards.length)];
  }

  public getListOfFlashcards(collection: SKCollection): Card[] {
    const tagList: string[] = [];
    this.tags.forEach((v, k) => (v ? tagList.push(k) : null));
    return collection.deckSearch(tagList);
  }
}
