import { useState, useRef } from "react";
import { Component } from "./Component";
import "./ComponentsScreen.css";
import EditComponentsScreen, {
  type NewComponentData,
} from "./EditComponentScreen";
import CustomCardsScreen, { type CustomCardData } from "./CustomCardsScreen";
import { useSentenceKitContext } from "../controller/useDesign";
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
  const { CurrentComponents, actions, ImportedFileName, CustomCards } =
    useSentenceKitContext();

  // Tags may come back from the controller as a Map (tag -> data), a Set, or
  // an array; always turn them into a plain array of tag names for the view.
  const toTagNames = (tags: unknown): string[] => {
    if (tags instanceof Map) return [...tags.keys()].map(String);
    if (tags instanceof Set) return [...tags].map(String);
    if (Array.isArray(tags)) {
      return tags.map((tag) =>
        typeof tag === "string" ? tag : String(tag?.name ?? tag),
      );
    }
    return [];
  };

  // Convert the controller's Card objects into the shape CustomCardsScreen displays.
  const cardValues: any[] =
    CustomCards instanceof Map
      ? [...CustomCards.values()]
      : [...(CustomCards as Iterable<any>)];
  const customCards: CustomCardData[] = cardValues.map((card) => ({
    id: card.id,
    term: card.term,
    definition: card.definition,
    tags: toTagNames(card.tags),
  }));

  const [showCustomCards, setShowCustomCards] = useState(false);

  const [isPopupOpen, setIsPopupOpen] = useState(false);

  const [editComponentId, setEditingComponentId] = useState<string | null>(
    null,
  );

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAddComponent = (newComponent: NewComponentData) => {
    actions.createComponent(
      newComponent.tags,
      newComponent.name,
      newComponent.type,
    );
    setIsPopupOpen(false);
    if (tutorialStep === "component-popup") {
      onTutorialStepChange("component-cards");
    }
  };

  const handleEditComponent = (updated: NewComponentData) => {
    if (editComponentId !== null) {
      actions.editComponent(
        editComponentId,
        updated.tags,
        updated.name,
        updated.type,
      );
    }
    setIsPopupOpen(false);
    setEditingComponentId(null);
  };

  //flatten the controller's map into a plain array the JSX can render
  const componentList = [...CurrentComponents.entries()].map(
    ([id, [count, component]]) => ({
      id,
      count,
      name: component.name,
      type: component.type,
      tags: [...component.tags.keys()],
      color: actions.colorFor(component.id),
    }),
  );

  const tagOptions = [
    ...new Set(componentList.flatMap((component) => component.tags)),
  ];

  // for the custom cards filter: component tags plus any tags used on cards
  const filterTagOptions = [
    ...new Set([...tagOptions, ...customCards.flatMap((card) => card.tags)]),
  ];


  return (
    <>
      {showCustomCards ? (
        <CustomCardsScreen
          cards={customCards}
          tagOptions={tagOptions}
          filterTagOptions={filterTagOptions}
          onBack={() => setShowCustomCards(false)}
          onAddCard={(newCard) =>
            actions.createCustomCard(
              newCard.term,
              newCard.definition,
              newCard.tags,
            )
          }
          onDeleteCard={(id) => actions.deleteCustomCard(id)}
          onUpdateCard={(id, updatedCard) =>
            actions.editCustomCard(
              id,
              updatedCard.term,
              updatedCard.definition,
              updatedCard.tags,
            )
          }
        />
      ) : (
        <div className="components-screen">
          <header className="components-screen-header">
            <h1>Components</h1>
            <div className="components-screen-header-buttons">
              <button
                data-tour="custom-cards"
                onClick={() => setShowCustomCards(true)}
              >
                Custom Cards...
              </button>
              <button
                data-tour="import-file"
                onClick={() => fileInputRef.current?.click()}
              >
                Import File
                {ImportedFileName && (
                  <span className="file-selected-icon" title={ImportedFileName}>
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
                    actions.addAnkiAPIFilepath(file);
                  }
                }}
              />
            </div>
          </header>

          <main className="components-screen-grid">
            {componentList.map((component) => (
              <div
                key={component.id}
                data-tour="component-card"
                className="component-tour-target"
              >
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

                if (tutorialStep === "component-popup") {
                  onTutorialStepChange("add-component");
                }
              }}
              onDone={
                editComponentId !== null
                  ? handleEditComponent
                  : handleAddComponent
              }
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
