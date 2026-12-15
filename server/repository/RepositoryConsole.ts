// FILE IS FOR TESTING PURPOSES ONLY

import { Collection } from "ankipack";
import { readFileSync } from "node:fs";
import initSqlJs from "sql.js";
import { AnkiFileReader } from "../../src/repository/AnkiPackConnector.ts";
import { CardRepository } from "./Repository.ts";

export class RepositoryConsole extends AnkiFileReader {
  public static async readAnkiDataConsole(path: string): Promise<void> {
    const SQL = await initSqlJs();
    const file = readFileSync(path);
    const collection = Collection.open(file, SQL);

    await CardRepository.addMutlipleToRepository(this.collectionToCards(collection));
  }
}

// const JAPANESE_APKG_PATH: string = "src/repository/Japanese.apkg";
// await AnkiFileReaderConsole.readAnkiDataConsole(JAPANESE_APKG_PATH).then(() => {
//   // console.log(SKCollection.getInstance().getCards());
//   AnkiFileRepository.addCardsToRepository(SKCollection.getInstance().getCards());
// });

// await AnkiFileRepository.readJSONData(REPOSITORY_PATH).then(() => {
//   AnkiFileRepository.addCardsToRepository(SKCollection.getInstance().getCards());
//   //   console.log(SKCollection.getInstance().getCards());
// });

// AnkiFileRepository.addCardToRepository(new Card({ term: "rojo", definition: "red" }));
