/** Props for {@link Toolbar}. */
export interface Props {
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
    
    /** The generated terms that will be displayed to the user */
    terms: [];
}

export function PracticeScreen({ onLogout, onTranslateTerms, onReroll, onBackArrow, onTutorial, terms }: Props) {
    return (
        <div className="practice-screen">
            <header className="practice-header">
                <strong className="practice-title">Practice</strong>
                <button onClick={onLogout}>LOGOUT</button>
            </header>
            <aside className="practice-actions">
                <button onClick={onTranslateTerms}>Translate Terms</button>
                <button onClick={onReroll}>Reroll</button>
            </aside>
            <section className="practice-terms-box">
                
            </section>
            <section className="practice-text-box">
                <p>Type a sentence including <b>at least</b>...</p>
            </section>
            <footer className="practice-footer">
                <button onClick={onBackArrow}>←</button>
                <button onClick={onTutorial}>?</button>
            </footer>
        </div>
    );
}