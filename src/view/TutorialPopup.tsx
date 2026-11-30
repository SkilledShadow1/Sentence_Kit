// Should be screen-independent.
// I.e. should have different rendering modes for what screen it's on.

import type { ReactElement } from "react";

export function Tutorial(): React.JSX.Element {
  //i.e. take some state information in from somewhere, not sure yet where.
  //Then depending on that render a different screen.
  // Ideally these screens should use a common style/structure, so that can also be put here.
  return (renderComponentTutorial());
}

function renderComponentTutorial() : ReactElement {
  return <div>I'm the component tutorial! component component component</div>
}

function renderCustomCardTutorial(): ReactElement {
  return <div>I'm the custom card tutorial! card card card</div>
}

function renderEditComponentTutorial(): ReactElement {
  return <div>i'm the edit component tutorial!</div>
}

function renderPracticeTutorial(): ReactElement {
  return <div>I'm the practice tutorial!</div>
}
