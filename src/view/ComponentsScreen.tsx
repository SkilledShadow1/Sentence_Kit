import { useState, useRef } from "react";
import { Component } from "./Component";
import "./ComponentsScreen.css";
import EditComponentsScreen, {
  type NewComponentData,
} from "./EditComponentScreen";
import CustomCardsScreen, {
  type CustomCardData,
} from "./CustomCardsScreen";

interface ComponentsScreenProps {
  onLogout: () => void;
  onGenerate: () => void;
  onTutorial: () => void;
}

interface ComponentData extends NewComponentData {
  id: number;
  color: string;
}

export default function ComponentsScreen({
  onLogout,
  onGenerate,
  onTutorial,
}: ComponentsScreenProps) {
  const [components, setComponents] = useState<ComponentData[]>([]);

  const [customCards, setCustomCards] = useState<CustomCardData[]>([]);

  const [showCustomCards, setShowCustomCards] = useState(false);

  const [quantities, setQuantities] = useState<Record<number, number>>({});

  const [isPopupOpen, setIsPopupOpen] = useState(false);

  const [editComponentId, setEditingComponentId] = useState<number | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [apkgFile, setApkgFile] = useState<File | null>(null);

  const handleQuantityChange = (id: number, newQuantity: number) => {
    setQuantities((previous) => ({
      ...previous,
      [id]: newQuantity,
    }));
  };

  const handleAddComponent = (newComponent: NewComponentData) => {
    const newId = Date.now();

    const hue = (components.length * 137.508) % 360;
    const color = `hsl(${hue}, 65%, 85%)`;

    const componentWithId: ComponentData = {
      id: newId,
      ...newComponent,
      color: color,
    };

    setComponents((previous) => [...previous, componentWithId]);

    setQuantities((previous) => ({
      ...previous,
      [newId]: 1,
    }));

    setIsPopupOpen(false);
  };

  const handleEditComponent = (updatedComponent: NewComponentData) => {
    setComponents((previous) =>
        previous.map((component) =>
            component.id === editComponentId ? {...component, ...updatedComponent } : component
        )
    );

    setIsPopupOpen(false);
    setEditingComponentId(null);
  };

  const handleDeleteCard = (id: number) => {
    setCustomCards((previous) =>
      previous.filter((card) => card.id != id)
    );
  };

  return (
    <>
      {showCustomCards ? (
        <CustomCardsScreen
          cards={customCards}
          componentOptions={components.map((component) => ({
            id: component.id,
            name: component.name,
            color: component.color,
          }))}
          onBack={() => setShowCustomCards(false)}
          onAddCard={(newCard) => {
            setCustomCards((previous) => [
              ...previous,
              {
                id: Date.now(),
                ...newCard,
              },
            ]);
          }}
          onDeleteCard={handleDeleteCard}
          onUpdateCard={(id, updatedCard) => {
            setCustomCards((previous) =>
             previous.map((card) =>
                card.id === id
                    ? { ...card, ...updatedCard }
                    : card
              )
            );
         }}
        />
      ) : (
        <div className="components-screen">
          <header className="components-screen-header">
            <h1>Components</h1>
            <div className="components-screen-header-buttons">
                <button onClick={() => setShowCustomCards(true)}> 
                  Custom Cards...
                </button>
                <button onClick={() => fileInputRef.current?.click()}>
                  Import File
                  {apkgFile && (
                    <span className="file-selected-icon" title={apkgFile.name}>
                      ✓
                    </span>
                  )}
                </button>
                <button onClick={onLogout}>Logout ⏻</button>
                <input
                  type="file"
                  accept=".apkg"
                  ref={fileInputRef}
                  style={{ display: "none" }}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) {
                      setApkgFile(file);
                    }
                  }}
                />
            </div>
          </header>

          <main className="components-screen-grid">
            {components.map((component) => (
              <Component
                key={component.id}
                name={component.name}
                tags={component.tags}
                type={component.type}
                quantity={quantities[component.id]}
                color={component.color}
                onQuantityChange={(newQuantity) =>
                  handleQuantityChange(component.id, newQuantity)
                }
                onEdit={() => {
                    setEditingComponentId(component.id);
                    setIsPopupOpen(true);
                }}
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
              onClose={() => {
                setIsPopupOpen(false);
                setEditingComponentId(null);
              }}
              onDone={
                editComponentId !== null ? handleEditComponent : handleAddComponent
              }
              initialData={
                editComponentId !== null
                ? (() => {
                        const component = components.find(
                            (component) => component.id === editComponentId
                        );

                        if (!component) return undefined;

                        return {
                            name: component.name,
                            type: component.type,
                            tags: component.tags,
                        };
                })()
                : undefined
              }
            />
          )}
        </div>
      )}
    </>
  );
}
