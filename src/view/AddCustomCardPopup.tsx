import { useState } from "react";
import "./CustomCardsScreen.css";

export interface NewCustomCardData {
    term: string;
    translation: string;
    componentIds: string[];
}

interface AddCustomCardPopupProps {
    componentOptions: {
        id: string;
        name: string;
    }[];
    onClose: () => void;
    onDone: (card: NewCustomCardData) => void;
    initialData?: NewCustomCardData;
}

export default function AddCustomCardPopup({
    componentOptions,
    onClose,
    onDone,
    initialData,
}: AddCustomCardPopupProps) {
    const [term, setTerm] = useState(initialData?.term ?? "");
    
    const [translation, setTranslation] = useState(initialData?.translation ?? "");

    const [selectedComponents, setSelectedComponents] = useState<string[]>(initialData?.componentIds ?? []);

    const handleComponentToggle = (id: string) => {
        setSelectedComponents((previous) =>
            previous.includes(id) ? previous.filter((componentId) => componentId !== id)
        : [...previous, id]
        );
    };

    const handleDone = () => {
        if (term.trim() === "" || translation.trim() === "") {
            return;
        }

        onDone({
            term: term.trim(),
            translation: translation.trim(),
            componentIds: selectedComponents,
        });
    };

    return (
        <div className="add-card-overlay">
            <div className="add-card-popup"
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-card-title"
        >
            <div className="add-card-header">
                <h2 id="add-card-title">
                    {initialData ? "Edit Custom Card" : "Add Custom Card"}
                </h2>
                <button className="add-card-close"
                    onClick={onClose}
                    aria-label="Close popup"
                >
                    X
                </button>
            </div>

            <div className="add-card-field">
                <label htmlFor="card-term">Target Language Term</label>
                <input
                    id="card-term"
                    type="text"
                    value={term}
                    onChange={(event) => setTerm(event.target.value)}
                    placeholder="Enter your term"
                />
            </div>

            <div className="add-card-field">
                <label htmlFor="card-translation">English Translation</label>
                <input
                    id="card-translation"
                    type="text"
                    value={translation}
                    onChange={(event) => setTranslation(event.target.value)}
                    placeholder="Enter the English translation"
                />
            </div>

            <div className="add-card-field">
                <label>Associated Components</label>
                <div className="add-card-components-list">
                    {componentOptions.length === 0 ? (
                        <p className="add-card-no-components">
                            You haven't created any components yet.
                        </p>
                    ) : (
                        componentOptions.map((component) => (
                            <label className="add-card-component-option" key={component.id}>
                                <input
                                    type="checkbox"
                                    checked={selectedComponents.includes(component.id)}
                                    onChange={() => handleComponentToggle(component.id)}
                                />
                                <span>{component.name}</span>
                            </label>
                        ))
                    )}
                </div>
            </div>

            <div className="add-card-footer">
                <button
                    onClick={handleDone}
                    disabled={term.trim() === "" || translation.trim() === ""}
                >
                    {initialData ? "Save Changes" : "Done"}
                </button>
            </div>
        </div>
        </div>
    );
}