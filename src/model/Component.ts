// Represents a category of flashcards.

import { TypedCard, type Card } from "./Card.ts";
import type { SKCollection } from "./SKCollection.ts";

// Serializable component data used when saving and restoring components.
export interface ComponentRecord {
  id: string;
  name: string;
  tags: string[];
  type: "word" | "grammar";
  color?: string;
}

// Has a name and a list of tags, can get a random flashcard that fits that amount of flags.
export class Component {
  public name: string;
  public readonly tags: Map<string, boolean> = new Map();
  public type: "word" | "grammar";

  // Optional color picked by the user. When undefined, colorFor generates one.
  public color: string | undefined;

  // Used for editing. Should be generated when this component is created!
  public readonly id: string;

  // Pass an existing id when replacing a component (e.g. editing) so it keeps its identity.
  constructor(
    name: string,
    tags: string[],
    type: "word" | "grammar",
    id: string = crypto.randomUUID(),
    color?: string,
  ) {
    this.name = name;
    this.id = id;
    for (const i of tags) {
      this.tags.set(i, true);
    }
    this.type = type;
    this.color = color;
  }

  // Adds a tag to the list of tags.
  public addTag(a: string) {
    this.tags.set(a, true);
  }

  // Removes a tag.
  public removeTag(a: string) {
    this.tags.delete(a);
  }

  /** Restore a component while preserving the ID stored with it. */
  public static fromRecord(record: ComponentRecord): Component {
    return new Component(record.name, record.tags, record.type, record.id, record.color);
  }

  /** Create a plain serializable copy of this component for persistence. */
  public toRecord(): ComponentRecord {
    return {
      id: this.id,
      name: this.name,
      tags: [...this.tags.keys()],
      type: this.type,
      color: this.color,
    };
  }

  // Generate a flashcard from SKCollection that corresponds to the tags on this component.
  // This should return whatever a Card.
  public getRandomFlashcard(collection: SKCollection): TypedCard {
    const cards = this.getListOfFlashcards(collection);
    return cards[Math.floor(Math.random() * cards.length)];
  }

  public getListOfFlashcards(collection: SKCollection): TypedCard[] {
    const tagList: string[] = [];
    this.tags.forEach((v, k) => (v ? tagList.push(k) : null));
    const cards: Card[] = collection.deckSearch(tagList);
    const returnval : TypedCard[] = []
    for(const card of cards) {
      const typedCard = new TypedCard(card)
      typedCard.type = this.type
      typedCard.componentId = this.id
      returnval.push(typedCard)
    }
    return returnval
  }
}
