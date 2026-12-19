import { Card } from "./Card.ts";

export type AddCardResult = { status: "added"; card: Card } | { status: "duplicate"; card: Card };

//A user's persistent collection of Cards, whether they came from importing Anki
//data or from custom cards
export class SKCollection {
  private static readonly singleton = new SKCollection();
  private readonly cards: Card[] = [];

  private constructor() {}

  public static getInstance(): SKCollection {
    return SKCollection.singleton;
  }

  public addCard(card: Card): AddCardResult {
    const duplicate = this.cards.some(
      (existing) =>
        existing.term === card.term &&
        existing.definition === card.definition &&
        existing.tags.length === card.tags.length &&
        existing.tags.every((tag) => card.tags.includes(tag)),
    );

    if (duplicate) return { status: "duplicate", card };

    this.cards.unshift(card);
    return { status: "added", card };
  }

  // Removes the card with the given ID. Returns false if no such card exists.
  public removeCard(id: string): boolean {
    const index = this.cards.findIndex((card) => card.id === id);
    if (index === -1) return false;
    this.cards.splice(index, 1);
    return true;
  }

  // Adds each card and returns a result for each input card.
  public addCards(cards: Card[]): AddCardResult[] {
    return cards.map((card) => this.addCard(card));
  }

  // Replaces every card that came from an Anki package with `cards`, keeping
  // custom cards. Returns a result for each new card, like addCards.
  public replaceAnkiCards(cards: Card[]): AddCardResult[] {
    this.cards.splice(0, this.cards.length, ...this.getCustomCards());
    return this.addCards(cards);
  }

  public getCards(): Card[] {
    return this.cards;
  }

  public getTags(): string[] {
    return [...new Set(this.cards.flatMap((card) => card.tags))];
  }

  public getTagsDetails(): string[] {
    return this.getTags().map(
      (tag) => `${tag} (${this.cards.filter((card) => card.tags.includes(tag)).length})`,
    );
  }

  public deckSearch(tags: string[]): Card[] {
    return this.cards.filter((card) => tags.some((t) => card.tags.includes(t)));
  }

  public getCustomCards() {
    return this.cards.filter((card) => card.ankiPackage === undefined);
  }
}
