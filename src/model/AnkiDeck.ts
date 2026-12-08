import type { CollectionNote, DeckRow } from "ankipack";
import { Collection } from "ankipack";
import { Card, JapaneseCard } from "./Card.ts";

export type AnkiDeckLanguage = "Default" | "English" | "Japanese";

export class AnkiDeck {
  private readonly deck: DeckRow;
  private readonly notes: CollectionNote[];
  private readonly cards: Card[];
  private readonly deckName: string;
  private readonly language: AnkiDeckLanguage;

  constructor(col: Collection, deck: DeckRow, language?: AnkiDeckLanguage) {
    this.deck = deck;
    this.deckName = deck.name.replaceAll("\x1f", "::");
    this.notes = col.notes({ deck: this.deckName });
    this.language = language ?? "Default";

    switch (this.language) {
      case "Default":
        this.cards = this.notes.map((note) => Card.fromAKPGCard(note));
        break;
      case "English":
        this.cards = this.notes.map((note) => Card.fromAKPGCard(note));
        break;
      case "Japanese":
        this.cards = this.notes.map((note) => JapaneseCard.fromAKPGCard(note));
        break;
    }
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

  public getLanguage(): AnkiDeckLanguage {
    return this.language;
  }

  public deckSearch(tags : string[]) : Card[] {
    return this.cards.filter((card) => tags.every((t) => card.tags.includes(t)));
  }
}
