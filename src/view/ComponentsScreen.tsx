import { useRef, useState } from "react";
import { useSentenceKitContext } from "../controller/useDesign";
import { Component } from "./Component";
import "./ComponentsScreen.css";
import CustomCardsScreen, { type CustomCardData } from "./CustomCardsScreen";
import EditComponentsScreen, { type NewComponentData } from "./EditComponentScreen";
import type { TutorialStepId } from "./Tutorial";

interface ComponentsScreenProps {
  onLogout: () => void;
  onGenerate: () => void;
  onTutorial: () => void;
  tutorialStep: TutorialStepId;
  onTutorialStepChange: (step: TutorialStepId) => void;
}

export default function ComponentsScreen({
  onLogout,
  onGenerate,
  onTutorial,
  tutorialStep,
  onTutorialStepChange,
}: ComponentsScreenProps) {
  const { CurrentComponents, actions, ImportedFileName, CustomCards } = useSentenceKitContext();

  const toTagNames = (tags: unknown): string[] => {
    if (tags instanceof Map) return [...tags.keys()].map(String);
    if (tags instanceof Set) return [...tags].map(String);
    if (Array.isArray(tags)) {
      return tags.map((tag) => (typeof tag === "string" ? tag : String(tag?.name ?? tag)));
    }
    return [];
  };

  const customCards: CustomCardData[] = CustomCards.map((card) => ({
    id: card.id,
    term: card.term,
    definition: card.definition,
    tags: toTagNames(card.tags),
  }));

  const [showCustomCards, setShowCustomCards] = useState(false);

  const [isPopupOpen, setIsPopupOpen] = useState(false);

  const [editComponentId, setEditingComponentId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAddComponent = (newComponent: NewComponentData) => {
    actions.createComponent(newComponent.tags, newComponent.name, newComponent.type);
    setIsPopupOpen(false);
    if (tutorialStep === "component-popup") {
      onTutorialStepChange("component-cards");
    }
  };

  const handleEditComponent = (updated: NewComponentData) => {
    if (editComponentId !== null) {
      actions.editComponent(editComponentId, updated.tags, updated.name, updated.type);
    }
    setIsPopupOpen(false);
    setEditingComponentId(null);
  };

  const handleDeleteComponent = () => {
    if (editComponentId !== null) {
      actions.deleteComponent(editComponentId);
    }
    setIsPopupOpen(false);
    setEditingComponentId(null);
  };

  const componentList = [...CurrentComponents.entries()].map(([id, [count, component]]) => ({
    id,
    count,
    name: component.name,
    type: component.type,
    tags: [...component.tags.keys()],
    color: actions.colorFor(component.id),
  }));

  // The tags offered as suggestions (when adding/editing a card or building a
  // component) are the tags actually used on card data, not component data:
  // components are built by picking from tags that exist on cards, not the
  // other way around.
  const cardTagOptions = [...new Set(customCards.flatMap((card) => card.tags))];

  return (
    <>
      {showCustomCards ? (
        <CustomCardsScreen
          cards={customCards}
          tagOptions={cardTagOptions}
          onBack={() => setShowCustomCards(false)}
          onAddCard={(newCard) =>
            actions.createCustomCard(newCard.term, newCard.definition, newCard.tags)
          }
          onDeleteCard={(id) => actions.deleteCustomCard(id)}
          onUpdateCard={(id, updatedCard) =>
            actions.editCustomCard(id, updatedCard.term, updatedCard.definition, updatedCard.tags)
          }
        />
      ) : (
        <div className="components-screen">
          <header className="components-screen-header">
            <h1>Components</h1>
            <div className="components-screen-header-buttons">
              <button data-tour="custom-cards" onClick={() => setShowCustomCards(true)}>
                Cards
              </button>
              <button data-tour="import-file" onClick={() => fileInputRef.current?.click()}>
                Import File
                {ImportedFileName && (
                  <span className="file-selected-icon" title={ImportedFileName}>
                    ✓
                  </span>
                )}
              </button>
              <button
                onClick={onLogout}
                disabled={true}
                style={{ opacity: 0.5, cursor: "not-allowed" }}
              >
                Logout ⏻
              </button>
              <input
                type="file"
                accept=".apkg,.json"
                ref={fileInputRef}
                style={{ display: "none" }}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) {
                    actions.addAnkiAPIFilepath(file);
                  }
                }}
              />
            </div>
          </header>

          <main className="components-screen-grid">
            {componentList.map((component) => (
              <div key={component.id} data-tour="component-card" className="component-tour-target">
                <Component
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
              </div>
            ))}

            <button
              className="add-component-button"
              data-tour="add-component"
              onClick={() => {
                setEditingComponentId(null);
                setIsPopupOpen(true);

                if (tutorialStep === "add-component") {
                  onTutorialStepChange("component-popup");
                }
              }}
              aria-label="Add component"
            >
              +
            </button>
          </main>

          <footer className="components-screen-footer">
            <button data-tour="generate" onClick={onGenerate}>
              Generate
            </button>
          </footer>

          <button className="tutorial-button" onClick={onTutorial} aria-label="Open tutorial">
            ?
          </button>

          {isPopupOpen && (
            <EditComponentsScreen
              tagOptions={cardTagOptions}
              onClose={() => {
                setIsPopupOpen(false);
                setEditingComponentId(null);

                if (tutorialStep === "component-popup") {
                  onTutorialStepChange("add-component");
                }
              }}
              onDone={editComponentId !== null ? handleEditComponent : handleAddComponent}
              onDelete={handleDeleteComponent}
              initialData={
                editComponentId !== null
                  ? (() => {
                      const component = componentList.find(
                        (component) => component.id === editComponentId,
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
