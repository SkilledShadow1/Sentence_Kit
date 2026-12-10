import { useState } from "react";
import "./CustomCardsScreen.css";
import AddCustomCardPopup, {
  type NewCustomCardData,
} from "./AddCustomCardPopup";

export interface CustomCardData {
    id: number;
    term: string;
    translation: string;
    componentIds: number[];
}

interface CustomCardsScreenProps {
    cards: CustomCardData[];
    componentOptions: {
        id: number;
        name: string;
        color: string;
    }[];
    onBack: () => void;
    onAddCard: (card: NewCustomCardData) => void;
    onDeleteCard: (id: number) => void;
    onUpdateCard: (id: number, card: NewCustomCardData) => void;
}

export default function CustomCardsScreen({
    cards,
    componentOptions,
    onBack,
    onAddCard,
    onDeleteCard,
    onUpdateCard
}: CustomCardsScreenProps) {
    const [isAddPopupOpen, setIsAddPopupOpen] = useState(false);

    const [editingCardId, setEditingCardId] = useState<number | null>(null);

    const [selectedComponentId, setSelectedComponentId] = useState("all");

    const [searchText, setSearchText] = useState("");

    const filteredCards = cards.filter((card) => {
        const matchesComponent =
            selectedComponentId === "all" || card.componentIds.includes(Number(selectedComponentId));

        const search = searchText.toLowerCase().trim();

        const matchesSearch =
            card.term.toLowerCase().includes(search) ||
            card.translation.toLowerCase().includes(search);

        return matchesComponent && matchesSearch;
    });

    return (
        <div className="custom-cards-screen">
            <header className="custom-cards-header">
                <div className="custom-cards-title">
                    <button onClick={onBack} aria-label="Back to Components Screen">
                        <span className="back-arrow">⬅︎</span>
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
                <label htmlFor="component-filter">
                    Filter by component
                </label>
                <select 
                    id="component-filter"
                    value={selectedComponentId}
                    onChange={(event) => setSelectedComponentId(event.target.value)}
                >
                    <option value="all">All Components</option>
                    {componentOptions.map((component) => (
                        <option key={component.id} value={component.id}>
                            {component.name}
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
                                <p>{card.translation}</p>

                                <div className="custom-card-components">
                                    <strong>Components</strong>
                                    <div className="custom-card-component-tags">
                                        {card.componentIds.map((id) => {
                                            const component = componentOptions.find(
                                                (option) => option.id === id
                                            );
                                            return component ? (
                                                <span 
                                                    key={id}
                                                    style={{backgroundColor: component.color}}
                                                >{component.name}</span>
                                            ) : null;
                                        })}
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
                    componentOptions={componentOptions}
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