import { TypedCard } from "../model/Card";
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
  componentId: string;
  color: string;
}

export function PracticeScreen({
  onLogout,
  onReroll,
  onBackArrow,
  onTutorial,
}: PracticeScreenProps) {
  
  const { RandomCards, actions } = useSentenceKitContext();
  const [flipped, setFlipped] = useState<Set<string>>(new Set());

  const terms: TermData[] = [...RandomCards.values()].map((card) => ({
    card,
    termShown: flipped.has(card.id) ? card.definition : card.term,
    color: actions.colorFor(card.componentId),
    componentId: card.componentId,
  }));


const handleTranslateTerm = (id: string) =>
  setFlipped((prev) => {
    const next = new Set(prev);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    return next;
  });

const handleTranslateAll = () =>
  setFlipped((prev) =>
    new Set(terms.filter((t) => !prev.has(t.card.id)).map((t) => t.card.id)),
  );

const handleReroll = () => {
  onReroll();
  setFlipped(new Set());
};


  return (
    <div className="practice-screen">
      <header className="practice-header">
        <h1>Practice</h1>
        <button onClick={onLogout} disabled={true} style={{ opacity: 0.5, cursor: 'not-allowed' }}>Logout ⏻</button>
      </header>
      <p>Type a sentence including <b>at least</b>...</p>
      <div className="practice-screen-center">
        <section className="practice-terms-box" data-tour="practice-terms">
          {terms.map((term) => (
            <Term
              key={term.card.id}
              card={term.card}
              onTermClicked={() => handleTranslateTerm(term.card.id)}
              translated={term.termShown === term.card.definition}
              termShown={term.termShown}
              color={term.color}/>
          ))}
        </section>
        <aside className="practice-actions" data-tour="practice-actions">
          <button onClick={handleTranslateAll}>Translate Terms</button>
          <button onClick={handleReroll} aria-label="Reroll terms">Reroll</button>
        </aside>
      </div>
      <section className="practice-text-box" data-tour="practice-input">
        <input type="text" placeholder="Practice writing your sentence here" aria-label="Practice writing your sentence in this text box"/>
      </section>
      <footer className="practice-footer">
        <button className="back-arrow" onClick={onBackArrow} aria-label="Go back to Component Screen">⬅︎</button>
        <button className="tutorial" onClick={onTutorial} aria-label="Open tutorial">?</button>
      </footer>
    </div>
  );
}
