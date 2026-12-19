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
    fromAnki: card.ankiPackage !== undefined,
  }));

  const [showCustomCards, setShowCustomCards] = useState(false);

  const [isPopupOpen, setIsPopupOpen] = useState(false);

  const [editComponentId, setEditingComponentId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAddComponent = (newComponent: NewComponentData) => {
    actions.createComponent(
      newComponent.tags,
      newComponent.name,
      newComponent.type,
      newComponent.color,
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
        updated.color,
      );
    }
    setIsPopupOpen(false);
    setEditingComponentId(null);
  };

  const handleDeleteComponent = () => {
    if (editComponentId === null) return;

    const component = CurrentComponents.get(editComponentId)?.[1];
    const confirmed = window.confirm(
      `Are you sure you want to delete ${component ? `"${component.name}"` : "this component"}? This can't be undone.`,
    );
    if (!confirmed) return;

    actions.deleteComponent(editComponentId);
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
    customColor: component.color,
  }));

  // Every tag that exists on card data (imported Anki cards and custom cards).
  // Used for the "Filter by tag" dropdown and to reuse an existing tag's
  // spelling when the user types one.
  const cardTagOptions = [...new Set(customCards.flatMap((card) => card.tags))];

  // Count how often each tag is used across cards and components
  // (case-insensitive, keeping the first spelling seen).
  const tagUsage = new Map<string, { name: string; count: number }>();
  const countTag = (tag: string) => {
    const key = tag.toLowerCase();
    const entry = tagUsage.get(key);
    if (entry) {
      entry.count += 1;
    } else {
      tagUsage.set(key, { name: tag, count: 1 });
    }
  };
  customCards.forEach((card) => card.tags.forEach(countTag));
  componentList.forEach((component) => component.tags.forEach(countTag));

  // the 5 most used tags, ties broken alphabetically
  const popularTags = [...tagUsage.values()]
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, 5)
    .map((entry) => entry.name);

  return (
    <>
      {showCustomCards ? (
        <CustomCardsScreen
          cards={customCards}
          tagOptions={popularTags}
          filterTagOptions={cardTagOptions}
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
            <button
              data-tour="generate"
              onClick={onGenerate}
              disabled={componentList.length === 0}
            >
              Generate
            </button>
          </footer>

          <button className="tutorial-button" onClick={onTutorial} aria-label="Open tutorial">
            ?
          </button>

          {isPopupOpen && (
            <EditComponentsScreen
              tagOptions={popularTags}
              knownTags={cardTagOptions}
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
                        color: component.customColor,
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
