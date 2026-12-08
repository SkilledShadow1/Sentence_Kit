import {
  SentenceKitContext,
  useDesign,
  type SentenceKitController,
} from "../controller/useDesign";
import ComponentsScreen from "./ComponentsScreen";
import Login from "./Login";
import { PracticeScreen } from "./PracticeScreen";

function renderMain(context: SentenceKitController): React.JSX.Element {
  switch (context.CurrentScreenState) {
    case "Login": {
      return <Login />;
    }
    case "Components": {
      return (
        <ComponentsScreen
          onLogout={() => alert("Logout button clicked!")}
          onGenerate={() => context.actions.switchState("Practice")}
          onTutorial={() => (context.TutorialActive = true)}
          onCustomCard={() => alert("Custom card button clicked!")}
        />
      );
    }
    case "Practice": {
      return (
        <PracticeScreen
          onLogout={() => alert("Logout button clicked!")}
          onBackArrow={() => context.actions.switchState("Components")}
          onReroll={() => alert("ERR not implemented!")}
          onTutorial={() => (context.TutorialActive = true)}
          onTranslateTerms={() => alert("ERR dummy!")}
          terms={[]}
        />
      );
    }
  }
}

export default function App() {
  // The contoller.
  const controller = useDesign();
  //const { actions } = controller;

  // Look in the GUI builder assignment as to how this should be laid out.
  // It seems like this file itself should be very small.

  // The sentencekitcontext provider bit gives the view access to the controller.

  // Maybe create a different file for the 'main view' window to keep a consistent style and to keep this file small.

  // update: changed this temporarily just to test the components screen layout
  return (
    <SentenceKitContext.Provider value={controller}>
      {renderMain(controller)}
    </SentenceKitContext.Provider>
  );
}
