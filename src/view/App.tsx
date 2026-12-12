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
import { Tutorial, type TutorialStepId } from "./Tutorial";

/**
 * Renders the main screen.
 * Utilizes the setState function to switch screens... so use that.
 * Ideally, a lot of the heavy lifting codewise will be done in the actual viewfiles themselves, so try to set it up such that way.
 */
function renderMain(
  context: SentenceKitController,
  state: ScreenState,
  setState: (arg0: ScreenState) => void,
  onTutorial: () => void,
  tutorialStep: TutorialStepId,
  onTutorialStepChange: (step: TutorialStepId) => void
): React.JSX.Element {
  switch (state) {
    case "Login": {
      return <Login />;
    }
    case "Components": {
      return (
        <ComponentsScreen
          onLogout={() => alert("Logout button clicked!")}
          onGenerate={() => {
            //roll cards and then go to practice screen
            context.actions.rollCards();
            setState("Practice")
          }}
          onTutorial={onTutorial}
          tutorialStep={tutorialStep}
          onTutorialStepChange={onTutorialStepChange}
        />
      );
    }
    case "Practice": {
      return (
        <PracticeScreen
          onLogout={() => alert("Logout button clicked!")}
          onBackArrow={() => setState("Components")}
          onReroll={() => context.actions.rollCards()}
          onTutorial={onTutorial}
        />
      );
    }
  }
}

export default function App() {
  const controller = useDesign();

  const [state, setState] = useState("Components" as ScreenState)

  const [tutorialActive, setTutorialActive] = useState(false)

  const [tutorialStep, setTutorialStep] =
    useState<TutorialStepId>("welcome");

  const openTutorial = () => {
    setTutorialStep("welcome");
    setTutorialActive(true);
  };

  return (
    <SentenceKitContext.Provider value={controller}>
      <>
        {renderMain(
          controller,
          state,
          setState,
          openTutorial,
          tutorialStep,
          setTutorialStep
        )}

        {tutorialActive && (
          <Tutorial
            screen={state}
            step={tutorialStep}
            onStepChange={setTutorialStep}
            onClose={() => setTutorialActive(false)}
          />
        )}
      </>
    </SentenceKitContext.Provider>
  );
}
