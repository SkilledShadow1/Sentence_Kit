// This connects to the repository (AnkiPack) to allow for an easy way to the system to grab cards.
import { Collection } from "ankipack";
//import { readFile } from "node:fs/promises";
//import { readFile } from "fs/promises";
import initSqlJs from "sql.js";
import { Card } from "../model/Card.ts";
import { SKCollection } from "../model/SKCollection.ts";

export class AnkiFileReader {
  public static async readAnkiData(file: File): Promise<SKCollection> {
    const SQL = await initSqlJs();
    const bytes = new Uint8Array(await file.arrayBuffer());
    const collection = Collection.open(bytes, SQL);

    return AnkiFileReader.createDeck(collection);
  }

  public static createDeck(collection: Collection): SKCollection {
    collection.notes({ notetype: "Basic" });
    const cards = collection
      .notes()
      .filter(
        (note) =>
          note.fieldNames.includes("Front") &&
          note.fieldNames.includes("Back") &&
          note.tags.length > 0,
      )
      .map((note) => Card.fromAKPGCard(note));
    const skCollection = SKCollection.getInstance();
    skCollection.addCards(cards);
    return skCollection;
  }
}

// class AnkiFileReaderConsole extends AnkiFileReader {
//   public static async readAnkiFileConsole(path: string): Promise<SKCollection> {
//     const SQL = await initSqlJs();
//     const file = await readFile(path);
//     const collection = Collection.open(file, SQL);

//     return AnkiFileReader.createDeck(collection);
//   }
// }

// FOR TESTING PURPOSES ONLY
// const JAPANESE_APKG_PATH: string = "src/repository/Japanese.apkg";
// AnkiFileReaderConsole.readAnkiFileConsole(JAPANESE_APKG_PATH).then(
//   (ankiFile) => {
//     console.log(JSON.stringify(ankiFile.getTagsDetails()));
//   },
// );
