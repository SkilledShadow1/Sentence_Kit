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

import { createContext, useContext } from "react";
import { Card, TypedCard } from "../model/Card";
import { Component } from "../model/Component";
import { SKCollection } from "../model/SKCollection";
import { AnkiFileReader } from "../repository/AnkiPackConnector";
import {useState} from "react";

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
  login(username: string, password: string): true | string;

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
  createAccount(
    email: string,
    password: string,
    confirmpassword: string,
  ): true | string;

  /**
   * Add Anki API path.
   */
  addAnkiAPIFilepath(APIFile: File): void;

  /**
   * Create component.
   */
  createComponent(tags: string[], name: string, type: "grammar" | "word"): void;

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
  editCustomCard(
    cardUID: string,
    term: string,
    definition: string,
    tags: string[],
  ): void;

  /**
   * Delete a custom card.
   */
  deleteCustomCard(cardUID: string): void;

  /**
   * Create a custom tag.
   * I don't know how we want to do this yet.
   */
  createCustomTag(a: any): void;

  /**
   * Delete a user-defined tag.
   * This assumes that our custom tags have a UID we can reference.
   */
  deleteCustomTag(customtagUID: any): void;

  /**
   * Assign a tag to a card.
   */
  assignTagToCard(cardUID: string, a: any): void;

  /**
   * Send an emial request to the user's email inbox to reset their password.
   */
  forgotPasswordRequest(email: string): void;

  /**
   * Reset the user's password. Called once the user has recieved an email reset token from their email.
   */
  resetPassword(email: string, username: string, forgotpasstoken: any): void;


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

export const SentenceKitContext = createContext<SentenceKitController | null>(
  null,
);

/**
 * I'm going to be honest, this was mostly copy-pasted from GUIBuilder.
 * To my understanding, this accesses the controller from the view (?) and yells at you if you don't have one.
 */
export function useSentenceKitContext(): SentenceKitController {
  const controller = useContext(SentenceKitContext);
  if (!controller) {
    throw new Error(
      "useSentenceKitContext must be used within a <SentenceKitContext.Provider>",
    );
  }
  return controller;
}

/**
  
 */
export function useDesign(): SentenceKitController {

  const actions: ModelActions = {
    login: handleLogin,
    logout: handleLogout,
    createAccount: handleCreateAccount,
    addAnkiAPIFilepath: handleAddAnkiAPIFilepath,
    createComponent: handleCreateComponent,
    editComponent: handleEditComponent,
    deleteComponent: handleDeleteComponent,
    setComponentCount: handleSetComponentCount,
    createCustomCard: handleCreateCustomCard,
    editCustomCard: handleEditCustomCard,
    deleteCustomCard: handleDeleteCustomCard,
    createCustomTag: handleCreateCustomTag,
    deleteCustomTag: handleDeleteCustomTag,
    assignTagToCard: handleAssignTagToCard,
    forgotPasswordRequest: handleForgotPasswordRequest,
    resetPassword: handleResetPassword,
    getComponent: (id) => {
      return getComponentData(id, 1) as Component | false;
    },
    getComponentCount: (id) => {
      return getComponentData(id, 0) as number | false;
    },
    rollCards: handleRollCards,
  };

  //let TutorialActive: boolean = false;
  let CurrentAnkiFile = SKCollection.getInstance();
  let CurrentAnkiFileExists = true;
  //const CurrentComponents: Map<string, [number, Component]> = new Map();

  const [CurrentComponents, setCurrentComponents] = 
  useState<Map<string, [number, Component]>>(() => new Map());

  const [RandomCards, setRandomCards] =
  useState<Map<string, TypedCard>>(() => new Map());

  const [ImportedFileName, setImportedFileName] = useState<string | null>(null);

  const [CustomCards, setCustomCards] = useState<Card[]>([]);

  /**
   * Apply a change to a copy of CurrentComponents and save the copy as the new state.
   * Always use this instead of mutating CurrentComponents directly
   */
  function updateComponents(
    change: (components: Map<string, [number, Component]>) => void,
  ): void {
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
      const cardCandidates : TypedCard[] = comp[1][1].getListOfFlashcards(CurrentAnkiFile)
      let cardstoadd = comp[1][0];
      while(cardstoadd > 0 && cardCandidates.length > 0) {
        const index = Math.floor(Math.random() * cardCandidates.length)
        const candidate = cardCandidates[index]
        cardCandidates.splice(index, 1) // removes the drawn card so it can't be picked twice
        rolled.set(candidate.id, candidate);
        cardstoadd -= 1
      }
    }
    setRandomCards(rolled);
  }

  

  function getComponentData(
    id: string,
    datapoint: number,
  ): number | Component | false {
    if (CurrentComponents.has(id)) {
      return CurrentComponents.get(id)![datapoint];
    }
    return false;
  }

  function handleLogout(): boolean {
    return false;
  }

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

  function handleAddAnkiAPIFilepath(APIFile: File): void {
    // Try to load the selected Anki file.
    AnkiFileReader.readAnkiData(APIFile).then(
      (value) => {
        CurrentAnkiFile = value;
        CurrentAnkiFileExists = true;
        setImportedFileName(APIFile.name);
      },
      () => {
        // The anki file could not be read for some reason, panic.
        CurrentAnkiFileExists = false;
      },
    );
  }

  function handleCreateComponent(
    tags: string[],
    name: string,
    type: "grammar" | "word",
  ): void {
    const component = new Component(name, tags, type);
    updateComponents((components) => {
      components.set(component.id, [1, component]);
    });
  }

  function handleEditComponent(
    compUID: string,
    tags: string[],
    name: string,
    type: "grammar" | "word",
  ): void {
    const newComponent = new Component(name, tags, type, compUID);
    updateComponents((components) => {
      const count = components.get(compUID)?.[0] ?? 1;
      components.set(compUID, [count, newComponent]);
    });
  }

  function handleSetComponentCount(id: string, quantity: number): boolean {
    if (!Number.isInteger(quantity) || quantity < 0 || !CurrentComponents.has(id)) {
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
  }

  function handleCreateCustomCard(
    term: string, 
    definition: string, 
    tags: string[]
  ): void {
    const newCard = new Card({term, definition, tags, isCustom: true});
    if (CurrentAnkiFile.addCard(newCard).status === "added") {
      setCustomCards((previous) => [...previous, newCard]);
    }
  }

  function handleEditCustomCard(
    cardUID: string,
    term: string,
    definition: string,
    tags: string[],
  ): void {
    //build a replacement card that keeps the same ID.
    const updated = Card.fromRecord({ id: cardUID, term, definition, tags });
    updated.isCustom = true;
    CurrentAnkiFile.removeCard(cardUID);
    CurrentAnkiFile.addCard(updated);
    setCustomCards((previous) =>
      previous.map((card) => (card.id === cardUID ? updated : card)),
    );
  }

  function handleDeleteCustomCard(cardUID: string): void {
    CurrentAnkiFile.removeCard(cardUID);
    setCustomCards((previous) => previous.filter((card) => card.id !== cardUID));
  }

  function handleCreateCustomTag(a: any): void {
    throw new Error("Function not implemented.");
  }

  function handleDeleteCustomTag(customtagUID: any): void {
    throw new Error("Function not implemented.");
  }

  function handleAssignTagToCard(cardUID: string, a: any): void {
    throw new Error("Function not implemented.");
  }

  function handleForgotPasswordRequest(email: string): void {
    throw new Error("Function not implemented.");
  }

  function handleResetPassword(
    email: string,
    username: string,
    forgotpasstoken: any,
  ): void {
    throw new Error("Function not implemented.");
  }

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
