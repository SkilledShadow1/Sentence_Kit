import { useState } from "react";
import {
  SentenceKitContext,
  useDesign,
  type SentenceKitController,
  type ScreenState
} from "../controller/useDesign";
import ComponentsScreen from "./ComponentsScreen";
import Login from "./Login";
import { PracticeScreen } from "./PracticeScreen";


/**
 * Rather silly way to force the main app to update.
 * Find a better way to do this later!
 */
function useForceUpdate() {
  const [value, setValue] = useState(0);
  return () => setValue(value => value + 1);
}

/**
 * Renders the main screen.
 * Utilizes the setState function to switch screens... so use that.
 * Ideally, a lot of the heavy lifting codewise will be done in the actual viewfiles themselves, so try to set it up such that way.
 */
function renderMain(context: SentenceKitController, state: ScreenState, setState: (arg0: ScreenState) => void, tutorialActive: boolean, setTutorialActive: (arg0: boolean) => void): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  if(tutorialActive) {
    // Render the tutorial popup atop the main layer. Change based on the main state object.
  }
  
  switch (state) {
    case "Login": {
      return <Login />;
    }
    case "Components": {
      return (
        <ComponentsScreen
          onLogout={() => alert("Logout button clicked!")}
<<<<<<< Updated upstream
          onGenerate={() => setState("Practice")}
          onTutorial={() => setTutorialActive(true)}
          onCustomCard={() => alert("Custom card button clicked!")}
=======
          onGenerate={() => context.actions.switchState("Practice")}
          onTutorial={() => (context.TutorialActive = true)}
>>>>>>> Stashed changes
        />
      );
    }
    case "Practice": {
      return (
        <PracticeScreen
          onLogout={() => alert("Logout button clicked!")}
          onBackArrow={() => setState("Components")}
          onReroll={() =>  {
            context.actions.rollCards();
            forceUpdate()
          }
          }
          onTutorial={() => setTutorialActive(true)}
        />
      );
    }
  }
}

export default function App() {
  // The contoller.
  const controller = useDesign();
  //const { actions } = controller;
  const [state, setState] = useState("Components" as ScreenState)
  const [tutorialActive, setTutorialActive] = useState(false)

  // Look in the GUI builder assignment as to how this should be laid out.
  // It seems like this file itself should be very small.

  // The sentencekitcontext provider bit gives the view access to the controller.

  // Maybe create a different file for the 'main view' window to keep a consistent style and to keep this file small.

  // update: changed this temporarily just to test the components screen layout
  return (
    <SentenceKitContext.Provider value={controller}>
      {renderMain(controller, state, setState, tutorialActive, setTutorialActive)}
    </SentenceKitContext.Provider>
  );
}
