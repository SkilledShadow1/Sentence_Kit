import { SentenceKitContext, useDesign } from "../controller/useDesign";
import { Tutorial } from "./TutorialPopup";

export default function App() {
  // The contoller.
  const controller = useDesign();
  //const { actions } = controller;

  // Look in the GUI builder assignment as to how this should be laid out.
  // It seems like this file itself should be very small.

  // The sentencekitcontext provider bit gives the view access to the controller.

  // Maybe create a different file for the 'main view' window to keep a consistent style and to keep this file small.
  return (
    <SentenceKitContext.Provider value={controller}>
      <div className="app">
        I'm always visible!
        <div className="primarycontent">
          I'm the main focus! I can be swapped out.
          <Tutorial/>
        </div>
      </div>
    </SentenceKitContext.Provider>
  )
}