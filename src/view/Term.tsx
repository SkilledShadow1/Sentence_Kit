import type { TypedCard } from "../model/Card";

interface TermProps {
  card: TypedCard,
  onTermClicked: (termShown: string) => void,
  translated: boolean,
  termShown: string,
  color: string
}

export function Term({card, onTermClicked, termShown, translated, color}: TermProps) {
  return (
    <div className="term" style={{ backgroundColor: color }}>
      <button
        onClick={
          () => {onTermClicked(termShown === card.term ? card.definition : card.term)}
        }
        aria-label={`${card.type} term: ${termShown}${translated ? " (translated)" : ""}. Click to translate.`}
      >
        <span className="term-type">{card.type === "word" ? "W" : "G"}</span>
        <div className="term-shown">{termShown}</div>
        <div className="translated">{translated ? "translated" : ""}</div>
      </button>
    </div>
  );
}