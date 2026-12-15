import { useState, type KeyboardEvent } from "react";

export interface NewComponentData {
  name: string;
  tags: string[];
  type: "word" | "grammar";
}

interface EditComponentsScreenProps {
  // The tags offered as suggestions: the tags actually used on card data,
  // same list (and same picking experience) as the Cards' Add Card popup.
  tagOptions: string[];
  onClose: () => void;
  onDone: (component: NewComponentData) => void;
  // No component id here: NewComponentData doesn't carry one, and the parent
  // already knows which component is being edited (if any).
  onDelete: () => void;
  initialData?: NewComponentData;
}

export default function EditComponentsScreen({
  tagOptions,
  onClose,
  onDone,
  onDelete,
  initialData,
}: EditComponentsScreenProps) {
  const [name, setName] = useState(initialData?.name ?? "");
  const [type, setType] = useState<"word" | "grammar">(initialData?.type ?? "word");
  const [tagsText, setTagsText] = useState<string[]>(initialData?.tags ?? []);
  const [tagInput, setTagInput] = useState("");

  const handleTagToggle = (tagName: string) => {
    setTagsText((previous) =>
      previous.includes(tagName)
        ? previous.filter((tag) => tag !== tagName)
        : [...previous, tagName],
    );
  };

  const handleAddTag = () => {
    const newTag = tagInput.trim();
    if (
      newTag !== "" &&
      !tagsText.some((tag) => tag.toLowerCase() === newTag.toLocaleLowerCase())
    ) {
      // reuse the existing spelling if this tag already exists
      const existing = tagOptions.find((tag) => tag.toLowerCase() === newTag.toLowerCase());
      setTagsText((previous) => [...previous, existing ?? newTag]);
    }
    setTagInput("");
  };

  const handleTagKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handleAddTag();
    }
  };

  // existing tags that haven't been picked yet
  const availableTags = tagOptions.filter((tag) => !tagsText.includes(tag));

  const handleDelete = () => {
    onDelete();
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
          <h2 id="edit-component-title">{initialData ? "Edit Component" : "Build Component"}</h2>
          <button className="edit-component-close" onClick={onClose} aria-label="Close popup">
            X
          </button>
        </div>

        {/* component name */}
        <div className="edit-component-field edit-component-name-field">
          <label htmlFor="component-name-input">Component Name</label>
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
            <span className={type === "word" ? "active" : ""}>Ⓦ Word</span>
            <button
              id="component-type-switch"
              type="button"
              className={`ios-switch ${type === "grammar" ? "on" : ""}`}
              onClick={() => setType(type === "word" ? "grammar" : "word")}
              role="switch"
              aria-checked={type === "grammar"}
              aria-label="Switch between Word and Grammar"
            ></button>
            <span className={type === "grammar" ? "active" : ""}>Ⓖ Grammar</span>
          </div>
        </div>

        {/* tags */}
        <div className="edit-component-field edit-component-tags-field">
          <label htmlFor="component-tags-input">Associated Tags</label>

          <div className="edit-component-tags-input">
            {tagsText.length > 0 && (
              <div className="edit-component-tags">
                {tagsText.map((tag) => (
                  <span className="edit-component-tag" key={tag}>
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
              id="component-tags-input"
              type="text"
              value={tagInput}
              onChange={(event) => setTagInput(event.target.value)}
              onKeyDown={handleTagKeyDown}
              placeholder="Type a tag and press Enter, or click one below"
            />

            {availableTags.length > 0 && (
              <div className="edit-component-suggested-tags">
                {availableTags.map((tag) => (
                  <button
                    type="button"
                    className="edit-component-suggested-tag"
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

        {/* delete / done buttons */}
        <div className="edit-component-footer">
          {initialData && (
            <button className="edit-component-delete" onClick={handleDelete}>
              Delete
            </button>
          )}
          <button onClick={handleDone} disabled={name.trim() === ""}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
