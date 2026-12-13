// This connects to the repository (AnkiPack) to allow for an easy way to the system to grab cards.
import { Collection } from "ankipack";
import initSqlJs, { type SqlJsConfig } from "sql.js";
import { Card } from "../model/Card.ts";
import { SKCollection } from "../model/SKCollection.ts";

// Browser-safe reader. This file must never import Node-only modules such as
// `node:fs`, because it is imported by client code (see controller/useDesign).
export class AnkiFileReader {
  /**
   * @param sqlConfig Passed to sql.js. In the browser this must include locateFile,
   * so sql.js can find its .wasm file.
   */
  public static async readAnkiData(file: File, sqlConfig?: SqlJsConfig): Promise<void> {
    const SQL = await initSqlJs(sqlConfig);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const collection = Collection.open(bytes, SQL);

    AnkiFileReader.createDeck(collection);
  }

  public static createDeck(collection: Collection): void {
    SKCollection.getInstance().addCards(AnkiFileReader.collectionToCards(collection));
  }

  protected static collectionToCards(collection: Collection): Card[] {
    collection.notes({ notetype: "Basic" });
    const packageID = crypto.randomUUID();
    return collection
      .notes()
      .filter(
        (note) =>
          note.fieldNames.includes("Front") &&
          note.fieldNames.includes("Back") &&
          note.tags.length > 0,
      )
      .map((note) => Card.fromAKPGCard(note, packageID));
  }
}
