

// Represents a category of flashcards.

import type { AnkiFile } from "../repository/AnkiPackConnector";
import type { AnkiDeck } from "./AnkiDeck";
import type { Card } from "./Card";

// Has a name and a list of tags, can get a random flashcard that fits that amount of flags.
export abstract class Component {
  
  public name : string
  public readonly tags : Map<string, boolean> = new Map();
  public type : "Word" | "Grammar"

  // Used for editing. Should be generated when this component is created!
  public readonly id: string



  constructor(name : string, tags : string[], type : "Word" | "Grammar") {
    this.name = name;
    this.id = crypto.randomUUID();
    for(var i in tags) {
      this.tags.set(i, true)
    }
    this.type = type
  }

  // Adds a tag to the list of tags.
  public addTag(a: string) {
    this.tags.set(a, true)
  }

  // Removes a tag.
  public removeTag(a : string) {
    this.tags.delete(a)
  }


  // Generate a flashcard from the anki API that corresponds to the tags on this component.
  // This should return whatever a card element is to that API.
  public getRandomFlashcard(currentDeck: AnkiDeck) : Card {
    const cards = this.getListOfFlashcards(currentDeck)
    return cards[Math.floor(Math.random() * cards.length)]
  }

  public getListOfFlashcards(currentDeck: AnkiDeck) : Card[] {
    const tagList: string[] = []
    this.tags.forEach((v, k) => (v ? tagList.push(k) : null))
    return currentDeck.deckSearch(tagList)

  }

  
}