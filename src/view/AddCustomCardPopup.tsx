
import { useState } from "react";
import "./CustomCardsScreen.css";

export interface NewCustomCardData {
    term: string;
    translation: string;
    tags: string[];
}

interface AddCustomCardPopupProps {
    tagOptions: string[];
    onClose: () => void;
    onDone: (card: NewCustomCardData) => void;
    initialData?: NewCustomCardData;
}

export default function AddCustomCardPopup({
    tagOptions,
    onClose,
    onDone,
    initialData,
}: AddCustomCardPopupProps) {
    const [term, setTerm] = useState(initialData?.term ?? "");
    const [translation, setTranslation] = useState(initialData?.translation ?? "");
    const [selectedTags, setSelectedTags] = useState<string[]>(
        initialData?.tags ?? []
    );

    const handleTagToggle = (tagName: string) => {
        setSelectedTags((previous) =>
            previous.includes(tagName)
                ? previous.filter((tag) => tag !== tagName)
                : [...previous, tagName]
        );
    };

    const handleDone = () => {
        if (term.trim() === "" || translation.trim() === "") {
            return;
        }

        onDone({
            term: term.trim(),
            translation: translation.trim(),
            tags: selectedTags,
        });
    };

    return (
        <div className="add-card-overlay">
            <div
                className="add-card-popup"
                role="dialog"
                aria-modal="true"
                aria-labelledby="add-card-title"
            >
                <div className="add-card-header">
                    <h2 id="add-card-title">
                        {initialData ? "Edit Custom Card" : "Add Custom Card"}
                    </h2>
                    <button
                        className="add-card-close"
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
                    <label>Associated Tags</label>
                    <div className="add-card-components-list">
                        {tagOptions.length === 0 ? (
                            <p className="add-card-no-components">
                                You haven't created any tags yet.
                            </p>
                        ) : (
                            tagOptions.map((tag) => (
                                <label
                                    className={`add-card-tag-chip ${
                                        selectedTags.includes(tag) ? "selected" : ""
                                    }`}
                                    key={tag}
                                >
                                    <input
                                        type="checkbox"
                                        checked={selectedTags.includes(tag)}
                                        onChange={() => handleTagToggle(tag)}
                                    />
                                    <span>{tag}</span>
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
