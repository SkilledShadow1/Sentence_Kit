import { Card, TypedCard } from "../model/Card";
import { useState } from "react";
import "./PracticeScreen.css";
import { Term } from "./Term";
import { useSentenceKitContext } from "../controller/useDesign";

/** Props for {@link Toolbar}. */
export interface PracticeScreenProps {
  /** Called when the "LOGOUT" button is clicked. */
  onLogout: () => void;
  /** Called when the "Reroll" button is clicked. */
  onReroll: () => void;
  /** Called when the "⬅︎" button is clicked. */
  onBackArrow: () => void;
  /** Called when the "?" button is clicked. */
  onTutorial: () => void;
}

interface TermData {
  card: TypedCard;
  termShown: string;
}

/**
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
card1.type = "word"
card2.type = "word"
card3.type = "grammar"
card4.type = "word"
card5.type = "word"

const exampleTerms : TermData[] = [card1, card2, card3, card4, card5].map((card) => ({ card, termShown: card.term }),);
*/

export function PracticeScreen({
  onLogout,
  //onReroll,
  onBackArrow,
  onTutorial,
}: PracticeScreenProps) {
  
  const { RandomCards, actions } = useSentenceKitContext();

  const termCards = [...RandomCards.values()].map((card) => ({
      card: card,
      termShown: card.term,
    }),
  );

  const [terms, setTerms] = useState<TermData[]>(termCards);  

  const flip = (t: TermData): TermData => ({
    ...t,
    termShown: t.termShown === t.card.term ? t.card.definition : t.card.term,
  });

  const handleTranslateTerm = (id: string) => {
    setTerms((prev) => prev.map((t) => (t.card.id === id ? flip(t) : t)));
  };

  const handleTranslateAll = () => {
    setTerms((prev) => prev.map(flip));
  };

  const handleReroll = () => {
    actions.rollCards();
  }

  return (
    <div className="practice-screen">
      <header className="practice-header">
        <h1>Practice</h1>
        <button onClick={onLogout}>LOGOUT ⏻</button>
      </header>
      <p>Type a sentence including <b>at least</b>...</p>
      <div className="practice-screen-center">
        <section className="practice-terms-box">
          {terms.map((term) => (
            <Term
              key={term.card.id}
              card={term.card}
              onTermClicked={() => handleTranslateTerm(term.card.id)}
              translated={term.termShown === term.card.definition}
              termShown={term.termShown}/>
          ))}
        </section>
        <aside className="practice-actions">
          <button onClick={handleTranslateAll}>Translate Terms</button>
          <button onClick={handleReroll}>Reroll</button>
        </aside>
      </div>
      <section className="practice-text-box">
        <input type="text"/>
      </section>
      <footer className="practice-footer">
        <button className="back-arrow" onClick={onBackArrow}>⬅︎</button>
        <button className="tutorial" onClick={onTutorial}>?</button>
      </footer>
    </div>
  );
}
