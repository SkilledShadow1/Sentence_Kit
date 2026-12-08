import { Card } from "./Card.ts";

//A user's persistent collection of Cards, whether they came from importing Anki
//data or from custom cards
export class SKCollection {
  private static readonly singleton = new SKCollection();
  private readonly cards: Card[] = [];

  private constructor() {}

  public static getInstance(): SKCollection {
    return SKCollection.singleton;
  }

  //adds inputted cards, but not before checking if they are shallow copies of existing cards
  public addCards(cards: Card[]): void {
    for (const card of cards) {
      const duplicate = this.cards.some(
        (existing) =>
          existing.term === card.term &&
          existing.definition === card.definition &&
          existing.tags.length === card.tags.length &&
          existing.tags.every((tag) => card.tags.includes(tag)),
      );

      if (!duplicate) this.cards.push(card);
    }
  }

  public getCards(): Card[] {
    return this.cards;
  }

  public getTags(): string[] {
    return [...new Set(this.cards.flatMap((card) => card.tags))];
  }

  public getTagsDetails(): string[] {
    return this.getTags().map(
      (tag) =>
        `${tag} (${this.cards.filter((card) => card.tags.includes(tag)).length})`,
    );
  }

  public deckSearch(tags: string[]): Card[] {
    return this.cards.filter((card) =>
      tags.every((t) => card.tags.includes(t)),
    );
  }

  public getCustomCards() {
    return this.cards.filter((card) => card.isCustom);
  }
}
