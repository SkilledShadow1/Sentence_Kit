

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
import { AnkiFile } from "../repository/AnkiPackConnector";

declare const ScreenState: "Login" | "Components" | "Practice"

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
  createAccount(email: string, password: string, confirmpassword: string) : true | string;

  /**
   * Add Anki API path.
   */
  addAnkiAPIFilepath(APIFile: File): void;


  /**
   * Create component.
   */
  createComponent(tags: any[], name: string): void;

  /**
   * Edit a component. Tags and name are completely replaced by the ones given by this method.
   * @param tagUID - UID of the component to edit.
   * @note 
   */
  editComponent(compUID: int, tags: any[], name: string): void;

  /**
   * Delete a component.
   * @out true - success.
   * @out string - delete failed, error message.
   */
  deleteComponent(compUID: int): true | string;

  /**
   * Create a custom card.
   * @note Give this only the details required for sentencekit to properly use this, in the card format specified by AnkiPack.
   */
  createCustomCard(idontknow: any): void;

  /**
   * Delete a custom card.
   * @out true - success.
   * @out string - delete failed, error message.
   */
  deleteCustomCard(cardUID: string): true | string;

  /**
   * Create a custom tag.
   * I don't know how we want to do this yet.
   */
  createCustomTag(a : any): void;

  /**
   * Delete a user-defined tag.
   * This assumes that our custom tags have a UID we can reference.
   */
  deleteCustomTag(customtagUID : any): void;

  /**
   * Assign a tag to a card.
   */
  assignTagToCard(cardUID: string, a : any): void;


  /**
   * Send an emial request to the user's email inbox to reset their password.
   */
  forgotPasswordRequest(email : string): void;

  /**
   * Reset the user's password. Called once the user has recieved an email reset token from their email.
   */
  resetPassword(email: string, username: string, forgotpasstoken: any): void;


  /**
   * Switch main screens.
   */
  switchState(newstate: typeof ScreenState): void;
}

export interface SentenceKitContext {
  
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

  actions : ModelActions;

  // More generic screen states. Add other popups here.
  // Edit the ScreenState type declaration above.
  CurrentScreenState : typeof ScreenState
  // Tutorial screens should match the CurrentScreenState as well.
  TutorialActive : boolean
  

  // Current Repository state.
  CurrentAnkiFile : AnkiFile;
  CurrentAnkiFileExists : boolean;

  

  // note to self: maybe split ModelActions as an interface into ModelActions and RepoActions for readability (even though they still both go through the model!)
  //
}


export const SentenceKitContext = createContext<SentenceKitController | null>(null);

/**
 * I'm going to be honest, this was mostly copy-pasted from GUIBuilder.
 * To my understanding, this accesses the controller from the view (?) and yells at you if you don't have one.
 */
export function useSentenceKitContext(): SentenceKitController {
  const controller = useContext(SentenceKitContext)
  if (!controller) {
    throw new Error('useSentenceKitContext must be used within a <SentenceKitContext.Provider>');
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
    createCustomCard: handleCreateCustomCard,
    deleteCustomCard: handleDeleteCustomCard,
    createCustomTag: handleCreateCustomTag,
    deleteCustomTag: handleDeleteCustomTag,
    assignTagToCard: handleAssignTagToCard,
    forgotPasswordRequest: handleForgotPasswordRequest,
    resetPassword: handleResetPassword,
    switchState: handleSwitchState
  }

  var CurrentScreenState: typeof ScreenState = "Login"
  var TutorialActive: boolean = false
  var CurrentAnkiFile: AnkiFile = null as any // note fix this bullshit laters LMAO
  var CurrentAnkiFileExists: boolean = false

  function handleSwitchState(a: typeof ScreenState) {
    CurrentScreenState = a
    TutorialActive = false
  }

  function handleLogout() : boolean {
    return false
  }

  function handleLogin(username: string, password: string): string | true {
    throw new Error("Function not implemented.");
  }


  function handleCreateAccount(username: string, password: string, confirmpassword: string): string | true {
    throw new Error("Function not implemented.");
  }


  function handleAddAnkiAPIFilepath(APIFile: File): void {
    // Try to load the selected Anki file. If an error occurs, throw it!
    AnkiFile.readAnkiFile(APIFile).then((value) => {CurrentAnkiFile = value})
    
  }


  function handleCreateComponent(tags: any[], name: string): void {
    throw new Error("Function not implemented.");
  }


  function handleEditComponent(compUID: int, tags: any[], name: string): void {
    throw new Error("Function not implemented.");
  }


  function handleDeleteComponent(compUID: int): string | true {
    throw new Error("Function not implemented.");
  }


  function handleCreateCustomCard(idontknow: any): void {
    throw new Error("Function not implemented.");
  }


  function handleDeleteCustomCard(cardUID: string): string | true {
    throw new Error("Function not implemented.");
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

  function handleResetPassword(email: string, username: string, forgotpasstoken: any): void {
    throw new Error("Function not implemented.");
  }

  // Final return statement, creating the controller. Add all other state info relevant to the model here.
  return {
  actions,
  CurrentScreenState,
  TutorialActive,
  CurrentAnkiFile,
  CurrentAnkiFileExists
}
  
}



