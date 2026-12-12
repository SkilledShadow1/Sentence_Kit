// FILE IS FOR TESTING PURPOSES ONLY

import { Collection } from "ankipack";
import { readFileSync, writeFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import initSqlJs from "sql.js";
import type { Card } from "../model/Card";
import type { SKCollection } from "../model/SKCollection";
import { AnkiFileReader } from "../repository/AnkiPackConnector.ts";

export const REPOSITORY_PATH: string = "./repository.json";

class AnkiFileReaderConsole extends AnkiFileReader {
  public static async readAnkiFileConsole(path: string): Promise<SKCollection> {
    const SQL = await initSqlJs();
    const file = await readFile(path);
    const collection = Collection.open(file, SQL);

    return AnkiFileReader.createDeck(collection);
  }

  public static async readCardsFromRepository(): Promise<Card[]> {
    const rawData = readFileSync(REPOSITORY_PATH, "utf-8");
    return JSON.parse(rawData) as Card[];
  }

  public static async addCardToRepository(card: Card): Promise<boolean> {
    await this.readCardsFromRepository().then((cards) => {
      cards.push(card);
      writeFileSync(REPOSITORY_PATH, JSON.stringify(cards), "utf-8");
    });

    return true;
  }

  public static async deleteCardFromRepository(cardID: string): Promise<boolean> {
    await this.readCardsFromRepository().then((cards) => {
      const cardIndex = cards.findIndex((c) => c.id === cardID);
      if (cardIndex === -1) return false;
      cards.splice(cardIndex, 1);

      writeFileSync(REPOSITORY_PATH, JSON.stringify(cards), "utf-8");
    });

    return true;
  }

  public static async updateCardInRepository(card: Card): Promise<boolean> {
    await this.readCardsFromRepository().then((cards) => {
      const cardIndex = cards.findIndex((c) => c.id === card.id);
      if (cardIndex === -1) return false;
      cards[cardIndex] = card;

      writeFileSync(REPOSITORY_PATH, JSON.stringify(cards), "utf-8");
    });

    return true;
  }
}

const JAPANESE_APKG_PATH: string = "src/repository/Japanese.apkg";
AnkiFileReaderConsole.readAnkiFileConsole(JAPANESE_APKG_PATH).then((ankiFile) => {
  AnkiFileReaderConsole.addCardToRepository(ankiFile.getCards()[0]);
});
