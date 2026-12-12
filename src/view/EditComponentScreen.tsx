import { useState, type KeyboardEvent } from "react";

export interface NewComponentData {
    name: string;
    tags: string[];
    type: "word" | "grammar";
}

interface EditComponentsScreenProps {
    onClose: () => void;
    onDone: (component: NewComponentData) => void;
    initialData?: NewComponentData;
}

export default function EditComponentsScreen({onClose, onDone, initialData,}: EditComponentsScreenProps) {
    const [name, setName] = useState(initialData?.name ?? "");
    const [type, setType] = useState<"word" | "grammar">(initialData?.type ?? "word");
    const [tagsText, setTagsText] = useState<string[]>(initialData?.tags ?? []);
    const [tagInput, setTagInput] = useState("");

    const handleAddTag = () => {
        const newTag = tagInput.trim();
        if (
            newTag !== "" &&
            !tagsText.some((tag) => tag.toLowerCase() === newTag.toLocaleLowerCase())
        ) {
            setTagsText((previous) => [...previous, newTag]);
        }
        setTagInput("");
    };

    const handleTagKeyDown = (
        event: KeyboardEvent<HTMLInputElement>
    ) => {
        if (event.key === "Enter") {
            event.preventDefault();
            handleAddTag();
        }
    };

    const handleRemoveTag = (tagToRemove: string) => {
        setTagsText((previous) =>
            previous.filter((tag) => tag !== tagToRemove)
        );
    };

    const handleDone = () => {
        const newComponent: NewComponentData = {
            name: name.trim(),
            type,
            tags: tagsText,
        };

        onDone(newComponent);
    };

    return (
        <div className="edit-component-overlay">
            <div
                className="edit-component-popup"
                data-tour="component-popup"
                role="dialog"
                aria-modal="true"
                aria-labelledby="edit-component-title"
            >
                {/* popup header */}
                <div className="edit-component-header">
                    <h2 id="edit-component-title">
                        {initialData ? "Edit Component" : "Build Component"}
                    </h2>
                    <button
                        className="edit-component-close"
                        onClick={onClose}
                        aria-label="Close popup"
                    >
                        X
                    </button>
                </div>

                {/* component name */}
                <div className="edit-component-field edit-component-name-field">
                    <label htmlFor="component-name-input">
                        Component Name
                    </label>
                    <input
                        id="component-name-input"
                        type="text"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        placeholder="Enter component name"
                    />
                </div>

                {/* word or grammar */}
                <div className="edit-component-field">
                    <label htmlFor="component-type-switch">Term Type</label>
                    <div className="component-type-switch">
                        <span className={type === "word" ? "active" : ""}>
                            Ⓦ Word
                        </span>
                        <button
                            id="component-type-switch"
                            type="button"
                            className={`ios-switch ${type === "grammar" ? "on" : ""}`}
                            onClick={() =>
                                setType(type === "word" ? "grammar" : "word")
                            }
                            role="switch"
                            aria-checked={type === "grammar"}
                            aria-label="Switch between Word and Grammar"
                        >
                        </button>
                        <span className={type === "grammar" ? "active" : ""}>
                            Ⓖ Grammar
                        </span>
                    </div>
                </div>

                {/* tags */}
                <div className="edit-component-field edit-component-tags-field">
                    <label htmlFor="component-tags-input">
                        Associated Tags
                    </label>

                    <div 
                        className="edit-component-tags-input"
                    >
                        <div className="edit-component-tags">
                            {tagsText.map((tag) => (
                                <span className="edit-component-tag" key={tag}>
                                    {tag}
                                    <button
                                        type="button"
                                        onClick={() => handleRemoveTag(tag)}
                                        aria-label={`Remove ${tag} tag`}
                                    >
                                        ×
                                    </button>
                                </span>
                            ))}
                        </div>
                        <input
                            id="component-tags-input"
                            type="text"
                            value={tagInput}
                            onChange={(event) => setTagInput(event.target.value)}
                            onKeyDown={handleTagKeyDown}
                            placeholder="Type a tag and press Enter"
                        />
                    </div>
                </div>

                {/* done button */}
                <div className="edit-component-footer">
                    <button
                        onClick={handleDone}
                        disabled={name.trim() === ""}
                    >
                        Done
                    </button>
                </div>
            </div>
        </div>
    );
}