

// This connects to the repository (AnkiPack) to allow for an easy way to the system to grab cards.
import initSqlJs from "sql.js";
import type { Deck } from "ankipack";

// As of right now, AnkiPack specific objects are being marked as 'any', although this will certainly be replaced by a better system.
export class AKPGData {

  private deck : Deck

  public constructor(path: string) {
    const SQL = await initSqlJs();
    
  }


}
