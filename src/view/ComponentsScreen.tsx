import { useState } from "react";
import { Component } from "./Component";
import EditComponentsScreen, {
    type NewComponentData
} from "./EditComponentScreen";
import "./ComponentsScreen.css";

interface ComponentsScreenProps {
    onLogout: () => void;
    onGenerate: () => void;
    onTutorial: () => void;
}

interface ComponentData extends NewComponentData {
    id: number;
}

export default function ComponentsScreen({
    onLogout,
    onGenerate,
    onTutorial
}: ComponentsScreenProps) {
    const [components, setComponents] = useState<ComponentData[]>([]);

    const [quantities, setQuantities] = useState<Record<number, number>>({});

    const [isPopupOpen, setIsPopupOpen] = useState(false);

    const handleQuantityChange = (id: number, newQuantity: number) => {
        setQuantities((previous) => ({
            ...previous,
            [id]: newQuantity
        }));
    };

    const handleAddComponent = (newComponent: NewComponentData) => {
        const newId = Date.now();

        const componentWithId: ComponentData = {
            id: newId,
            ...newComponent
        };

        setComponents((previous) => [
            ...previous,
            componentWithId
        ]);

        setQuantities((previous) => ({
            ...previous,
            [newId]: 1
        }));

        setIsPopupOpen(false);
    };

    return (
        <div className="components-screen">
            <header className="components-screen-header">
                <h1>Components</h1>
                <button onClick={onLogout}>LOGOUT ⏻</button>
            </header>

            <main className="components-screen-grid">
                {components.map((component) => (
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
                    onClick={() => setIsPopupOpen(true)}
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

            {isPopupOpen && (
                <EditComponentsScreen
                    onClose={() => setIsPopupOpen(false)}
                    onDone={handleAddComponent}
                />
            )}
        </div>
    );
}