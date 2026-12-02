//Values used to create an in-house card, independent of any Anki package format.

import type { CollectionNote } from "ankipack";

//Tags are optional; new cards always receive an ID automatically.
export interface CardInput {
  //Word or concept in the target language
  term: string;
  //Meaning or translation shown as the answer
  definition: string;
  //Tags used to group cards into components
  tags?: readonly string[];
}

// Serializable card data used when saving and restoring cards.
export interface CardRecord {
  id: string;
  term: string;
  definition: string;
  tags: string[];
}

// A normalized card used by custom cards and imported Anki notes alike.
export class Card {
  //Stable identifier for editing, deleting, and storing this card
  private _id: string;
  public term: string;
  public definition: string;
  public tags: string[];

  //Expose the card ID without allowing callers to replace it.
  public get id(): string {
    return this._id;
  }

  /**
   * Create a card from the fields Sentence Kit needs.
   * @param input Card fields; a new card ID is generated automatically.
   * @throws Error if the term or definition contains only whitespace.
   */
  constructor({ term, definition, tags = [] }: CardInput) {
    // Reject empty prompts and answers, but allow surrounding whitespace in input.
    if (!term.trim()) {
      throw new Error("A card term cannot be empty.");
    }

    if (!definition.trim()) {
      throw new Error("A card definition cannot be empty.");
    }

    // Trim display fields so stored cards do not retain accidental outer spaces.
    this._id = crypto.randomUUID();
    this.term = term.trim();
    this.definition = definition.trim();

    // Keep tags unique and non-empty, and store a new array owned by this card.
    this.tags = [...new Set(tags.map((tag) => tag.trim()).filter(Boolean))];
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
    });
    card._id = record.id;
    return card;
  }

  public static fromAKPGCard(notecard: CollectionNote): Card {
    return new Card({
      term: notecard.fields[0] || "Placeholder",
      definition: notecard.fields[1] || "Placeholder",
      tags: notecard.tags,
    });
  }

  /** Create a plain serializable copy of this card for persistence. */
  public toRecord(): CardRecord {
    return {
      id: this.id,
      term: this.term,
      definition: this.definition,
      tags: [...this.tags],
    };
  }

  public toString(): string {
    return `Card(id: ${this.id}, term: ${this.term}, definition: ${this.definition}, tags: ${this.tags.join(", ")})`;
  }
}

export class JapaneseCard extends Card {
  private kana: string;
  private kanji: string;
  private partOfSpeech: string;
  private translation: string;

  public constructor({
    kana,
    kanji,
    partOfSpeech,
    translation,
  }: {
    kana: string;
    kanji: string;
    partOfSpeech: string;
    translation: string;
  }) {
    super({
      term: kana || kanji || "N/A",
      definition: translation || "N/A",
      tags: [],
    });
    this.kana = kana || "N/A";
    this.kanji = kanji || "N/A";
    this.partOfSpeech = partOfSpeech || "N/A";
    this.translation = translation || "N/A";
  }

  // Read fields by name for the note type, since field positions differ between types.
  public static override fromAKPGCard(notecard: CollectionNote): JapaneseCard {
    if (notecard.notetypeName === "TOBIRA") {
      return new JapaneseCard({
        kana: notecard.field("Kana").trim(),
        kanji: notecard.field("Kanji").trim(),
        partOfSpeech: notecard.field("Part of speech").trim(),
        translation: notecard.field("Meaning").trim(),
      });
    }

    // Basic-style notes have a Japanese side and an English side, in either order.
    const hasJapanese = (text: string) => /[぀-ヿ一-鿿]/.test(text);
    const [front, back] =
      notecard.notetypeName === "Basic Quizlet Extended"
        ? [notecard.field("FrontText"), notecard.field("BackText")]
        : [notecard.field("Front"), notecard.field("Back")];
    const [japanese, english] =
      hasJapanese(front) || !hasJapanese(back) ? [front, back] : [back, front];

    const [first, second] = japanese.trim().split("　");
    return new JapaneseCard({
      kana: second?.trim() ?? "",
      kanji: first?.trim() ?? "",
      partOfSpeech: "",
      translation: english.trim(),
    });
  }

  public override toString(): string {
    return `JapaneseCard(
      kana: ${this.kana},\n 
      kanji: ${this.kanji},\n 
      partOfSpeech: ${this.partOfSpeech},\n
      translation: ${this.translation},\n
      tags: ${this.tags.join(", ")}
    )`;
  }
}
