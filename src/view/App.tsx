import { SentenceKitContext, useDesign } from "../controller/useDesign";
import ComponentsScreen from "./ComponentsScreen";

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
      <ComponentsScreen
        onLogout={() => alert("Logout button clicked!")}
        onGenerate={() => alert("Generate button clicked!")}
        onTutorial={() => alert("Tutorial button clicked!")}
      />
    </SentenceKitContext.Provider>
  );
}