// This connects to the repository (AnkiPack) to allow for an easy way to the system to grab cards.
import { Collection } from "ankipack";
//import { readFile } from "node:fs/promises";
import initSqlJs from "sql.js";
import { AnkiDeck } from "../model/AnkiDeck.ts";

//const JAPANESE_APKG_PATH: string = "src/repository/Japanese.apkg";

export class AnkiFile {
  private readonly collection: Collection;
  private readonly decks: AnkiDeck[];

  constructor(collection: Collection) {
    this.collection = collection;
    this.decks = AnkiFile.getUsableDecks(collection);
  }

  public static async readAnkiFile(file: File): Promise<AnkiFile> {
    const SQL = await initSqlJs();
    const bytes = new Uint8Array(await file.arrayBuffer());
    const collection = Collection.open(bytes, SQL);

    return new AnkiFile(collection);
  }

  // Returns only the decks that are not directories
  private static getUsableDecks(collection: Collection): AnkiDeck[] {
    const rows = collection.data.decks;
    const names = rows.map((d) => d.name.replaceAll("\x1f", "::"));

    return rows
      .filter(
        (_, i) =>
          !names.some((other) => other.startsWith(names[i] + "::")) &&
          names[i] !== "Default",
      )
      .map((row) => {
        if (row.name.startsWith("Japanese")) {
          return new AnkiDeck(collection, row, "Japanese");
        } else {
          return new AnkiDeck(collection, row);
        }
      });
  }

  public getDeckByName(deckName: string): AnkiDeck | undefined {
    return this.decks.find(
      (deck) => deck.getName().toLowerCase() === deckName.toLowerCase(),
    );
  }

  public getDecks(): AnkiDeck[] {
    return this.decks;
  }

  public getDeckNames(): string[] {
    return this.decks.map((deck) => deck.getName());
  }

  public getCollection(): Collection {
    return this.collection;
  }
}

// AnkiFile.readAnkiFile(JAPANESE_APKG_PATH).then((ankiFile) => {
//   const deckName: string = "Japanese::General";
//   const deck: AnkiDeck | undefined = ankiFile.getDeckByName(deckName);
//   if (deck === undefined) return;

//   for (const card of ankiFile.getDecks().at(0)?.getCards() || []) {
//     console.log(card);
//   }
// });
