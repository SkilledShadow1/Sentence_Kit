// This connects to the repository (AnkiPack) to allow for an easy way to the system to grab cards.
import { Collection } from "ankipack";
import initSqlJs, { type SqlJsConfig } from "sql.js";
import { Card } from "../model/Card.ts";
import { SKCollection } from "../model/SKCollection.ts";

// Browser-safe reader. This file must never import Node-only modules such as
// `node:fs`, because it is imported by client code (see controller/useDesign).
export class AnkiFileReader {
  /**
   * @param sqlConfig Passed to sql.js. Defaults to loading the wasm from /public,
   * which is required in the browser (see public/sql-wasm-browser.wasm).
   */
  public static async readAnkiData(
    file: File,
    sqlConfig: SqlJsConfig = { locateFile: () => "/sql-wasm-browser.wasm" },
  ): Promise<Card[]> {
    const SQL = await initSqlJs(sqlConfig);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const collection = Collection.open(bytes, SQL);

    return AnkiFileReader.createDeck(collection);
  }

  /**
   * Put the package's cards in the SKCollection in place of any previously
   * imported Anki cards. Custom cards are kept.
   */
  public static createDeck(collection: Collection): Card[] {
    const cards = AnkiFileReader.collectionToCards(collection);
    SKCollection.getInstance().replaceAnkiCards(cards);
    return cards;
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
