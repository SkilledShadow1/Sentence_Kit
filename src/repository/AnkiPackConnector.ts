// This connects to the repository (AnkiPack) to allow for an easy way to the system to grab cards.
import { Collection } from "ankipack";
import initSqlJs, { type SqlJsConfig } from "sql.js";
import { Card } from "../model/Card.ts";
import { SKCollection } from "../model/SKCollection.ts";

export class AnkiFileReader {
  /**
   * @param sqlConfig Passed to sql.js. In the browser this must include locateFile,
   * so sql.js can find its .wasm file.
   */
  public static async readAnkiData(
    file: File,
    sqlConfig?: SqlJsConfig,
  ): Promise<SKCollection> {
    const SQL = await initSqlJs(sqlConfig);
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
