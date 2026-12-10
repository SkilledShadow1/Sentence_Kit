import { useState, useRef } from "react";
import { Component } from "./Component";
import "./ComponentsScreen.css";
import EditComponentsScreen, {
  type NewComponentData,
} from "./EditComponentScreen";
import CustomCardsScreen, {
  type CustomCardData,
} from "./CustomCardsScreen";
import { useSentenceKitContext } from "../controller/useDesign";



interface ComponentsScreenProps {
  onLogout: () => void;
  onGenerate: () => void;
  onTutorial: () => void;
}

const colorFor = (index: number) => `hsl(${(index * 137.508) % 360}, 65%, 85%)`;

export default function ComponentsScreen({
  onLogout,
  onGenerate,
  onTutorial,
}: ComponentsScreenProps) {
  const { CurrentComponents, actions } = useSentenceKitContext();

  const [customCards, setCustomCards] = useState<CustomCardData[]>([]);

  const [showCustomCards, setShowCustomCards] = useState(false);

  const [isPopupOpen, setIsPopupOpen] = useState(false);

  const [editComponentId, setEditingComponentId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [apkgFile, setApkgFile] = useState<File | null>(null);

  const handleAddComponent = (newComponent: NewComponentData) => {
    actions.createComponent(newComponent.tags, newComponent.name, newComponent.type);
    setIsPopupOpen(false);
  };

  const handleEditComponent = (updated: NewComponentData) => {
    if (editComponentId !== null) {
      actions.editComponent(editComponentId, updated.tags, updated.name, updated.type);
    }
    setIsPopupOpen(false);
    setEditingComponentId(null);
  };

  //flatten the controller's map into a plain array the JSX can render
  const componentList = [...CurrentComponents.entries()].map(
    ([id, [count, component]], index) => ({
      id,
      count,
      name: component.name,
      type: component.type,
      tags: [...component.tags.keys()],
      color: colorFor(index),
    }),
  );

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
          componentOptions={componentList.map((component) => ({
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
            {componentList.map((component) => (
              <Component
                key={component.id}
                name={component.name}
                tags={component.tags}
                type={component.type}
                quantity={component.count}
                color={component.color}
                onQuantityChange={(newQuantity) =>
                  actions.setComponentCount(component.id, newQuantity)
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
                        const component = componentList.find(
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
