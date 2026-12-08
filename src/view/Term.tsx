interface TermProps {
  id: number;
  originalTerm: string;
  translatedTerm: string;
  type: "word" | "grammar";
  termShown: string;
  onTermClicked: (termShown: string) => void;
}

export function Term({
  id,
  originalTerm,
  translatedTerm,
  type,
  termShown,
  onTermClicked,
}: TermProps) {
  return (
    <div className="term">
      <button
        onClick={() =>
          onTermClicked(
            termShown === originalTerm ? translatedTerm : originalTerm,
          )
        }
        aria-label="Flipped term"
      ></button>
      <span className="term-type">{type === "word" ? "W" : "G"}</span>
      <div className="term-shown">{termShown}</div>
    </div>
  );
}
