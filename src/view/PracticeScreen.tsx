import { Card, TypedCard } from "../model/Card";
import { Term } from "./Term";

/** Props for {@link Toolbar}. */
export interface PracticeScreenProps {
  /** Called when the "LOGOUT" button is clicked. */
  onLogout: () => void;
  /** Called when the "Translate Terms" button is clicked. */
  onTranslateTerms: () => void;
  /** Called when the "Reroll" button is clicked. */
  onReroll: () => void;
  /** Called when the "<-" button is clicked. */
  onBackArrow: () => void;
  /** Called when the "?" button is clicked. */
  onTutorial: () => void;
}

/** sample terms for now */
const term1 = {
  id: 1,
  originalTerm: "rojo",
  translatedTerm: "red",
  type: "word",
  termShown: "rojo",
};
const term2 = {
  id: 2,
  originalTerm: "mesa",
  translatedTerm: "table",
  type: "word",
  termShown: "mesa",
};
const term3 = {
  id: 3,
  originalTerm: "pretérito",
  translatedTerm: "preterite",
  type: "grammar",
  termShown: "pretérito",
};
const term4 = {
  id: 4,
  originalTerm: "hablar",
  translatedTerm: "to speak",
  type: "word",
  termShown: "hablar",
};
const term5 = {
  id: 5,
  originalTerm: "tú",
  translatedTerm: "you (informal)",
  type: "word",
  termShown: "tú",
};

const card1 = new TypedCard(
  new Card({
  term: "rojo",
  definition: "red"
}))
const card2 = new TypedCard(
  new Card({
    term: "mesa",
    definition: "table"
}))
const card3 = new TypedCard(
  new Card({
    term: "pretérito",
    definition: "preterite"
  }))
const card4 = new TypedCard(
  new Card({
    term: "hablar",
    definition: "to speak"
  })
)
const card5 = new TypedCard(
  new Card({
    term: "tú",
    definition: "you (informal)"
  })
)
card1.type = "Word"
card2.type = "Word"
card3.type = "Grammar"
card4.type = "Word"
card5.type = "Word"





const exampleTerms : TypedCard[] = [card1, card2, card3, card4, card5];

function onTranslateTerms() {
  // Do this here. Card data should have the information to make this possible from the view.
}

export function PracticeScreen({
  onLogout,
  onReroll,
  onBackArrow,
  onTutorial,
}: PracticeScreenProps) {
  return (
    <div className="practice-screen">
      <header className="practice-header">
        <strong className="practice-title">Practice</strong>
        <button onClick={onLogout}>LOGOUT ⏻</button>
      </header>
      <aside className="practice-actions">
        <button onClick={onTranslateTerms}>Translate Terms</button>
        <button onClick={onReroll}>Reroll</button>
      </aside>
      <section className="practice-terms-box">
        {exampleTerms.map((term) => (
          <Term card={term} 
          onTermClicked={function (termShown: string): void {
            throw new Error("Function not implemented.");
          } } 
          termShown={term.term}/>
        ))}
      </section>
      <section className="practice-text-box">
        <p>
          Type a sentence including <b>at least</b>...
        </p>
      </section>
      <footer className="practice-footer">
        <button onClick={onBackArrow}>←</button>
        <button onClick={onTutorial}>?</button>
      </footer>
    </div>
  );
}
