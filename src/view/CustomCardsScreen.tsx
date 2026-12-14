import { useState } from "react";
import "./CustomCardsScreen.css";
import AddCustomCardPopup, {
  type NewCustomCardData,
} from "./AddCustomCardPopup";

export interface CustomCardData {
    id: string;
    term: string;
    definition: string;
    tags: string[];
}

interface CustomCardsScreenProps {
    cards: CustomCardData[];
    tagOptions: string[];
    filterTagOptions?: string[];
    onBack: () => void;
    onAddCard: (card: NewCustomCardData) => void;
    onDeleteCard: (id: string) => void;
    onUpdateCard: (id: string, card: NewCustomCardData) => void;
}

export default function CustomCardsScreen({
    cards,
    tagOptions,
    filterTagOptions,
    onBack,
    onAddCard,
    onDeleteCard,
    onUpdateCard
}: CustomCardsScreenProps) {
    const [isAddPopupOpen, setIsAddPopupOpen] = useState(false);

    const [editingCardId, setEditingCardId] = useState<string | null>(null);

    const [selectedTag, setSelectedTags] = useState("all");

    const [searchText, setSearchText] = useState("");

    const filteredCards = cards.filter((card) => {
        const matchesTag =
            selectedTag === "all" || card.tags.includes(selectedTag);

        const search = searchText.toLowerCase().trim();

        const matchesSearch =
            card.term.toLowerCase().includes(search) ||
            card.definition.toLowerCase().includes(search);

        return matchesTag && matchesSearch;
    });

    return (
        <div className="custom-cards-screen">
            <header className="custom-cards-header">
                <div className="custom-cards-title">
                    <button
                        className="custom-cards-back-button"
                        onClick={onBack}
                        aria-label="Back to Components Screen"
                    >
                        ⬅︎
                    </button>
                    <h1>Custom Cards</h1>
                </div>
                <button 
                    className="custom-cards-add-button"
                    onClick={() => {
                        setEditingCardId(null);
                        setIsAddPopupOpen(true);
                    }}
                >
                    + Add Card
                </button>
            </header>

            <div className="custom-cards-search">
                <input
                    type="text"
                    placeholder="Search cards..."
                    aria-label="Search cards"
                    value={searchText}
                    onChange={(event) => setSearchText(event.target.value)}
                />
            </div>

            <div className="custom-cards-filter">
                <label htmlFor="tag-filter">Filter by tag</label>
                <select
                    id="tag-filter"
                    value={selectedTag}
                    onChange={(event) => setSelectedTags(event.target.value)}
                >
                    <option value="all">All Tags</option>
                    {(filterTagOptions ?? tagOptions).map((tag) => (
                        <option key={tag} value={tag}>
                            {tag}
                        </option>
                    ))}
                </select>
            </div>

            <main className="custom-cards-list">
                {filteredCards.length === 0 ? (
                    <div className="custom-cards-empty">
                        <h2>No custom cards yet</h2>
                        <p>Add your first card to get started!</p>
                    </div>
                ) : (
                    filteredCards.map((card) => (
                        <div className="custom-card" key={card.id}>
                            <div className="custom-card-content">
                                <h2>{card.term}</h2>
                                <p>{card.definition}</p>

                                <div className="custom-card-components">
                                    <strong>Tags</strong>
                                    <div className="custom-card-component-tags">
                                        {card.tags.map((tagName) => (
                                            <span key={tagName}>{tagName}</span>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="custom-card-actions">
                                <button 
                                    aria-label={`Edit ${card.term}`}
                                    onClick={() => setEditingCardId(card.id)}
                                >
                                    ✏️
                                </button>
                                <button 
                                    aria-label={`Delete ${card.term}`}
                                    onClick={() => onDeleteCard(card.id)}
                                >
                                    🗑️
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </main>

            {(isAddPopupOpen || editingCardId !== null) && (
                <AddCustomCardPopup
                    tagOptions={tagOptions}
                    initialData={
                        editingCardId !== null
                        ? cards.find((card) => card.id === editingCardId)
                        : undefined
                    }
                    onClose={() => {
                        setIsAddPopupOpen(false);
                        setEditingCardId(null);
                    }}
                    onDone={(newCard) => {
                        if (editingCardId !== null) {
                            onUpdateCard(editingCardId, newCard);
                        } else {
                            onAddCard(newCard);
                        }

                        setIsAddPopupOpen(false);
                        setEditingCardId(null);
                    }}
                />
            )}
        </div>
    );
}