// Node-only persistence for repository.json. Never import this from browser code.
import { readFileSync } from "node:fs";
import { Card, type CardRecord } from "../../src/model/Card.ts";
import { Component, type ComponentRecord } from "../../src/model/Component.ts";
import { SKCollection } from "../../src/model/SKCollection.ts";
import { FileRepository } from "./FileRepository.ts";

type StoredCardRecord = CardRecord & { id: string; _id?: string };

export const REPOSITORY_NAME: string = "repository.json";
export const REPOSITORY_PATH: string = `./server/repository/${REPOSITORY_NAME}`;

export const COMPONENT_REPOSITORY_NAME: string = "repositoryComponents.json";
export const COMPONENT_REPOSITORY_PATH: string = `./server/repository/${COMPONENT_REPOSITORY_NAME}`;

function recordToCard(record: StoredCardRecord): Card {
  return Card.fromRecord({ ...record, id: record.id ?? record._id ?? crypto.randomUUID() });
}

const cardRepository = new FileRepository<StoredCardRecord, Card>(
  REPOSITORY_PATH,
  recordToCard,
  (card) => card.toRecord(),
  (a, b) => a.Equals(b),
);

export class CardRepository {
  public static async readJSONData(path: string): Promise<void> {
    const rawData = readFileSync(path, "utf-8");
    const records = JSON.parse(rawData) as StoredCardRecord[];
    SKCollection.getInstance().addCards(records.map(recordToCard));
  }

  public static async readFromRepository(): Promise<Card[]> {
    return cardRepository.readAll();
  }

  public static async addToRepository(card: Card): Promise<void> {
    const added = await cardRepository.addOne(card);
    if (!added) {
      console.log(`Card with term "${card.term}" already exists in the repository.`);
      return;
    }
    SKCollection.getInstance().addCard(card);
  }

  public static async addMutlipleToRepository(cards: Card[]): Promise<void> {
    const newCards = await cardRepository.addMany(cards);
    console.log(`Adding ${newCards.length} new cards to the repository.`);
    SKCollection.getInstance().addCards(newCards);
  }

  public static async removeFromRepository(cardID: string): Promise<boolean> {
    return cardRepository.delete(cardID);
  }

  public static async updateCardInRepository(card: Card): Promise<boolean> {
    return cardRepository.update(card);
  }
}

const componentRepository = new FileRepository<ComponentRecord, Component>(
  COMPONENT_REPOSITORY_PATH,
  (record) => Component.fromRecord(record),
  (component) => component.toRecord(),
  (a, b) => a.id === b.id,
);

export class ComponentRepository {
  public static async readFromRepository(): Promise<Component[]> {
    return componentRepository.readAll();
  }

  public static async addToRepository(component: Component): Promise<boolean> {
    return componentRepository.addOne(component);
  }

  public static async addMutlipleToRepository(components: Component[]): Promise<Component[]> {
    return componentRepository.addMany(components);
  }

  public static async removeFromRepository(componentID: string): Promise<boolean> {
    return componentRepository.delete(componentID);
  }

  public static async updateComponentInRepository(component: Component): Promise<boolean> {
    return componentRepository.update(component);
  }
}
