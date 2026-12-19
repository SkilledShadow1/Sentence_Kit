/**
 * TODO:
 * - Give better signatures to these methods once we know more about the model, try to remove any where possible
 *  - addAnkiAPIFiles
 *  - createComponent
 *  - editComponent
 *  - createTag
 *
 * TODO:
 * - Give a signature for createCustomCard. More details at that method.
 *
 * TODO:
 * - Figure out some sort of premade solution that does what we want as far as emails/accounts/password recoveries. Once we do, edit the following methods accordingly:
 *  - createAccount
 *  - forgotPasswordRequest
 *  - resetPassword
 *
 * Feel free to edit any of these signatures/respective methods if you need some more functionality from them.
 */

import { createContext, useContext, useEffect, useState } from "react";
import { Card, MAX_CARD_TAGS, TypedCard } from "../model/Card";
import { Component } from "../model/Component";
import { SKCollection } from "../model/SKCollection";
import { AnkiApiClient, ComponentApiClient } from "../repository/AnkiApiClient";
import { AnkiFileReader } from "../repository/AnkiPackConnector.ts";

export const SCREEN_STATES = ["Login", "Components", "Practice"] as const;
export type ScreenState = (typeof SCREEN_STATES)[number];

/**
 * Operations the view is allowed to perform on the model (through this, the controller)
 * These methods SHOULD NOT touch the repository, login/logout/etc should go to the model first.
 *
 */
export interface ModelActions {
  /**
   * Login using the specified username and password.
   * @out true - login success
   * @out string - login failure message
   */
  // login(username: string, password: string): true | string;

  /**
   * Logout.
   * @out true - logout success
   * @out false - logout failed
   */
  logout(): boolean;

  /**
   * Create an account.
   * @out true - Account creation succeeded.
   * @out string - Account creation failed, with message as to why.
   */
  // createAccount(email: string, password: string, confirmpassword: string): true | string;

  /**
   * Add Anki API path.
   */
  addAnkiAPIFilepath(APIFile: File): void;

  /**
   * Create component.
   */
  createComponent(tags: string[], name: string, type: "grammar" | "word", color?: string): void;

  /**
   * Edit a component. Tags and name are completely replaced by the ones given by this method.
   * @param tagUID - UID of the component to edit.
   * @note
   */
  editComponent(
    compUID: string,
    tags: string[],
    name: string,
    type: "grammar" | "word",
    color?: string,
  ): void;

  /**
   * Delete a component.
   * @out true - success.
   * @out string - delete failed, error message.
   */
  deleteComponent(compUID: string): void;

  /**
   * Set the number of cards to draw for a component.
   * @out false if the component does not exist or the quantity is invalid.
   */
  setComponentCount(id: string, quantity: number): boolean;

  /**
   * Create a custom card.
   * @note Give this only the details required for sentencekit to properly use this, in the card format specified by AnkiPack.
   */
  createCustomCard(term: string, definition: string, tags: string[]): void;

  /**
   * Edit a custom card. Term, definition and tags are completely replaced; the card keeps its ID.
   */
  editCustomCard(cardUID: string, term: string, definition: string, tags: string[]): void;

  /**
   * Delete a custom card.
   */
  deleteCustomCard(cardUID: string): void;

  /**
   * Send an emial request to the user's email inbox to reset their password.
   */
  // forgotPasswordRequest(email: string): void;

  /**
   * Reset the user's password. Called once the user has recieved an email reset token from their email.
   */
  // resetPassword(email: string, username: string, forgotpasstoken: any): void;

  /**
   * Roll all cards, drawing random terms from the selected components.
   * Results can be accessed in RandomCards.
   */
  rollCards(): void;

  /**
   * Get a component object by its ID.
   */
  getComponent(ID: string): Component | false;

  /**
   * Get a count of a given component object by its ID.
   */
  getComponentCount(ID: string): number | false;

  colorFor(ID: string): string;
}

/**
 * Everything the view needs. Holds state information and ways to change it.
 *
 * Add global state information as necessary. As of right now, I'm not sure how
 * we want to go about changing states.
 */
export interface SentenceKitController {
  // loggedin : bool ?
  // screenstate : Login | Components | Practice | etc?
  // I'm not sure how this ^ would actually work yet, this is all only to interact directly with the model.

  actions: ModelActions;

  // More generic screen states. Add other popups here.
  // Edit the ScreenState type declaration above.
  //CurrentScreenState: ScreenState;
  // Tutorial screens should match the CurrentScreenState as well.
  //TutorialActive: boolean;

  // Current Repository state.
  CurrentAnkiFile: SKCollection;
  CurrentAnkiFileExists: boolean;

  /**
   * Name of the last .apkg file that was successfully imported, or null if none has been.
   * Lives here (not in a screen) so it survives switching between screens.
   */
  ImportedFileName: string | null;

  /**
   * The user's custom cards. Also stored in the SKCollection so components can draw them.
   */
  CustomCards: Card[];

  /**
   * The current components being created by the user.
   * Hashmap connecting the component UID to a tuple consisting of [Component count, Component object]
   */
  CurrentComponents: Map<string, [number, Component]>;
  /**
   * Random cards. Drawn randomly from your current components; draw them again by using actions.RollCards().
   * May be empty or contain erroneous data if you have not called this method.
   */
  RandomCards: Map<string, TypedCard>;

  // note to self: maybe split ModelActions as an interface into ModelActions and RepoActions for readability (even though they still both go through the model!)
  //
}

export const SentenceKitContext = createContext<SentenceKitController | null>(null);

/**
 * I'm going to be honest, this was mostly copy-pasted from GUIBuilder.
 * To my understanding, this accesses the controller from the view (?) and yells at you if you don't have one.
 */
export function useSentenceKitContext(): SentenceKitController {
  const controller = useContext(SentenceKitContext);
  if (!controller) {
    throw new Error("useSentenceKitContext must be used within a <SentenceKitContext.Provider>");
  }
  return controller;
}

/**
 * Make sure every card in the collection also exists in the server repository.
 * Repairs the file if it was deleted or is missing cards. Never deletes anything.
 * @param knownRemote Already-fetched repository cards, to avoid a second GET.
 * @returns How many cards had to be restored.
 */
async function syncRepositoryCards(collection: Card[], knownRemote?: Card[]): Promise<number> {
  const remote = knownRemote ?? (await AnkiApiClient.getCards());
  const missing = collection.filter((card) => !remote.some((existing) => existing.Equals(card)));

  if (missing.length > 0) {
    await AnkiApiClient.addCards(missing);
    console.log(`Restored ${missing.length} card(s) missing from the repository.`);
  }

  return missing.length;
}

/**
 * Delete from the server repository every Anki card that is no longer in the
 * collection, i.e. the ones a newer import replaced. Custom cards are kept.
 * @returns How many cards were deleted.
 */
async function deleteReplacedAnkiCards(collection: Card[]): Promise<number> {
  const current = new Set(collection.map((card) => card.id));
  const remote = await AnkiApiClient.getCards();
  const replaced = remote.filter((card) => card.ankiPackage !== undefined && !current.has(card.id));

  await Promise.all(replaced.map((card) => AnkiApiClient.deleteCard(card.id)));
  return replaced.length;
}

/**
 * Make sure every component in `components` also exists in the server
 * repository. Never deletes anything.
 * @param knownRemote Already-fetched repository components, to avoid a second GET.
 * @returns How many components had to be restored.
 */
async function syncRepositoryComponents(
  components: Component[],
  knownRemote?: Component[],
): Promise<number> {
  const remote = knownRemote ?? (await ComponentApiClient.getComponents());
  const missing = components.filter(
    (component) => !remote.some((existing) => existing.id === component.id),
  );

  if (missing.length > 0) {
    await ComponentApiClient.addComponents(missing);
    console.log(`Restored ${missing.length} component(s) missing from the repository.`);
  }

  return missing.length;
}

/**

 */
export function useDesign(): SentenceKitController {
  const actions: ModelActions = {
    // login: handleLogin,
    logout: handleLogout,
    // createAccount: handleCreateAccount,
    addAnkiAPIFilepath: handleAddAnkiAPIFilepath,
    createComponent: handleCreateComponent,
    editComponent: handleEditComponent,
    deleteComponent: handleDeleteComponent,
    setComponentCount: handleSetComponentCount,
    createCustomCard: handleCreateCustomCard,
    editCustomCard: handleEditCustomCard,
    deleteCustomCard: handleDeleteCustomCard,
    // forgotPasswordRequest: handleForgotPasswordRequest,
    // resetPassword: handleResetPassword,
    getComponent: (id) => {
      return getComponentData(id, 1) as Component | false;
    },
    getComponentCount: (id) => {
      return getComponentData(id, 0) as number | false;
    },
    rollCards: handleRollCards,
    colorFor: handleColorFor,
  };

  //let TutorialActive: boolean = false;
  const CurrentAnkiFile = SKCollection.getInstance();
  const CurrentAnkiFileExists = true;
  //const CurrentComponents: Map<string, [number, Component]> = new Map();

  const [CurrentComponents, setCurrentComponents] = useState<Map<string, [number, Component]>>(
    () => new Map(),
  );

  const [RandomCards, setRandomCards] = useState<Map<string, TypedCard>>(() => new Map());

  const [ImportedFileName, setImportedFileName] = useState<string | null>(null);

  // Cards live in SKCollection (single source of truth, includes imported and
  // custom cards). Bumping this counter re-renders so CustomCards stays in sync.
  const [, forceCardsUpdate] = useState(0);
  const refreshCards = () => forceCardsUpdate((version) => version + 1);
  const CustomCards = CurrentAnkiFile.getCards();

  // Load the persisted repository from the server on startup.
  useEffect(() => {
    AnkiApiClient.getCards().then(
      (cards) => {
        CurrentAnkiFile.addCards(cards);
        // Re-save any collection cards the repository is missing (e.g. deleted file).
        void syncRepositoryCards(CurrentAnkiFile.getCards(), cards).catch((error) =>
          console.error("Failed to sync repository:", error),
        );
        forceCardsUpdate((version) => version + 1);
      },
      (error) => console.error("Failed to load repository from server:", error),
    );
  }, [CurrentAnkiFile]);

  // If the repository file is deleted while the app is open, re-save the
  // in-memory cards when the user returns to the page.
  useEffect(() => {
    const handleFocus = () => {
      void syncRepositoryCards(CurrentAnkiFile.getCards()).catch((error) =>
        console.error("Failed to sync repository:", error),
      );
    };

    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [CurrentAnkiFile]);

  // Load the persisted components from the server on startup.
  useEffect(() => {
    ComponentApiClient.getComponents().then(
      (components) => {
        setCurrentComponents((previous) => {
          const next = new Map(previous);
          for (const component of components) {
            if (!next.has(component.id)) next.set(component.id, [1, component]);
          }
          const localComponents = [...next.values()].map(([, component]) => component);
          // Re-save any local components the repository is missing (e.g. deleted file).
          void syncRepositoryComponents(localComponents, components).catch((error) =>
            console.error("Failed to sync component repository:", error),
          );
          return next;
        });
      },
      (error) => console.error("Failed to load components from server:", error),
    );
  }, []);

  // If the repository file is deleted while the app is open, re-save the
  // in-memory components when the user returns to the page.
  useEffect(() => {
    const handleFocus = () => {
      const localComponents = [...CurrentComponents.values()].map(([, component]) => component);
      void syncRepositoryComponents(localComponents).catch((error) =>
        console.error("Failed to sync component repository:", error),
      );
    };

    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [CurrentComponents]);

  /**
   * Apply a change to a copy of CurrentComponents and save the copy as the new state.
   * Always use this instead of mutating CurrentComponents directly
   */
  function updateComponents(change: (components: Map<string, [number, Component]>) => void): void {
    setCurrentComponents((previous) => {
      const next = new Map(previous);
      change(next);
      return next;
    });
  }

  //let RandomCards: Map<string, TypedCard> = new Map();

  function handleRollCards(): void {
    const rolled = new Map<string, TypedCard>();
    for (const comp of CurrentComponents) {
      const cardCandidates: TypedCard[] = comp[1][1].getListOfFlashcards(CurrentAnkiFile);
      let cardstoadd = comp[1][0];
      while (cardstoadd > 0 && cardCandidates.length > 0) {
        const index = Math.floor(Math.random() * cardCandidates.length);
        const candidate = cardCandidates[index];
        cardCandidates.splice(index, 1); // removes the drawn card so it can't be picked twice
        rolled.set(candidate.id, candidate);
        cardstoadd -= 1;
      }
    }
    setRandomCards(rolled);
  }

  function handleColorFor(id: string): string {
    // a color the user picked for this component wins
    const picked = CurrentComponents.get(id)?.[1].color;
    if (picked) return picked;

    // otherwise generate one
    const index = [...CurrentComponents.keys()].indexOf(id);
    const position = index >= 0 ? index : 0;
    return `hsl(${(position * 137.508) % 360}, 65%, 85%)`;
  }

  function getComponentData(id: string, datapoint: number): number | Component | false {
    if (CurrentComponents.has(id)) {
      return CurrentComponents.get(id)![datapoint];
    }
    return false;
  }

  function handleLogout(): boolean {
    return false;
  }
  /**
  function handleLogin(username: string, password: string): string | true {
    throw new Error("Function not implemented.");
  }

  function handleCreateAccount(
    username: string,
    password: string,
    confirmpassword: string,
  ): string | true {
    throw new Error("Function not implemented.");
  }
  */
  async function handleAddAnkiAPIFilepath(APIFile: File): Promise<void> {
    const previousCards = [...CurrentAnkiFile.getCards()];

    try {
      await AnkiFileReader.readAnkiData(APIFile);
    } catch (error) {
      console.error("Failed to read Anki file:", error);
      return; //the file really didn't load, so no checkmark
    }

    //The cards are in the collection now: show them and the checkmark
    refreshCards();
    setImportedFileName(APIFile.name);

    const newCards = CurrentAnkiFile.getCards().filter(
      (card) => !previousCards.some((previous) => previous.Equals(card)),
    );

    for (const card of newCards) {
      card.addTag(APIFile.name);
    }
    console.log(`Imported ${newCards.length} cards.`);

    //Saving to the server is separate; if it fails, the import itself still worked
    try {
      //Delete the Anki cards this import replaced first, so the sync below can't
      //mistake a stale copy of a card for the new one
      await deleteReplacedAnkiCards(CurrentAnkiFile.getCards());
      //Persist imported cards, and restore any collection cards the repository is missing
      await syncRepositoryCards(CurrentAnkiFile.getCards());
    } catch (error) {
      console.error("Imported, but failed to save to the repository:", error);
    }
  }
  function handleCreateComponent(
    tags: string[],
    name: string,
    type: "grammar" | "word",
    color?: string,
  ): void {
    const component = new Component(name, tags, type, undefined, color);
    updateComponents((components) => {
      components.set(component.id, [1, component]);
    });

    ComponentApiClient.addComponent(component).catch((error) =>
      console.error("Failed to save component:", error),
    );
  }

  function handleEditComponent(
    compUID: string,
    tags: string[],
    name: string,
    type: "grammar" | "word",
    color?: string,
  ): void {
    const newComponent = new Component(name, tags, type, compUID, color);
    updateComponents((components) => {
      const count = components.get(compUID)?.[0] ?? 1;
      components.set(compUID, [count, newComponent]);
    });

    ComponentApiClient.updateComponent(newComponent).catch((error) =>
      console.error("Failed to update component:", error),
    );
  }

  function handleSetComponentCount(id: string, quantity: number): boolean {
    if (!Number.isInteger(quantity) || quantity < 0 || !CurrentComponents.has(id) || quantity > 50) {
      return false;
    }

    updateComponents((components) => {
      const componentEntry = components.get(id);
      if (componentEntry) {
        components.set(id, [quantity, componentEntry[1]]);
      }
    });

    return true;
  }

  function handleDeleteComponent(compUID: string): void {
    updateComponents((components) => {
      components.delete(compUID);
    });

    ComponentApiClient.deleteComponent(compUID).catch((error) =>
      console.error("Failed to delete component:", error),
    );
  }

  async function handleCreateCustomCard(
    term: string,
    definition: string,
    tags: string[],
  ): Promise<void> {
    //The popup stops the user at the limit; cap here too so Card never throws
    tags = tags.slice(0, MAX_CARD_TAGS);
    const newCard = new Card({ term, definition, tags });

    CurrentAnkiFile.addCard(newCard);

    refreshCards();

    //Persist the new card (and restore any others the repository is missing)
    await syncRepositoryCards(CurrentAnkiFile.getCards());
  }

  function handleEditCustomCard(
    cardUID: string,
    term: string,
    definition: string,
    tags: string[],
  ): void {
    //The popup stops the user at the limit; cap here too so Card never throws
    tags = tags.slice(0, MAX_CARD_TAGS);
    //build a replacement card that keeps the same ID.
    const updated = Card.fromRecord({ id: cardUID, term, definition, tags });
    CurrentAnkiFile.removeCard(cardUID);
    CurrentAnkiFile.addCard(updated);
    refreshCards();
    AnkiApiClient.updateCard(updated)
      .catch((error) => console.error("Failed to update custom card:", error))
      .then(() => syncRepositoryCards(CurrentAnkiFile.getCards()))
      .catch((error) => console.error("Failed to sync repository:", error));
  }

  function handleDeleteCustomCard(cardUID: string): void {
    CurrentAnkiFile.removeCard(cardUID);
    refreshCards();
    AnkiApiClient.deleteCard(cardUID)
      .catch((error) => console.error("Failed to delete custom card:", error))
      .then(() => syncRepositoryCards(CurrentAnkiFile.getCards()))
      .catch((error) => console.error("Failed to sync repository:", error));
  }
  /** 
  function handleForgotPasswordRequest(email: string): void {
    throw new Error("Function not implemented.");
  }

  function handleResetPassword(email: string, username: string, forgotpasstoken: any): void {
    throw new Error("Function not implemented.");
  }
  */
  // Final return statement, creating the controller. Add all other state info relevant to the model here.
  return {
    actions,
    CurrentAnkiFile,
    CurrentAnkiFileExists,
    CurrentComponents,
    RandomCards,
    ImportedFileName,
    CustomCards,
  };
}
