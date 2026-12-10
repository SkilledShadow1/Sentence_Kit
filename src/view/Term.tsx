import type { TypedCard } from "../model/Card";

/*
interface TermProps {
  id: number;
  originalTerm: string;
  translatedTerm: string;
  type: "word" | "grammar";
  termShown: string;
  onTermClicked: (termShown: string) => void;
}
*/
interface TermProps {
  card: TypedCard,
  onTermClicked: (termShown: string) => void,
  termShown: string
}

export function Term({card, onTermClicked, termShown}: TermProps) {
  return (
    <div className="term">
      <button
        onClick={
          () => {onTermClicked(termShown === card.term ? card.definition : card.term)}
        }
        aria-label="Flipped term"
      >
        <span className="term-type">{card.type === "Word" ? "W" : "G"}</span>
        <div className="term-shown">{termShown}</div>
      </button>
    </div>
  );
}

/*
// Creates a term from a TypedCard object.
export function Term(card: TypedCard, onTermClicked: (termShown: string) => void) {
  var termShown = card.term
  return (
    <div className="term">
      <button
        onClick={() =>
          onTermClicked(
            termShown === card.term ? card.definition : card.term,
          )
        }
        aria-label="Flipped term"
      ></button>
      <span className="term-type">{card.type === "Word" ? "W" : "G"}</span>
      <div className="term-shown">{termShown}</div>
    </div>
  );
}

*/