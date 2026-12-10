import type { TypedCard } from "../model/Card";

interface TermProps {
  card: TypedCard,
  onTermClicked: (termShown: string) => void,
  translated: boolean,
  termShown: string
}

export function Term({card, onTermClicked, termShown, translated}: TermProps) {
  return (
    <div className="term">
      <button
        onClick={
          () => {onTermClicked(termShown === card.term ? card.definition : card.term)}
        }
        aria-label="Flipped term"
      >
        <span className="term-type">{card.type === "word" ? "W" : "G"}</span>
        <div className="term-shown">{termShown}</div>
        <div className="translated">{translated ? "translated" : ""}</div>
      </button>
    </div>
  );
}