//Values used to create an in-house card, independent of any Anki package format.

import type { CollectionNote } from "ankipack";
// import { Term } from "../view/Term"

//Tags are optional; new cards always receive an ID automatically.
export interface CardInput {
  //Word or concept in the target language
  term: string;
  //Meaning or translation shown as the answer
  definition: string;
  //Tags used to group cards into components
  tags?: readonly string[];
  // If a card is from an Anki package or not
  ankiPackage?: string;
}

// Serializable card data used when saving and restoring cards.
export interface CardRecord {
  id: string;
  term: string;
  definition: string;
  tags: string[];
  ankiPackage?: string;
}

const HTML_TERMS_TO_REMOVE: string[] = ["<br>", "<div>", "</div>", "&nbsp;"];

/** Most tags a custom card may hold. Cards imported from Anki are not limited. */
export const MAX_CARD_TAGS = 20;

// A normalized card used by custom cards and imported Anki notes alike.
export class Card {
  //Stable identifier for editing, deleting, and storing this card
  private _id: string;
  public term: string;
  public definition: string;
  public tags: string[];
  public ankiPackage: string | undefined;

  //Expose the card ID without allowing callers to replace it.
  public get id(): string {
    return this._id;
  }

  /**
   * Create a card from the fields Sentence Kit needs.
   * @param input Card fields; a new card ID is generated automatically.
   * @throws Error if the term or definition contains only whitespace, or if a
   * custom card has more than {@link MAX_CARD_TAGS} tags.
   */
  constructor({ term, definition, tags = [], ankiPackage = undefined }: CardInput) {
    // Reject empty prompts and answers, but allow surrounding whitespace in input.
    if (!term.trim()) {
      throw new Error("A card term cannot be empty.");
    }

    if (!definition.trim()) {
      throw new Error("A card definition cannot be empty.");
    }

    let tempTerm: string = term;
    let tempDef: string = definition;
    const tempTags: string[] = [...tags];

    for (const html_term of HTML_TERMS_TO_REMOVE) {
      tempTerm = tempTerm.replaceAll(html_term, "");
      tempDef = tempDef.replaceAll(html_term, "");
      for (let i = 0; i < tempTags.length; ++i) {
        tempTags[i] = tempTags[i].replaceAll(html_term, "");
      }
    }

    // Keep tags unique and non-empty, and store a new array owned by this card.
    const uniqueTags = [...new Set(tempTags.map((tag) => tag.trim()).filter(Boolean))];
    if (ankiPackage === undefined && uniqueTags.length > MAX_CARD_TAGS) {
      throw new Error(`A custom card cannot have more than ${MAX_CARD_TAGS} tags.`);
    }

    // Trim display fields so stored cards do not retain accidental outer spaces.
    this._id = crypto.randomUUID();
    this.term = tempTerm.trim();
    this.definition = tempDef.trim();
    this.ankiPackage = ankiPackage;
    this.tags = uniqueTags;
  }

  /**
   * Restore a card while preserving the ID stored with it.
   * @param record Serialized card data read from persistence.
   */
  public static fromRecord(record: CardRecord): Card {
    if (!record.id.trim()) {
      throw new Error("A stored card must have an ID.");
    }

    const card = new Card({
      term: record.term,
      definition: record.definition,
      tags: record.tags,
      ankiPackage: record.ankiPackage,
    });
    card._id = record.id;
    return card;
  }

  public static fromAKPGCard(notecard: CollectionNote, ankiPackage: string): Card {
    return new Card({
      term: notecard.fields[0] || "Placeholder",
      definition: notecard.fields[1] || "Placeholder",
      tags: notecard.tags,
      ankiPackage: ankiPackage,
    });
  }

  public Equals(otherCard: Card): boolean {
    return (
      this.term === otherCard.term &&
      this.definition === otherCard.definition &&
      this.tags.every((tag) => otherCard.tags.includes(tag))
    );
  }

  /** Create a plain serializable copy of this card for persistence. */
  public toRecord(): CardRecord {
    return {
      id: this.id,
      term: this.term,
      definition: this.definition,
      tags: [...this.tags],
      ankiPackage: this.ankiPackage,
    };
  }

  public toString(): string {
    return `Card(id: ${this.id}, term: ${this.term}, definition: ${this.definition}, tags: ${this.tags.join(", ")})`;
  }

  public addTag(tag: string) {
    this.tags.concat(tag);
  }
}

/**
 *  Used when exporting the card to a view from a given component.
 *  The view needs to know what type of card this is and the componentId it came from for the background color {@link Term},
 *  but no part of the model needs it. My general rule of thumb is to use the plain Card type for model purpouses, but use
 *  TypedCard when interfacing with the view.
 */
export class TypedCard extends Card {
  public type: "word" | "grammar" = "word";
  public componentId: string = "";
}
