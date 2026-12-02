import type { CollectionNote, DeckRow } from "ankipack";
import { Collection } from "ankipack";
import { Card } from "./Card.ts";

export class AnkiDeck {
  private readonly deck: DeckRow;
  private readonly notes: CollectionNote[];
  private readonly cards: Card[];
  private readonly deckName: string;

  constructor(col: Collection, deck: DeckRow) {
    this.deck = deck;
    this.deckName = deck.name.replaceAll("\x1f", "::");
    this.notes = col.notes({ deck: this.deckName });
    this.cards = this.notes.map((note) => Card.fromAKPGCard(note));
  }

  public getDeck(): DeckRow {
    return this.deck;
  }

  public getName(): string {
    return this.deckName;
  }

  public getNotes(): CollectionNote[] {
    return this.notes;
  }

  public getCards(): Card[] {
    return this.cards;
  }

  public getTags(): string[] {
    return [...new Set(this.cards.flatMap((card) => card.tags))];
  }
}
