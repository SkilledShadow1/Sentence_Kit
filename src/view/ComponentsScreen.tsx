import { useState } from "react";
import { Component } from "./Component";
import "./ComponentsScreen.css";

interface ComponentsScreenProps {
    onLogout: () => void;
    onGenerate: () => void;
    onTutorial: () => void;
}

interface ComponentData {
    id: number;
    name: string;
    tags: string[];
    type: "word" | "grammar";
}

/* sample components made just to test the layout, will remove these later */
const exampleComponents: ComponentData[] = [
    { id: 1, name: "Tense", tags: ["Tense - Easy"], type: "grammar" },
    { id: 2, name: "Pronoun", tags: ["Pronoun - Personal", "Pronoun"], type: "word" },
    { id: 3, name: "Verb", tags: ["Verb - Difficult"], type: "word" },
    { id: 4, name: "Noun", tags: ["Noun"], type: "word" },
    { id: 5, name: "Adjective", tags: ["Adjective"], type: "word" },
];

export default function ComponentsScreen({
    onLogout,
    onGenerate,
    onTutorial
}: ComponentsScreenProps) {
    const [quantities, setQuantities] = useState<Record<number, number>>({
        1: 1,
        2: 1,
        3: 2,
        4: 1,
        5: 1
    });

    const handleQuantityChange = (id: number, newQuantity: number) => {
        setQuantities((previous) => ({
            ...previous,
            [id]: newQuantity
        }));
    };

    return (
        <div className="components-screen">
            <header className="components-screen-header">
                <h1>Components</h1>
                <button onClick={onLogout}>LOGOUT ⏻</button>
            </header>

            <main className="components-screen-grid">
                {exampleComponents.map((component) => (
                    <Component
                        key={component.id}
                        name={component.name}
                        tags={component.tags}
                        type={component.type}
                        quantity={quantities[component.id]}
                        onQuantityChange={(newQuantity) => handleQuantityChange(component.id, newQuantity)}
                    />
                ))}

                <button
                    className="add-component-button"
                    onClick={() => alert("Add component clicked!")}
                    aria-label="Add component"
                >
                    +
                </button>
            </main>

            <footer className="components-screen-footer">
                <button onClick={onGenerate}>Generate</button>
            </footer>

            <button
                className="tutorial-button"
                onClick={onTutorial}
                aria-label="Open tutorial"
            >
                ?
            </button>
        </div>
    );
}