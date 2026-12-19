
import { useState, type KeyboardEvent } from "react";
import { MAX_CARD_TAGS } from "../model/Card";
import "./CustomCardsScreen.css";

const TOO_MANY_TAGS = "Too many tags! Delete tags before adding new ones.";

export interface NewCustomCardData {
    term: string;
    definition: string;
    tags: string[];
}

interface AddCustomCardPopupProps {
    tagOptions: string[];
    knownTags?: string[];
    onClose: () => void;
    onDone: (card: NewCustomCardData) => void;
    initialData?: NewCustomCardData;
}

export default function AddCustomCardPopup({
    tagOptions,
    knownTags,
    onClose,
    onDone,
    initialData,
}: AddCustomCardPopupProps) {
    const [term, setTerm] = useState(initialData?.term ?? "");
    const [definition, setDefinition] = useState(initialData?.definition ?? "");
    const [selectedTags, setSelectedTags] = useState<string[]>(
        initialData?.tags ?? []
    );

    /** Whether one more tag fits on the card; alerts the user when it doesn't. */
    const hasRoomForTag = () => {
        if (selectedTags.length < MAX_CARD_TAGS) return true;
        alert(TOO_MANY_TAGS);
        return false;
    };

    const handleTagToggle = (tagName: string) => {
        if (selectedTags.includes(tagName)) {
            setSelectedTags((previous) => previous.filter((tag) => tag !== tagName));
        } else if (hasRoomForTag()) {
            setSelectedTags((previous) => [...previous, tagName]);
        }
    };

    const [tagInput, setTagInput] = useState("");

    const handleAddTag = () => {
        const newTag = tagInput.trim();
        if (
            newTag !== "" &&
            !selectedTags.some(
                (tag) => tag.toLowerCase() === newTag.toLowerCase()
            )
        ) {
            // Keep what was typed, so it can be added once a tag is deleted.
            if (!hasRoomForTag()) return;
            const existing = (knownTags ?? tagOptions).find(
                (tag) => tag.toLowerCase() === newTag.toLowerCase()
            );
            setSelectedTags((previous) => [...previous, existing ?? newTag]);
        }
        setTagInput("");
    };

    const handleTagKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === "Enter") {
            event.preventDefault();
            handleAddTag();
        }
    };

    const availableTags = tagOptions.filter(
        (tag) => !selectedTags.includes(tag)
    );

    const handleDone = () => {
        if (term.trim() === "" || definition.trim() === "") {
            return;
        }
        // A card being edited may already carry more tags than a custom card allows.
        if (selectedTags.length > MAX_CARD_TAGS) {
            alert(TOO_MANY_TAGS);
            return;
        }

        onDone({
            term: term.trim(),
            definition: definition.trim(),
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
                    <label htmlFor="card-definition">English Translation</label>
                    <input
                        id="card-definition"
                        type="text"
                        value={definition}
                        onChange={(event) => setDefinition(event.target.value)}
                        placeholder="Enter the English translation"
                    />
                </div>

                <div className="add-card-field">
                    <label htmlFor="card-tags-input">Associated Tags</label>

                    <div className="add-card-tags-input">
                        {selectedTags.length > 0 && (
                            <div className="add-card-selected-tags">
                                {selectedTags.map((tag) => (
                                    <span className="add-card-selected-tag" key={tag}>
                                        {tag}
                                        <button
                                            type="button"
                                            onClick={() => handleTagToggle(tag)}
                                            aria-label={`Remove ${tag} tag`}
                                        >
                                            ×
                                        </button>
                                    </span>
                                ))}
                            </div>
                        )}
                        <input
                            id="card-tags-input"
                            type="text"
                            value={tagInput}
                            onChange={(event) => setTagInput(event.target.value)}
                            onKeyDown={handleTagKeyDown}
                            placeholder="Type a tag and press Enter, or click one below"
                        />

                        {availableTags.length > 0 && (
                            <div className="add-card-suggested-tags">
                                {availableTags.map((tag) => (
                                    <button
                                        type="button"
                                        className="add-card-suggested-tag"
                                        key={tag}
                                        onClick={() => handleTagToggle(tag)}
                                    >
                                        {tag}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <div className="add-card-footer">
                    <button
                        onClick={handleDone}
                        disabled={term.trim() === "" || definition.trim() === ""}
                    >
                        {initialData ? "Save Changes" : "Done"}
                    </button>
                </div>
            </div>
        </div>
    );
}
