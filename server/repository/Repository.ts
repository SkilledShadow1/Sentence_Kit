// Node-only persistence for repository.json. Never import this from browser code.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { Card, type CardRecord } from "../../src/model/Card.ts";
import { SKCollection } from "../../src/model/SKCollection.ts";

type StoredCardRecord = CardRecord & { _id?: string };

export const REPOSITORY_NAME: string = "repository.json";
export const REPOSITORY_PATH: string = `./server/repository/${REPOSITORY_NAME}`;

export class Repository {
  private static toCards(records: StoredCardRecord[]): Card[] {
    return records.map((record) =>
      Card.fromRecord({ ...record, id: record.id ?? record._id ?? crypto.randomUUID() }),
    );
  }

  private static writeRepository(cards: Card[]): void {
    const records = cards.map((card) => card.toRecord());
    writeFileSync(REPOSITORY_PATH, JSON.stringify(records, null, 2), "utf-8");
  }

  public static async readJSONData(path: string): Promise<void> {
    const rawData = readFileSync(path, "utf-8");
    const cards = Repository.toCards(JSON.parse(rawData) as StoredCardRecord[]);
    SKCollection.getInstance().addCards(cards);
  }

  public static async readCardsFromRepository(): Promise<Card[]> {
    if (!existsSync(REPOSITORY_PATH)) writeFileSync(REPOSITORY_PATH, "[]", "utf-8");

    const rawData = readFileSync(REPOSITORY_PATH, "utf-8");
    return Repository.toCards(JSON.parse(rawData) as StoredCardRecord[]);
  }

  public static async addCardsToRepository(cards: Card[]): Promise<void> {
    const currentCards = await this.readCardsFromRepository();
    const newCards = cards.filter(
      (card) => !currentCards.some((existing) => existing.Equals(card)),
    );
    console.log(`Adding ${newCards.length} new cards to the repository.`);
    currentCards.push(...newCards);
    Repository.writeRepository(currentCards);

    SKCollection.getInstance().addCards(newCards);
  }

  public static async addCardToRepository(card: Card): Promise<void> {
    if (!existsSync(REPOSITORY_PATH)) writeFileSync(REPOSITORY_PATH, "[]", "utf-8");

    const cards = await this.readCardsFromRepository();
    if (cards.some((existing) => existing.Equals(card))) {
      console.log(`Card with term "${card.term}" already exists in the repository.`);
      return;
    }
    cards.push(card);
    Repository.writeRepository(cards);

    SKCollection.getInstance().addCard(card);
  }

  public static async deleteCardFromRepository(cardID: string): Promise<boolean> {
    const cards = await this.readCardsFromRepository();
    const cardIndex = cards.findIndex((c) => c.id === cardID);
    if (cardIndex === -1) return false;
    cards.splice(cardIndex, 1);

    Repository.writeRepository(cards);
    return true;
  }

  public static async updateCardInRepository(card: Card): Promise<boolean> {
    const cards = await this.readCardsFromRepository();
    const cardIndex = cards.findIndex((c) => c.id === card.id);
    if (cardIndex === -1) return false;
    cards[cardIndex] = card;

    Repository.writeRepository(cards);
    return true;
  }
}
