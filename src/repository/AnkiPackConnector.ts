


// This connects to the repository (AnkiPack) to allow for an easy way to the system to grab cards.
// As of right now, AnkiPack specific objects are being marked as 'any', although this will certainly be replaced by a better system.
export abstract class AnkiPackConnector {

  // Sets the filepath of the anki api file. Returns true on success, false otherwise.
  public setAnkiAPIFilepath(path : String): boolean {
    return false
  }

  // Is the API file even reachable?
  public isAnkiAPIAvailable: boolean

  // Return all available tags, plus count if possible.
  public getAllTags(): [count : number, tag : any][] {
    return null
  }

  // Get a list of card object with a set list of tags.
  getCardsByTag(a : any[]): any[] {
    return null
  }

  // See how many cards exist with this tag.
  getCountOfTag(a : any[]): number {
    return null
  }

}