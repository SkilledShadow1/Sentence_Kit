import { useEffect, useState, type CSSProperties } from "react";
import type { ScreenState } from "../controller/useDesign";
import "./Tutorial.css";

export type TutorialStepId =
  | "welcome"
  | "import"
  | "add-component"
  | "component-popup"
  | "component-cards"
  | "custom-cards"
  | "generate";

interface TutorialProps {
  screen: ScreenState;
  step: TutorialStepId;
  onStepChange: (step: TutorialStepId) => void;
  onClose: () => void;
}

interface TutorialStep {
  id: TutorialStepId;
  title: string;
  description: string;
  target: string | null;
  mascot: "welcome" | "point";
  waitForAction?: boolean;
}

const componentSteps: TutorialStep[] = [
  {
    id: "welcome",
    title: "Hey! Welcome to Sentence Kit!",
    description:
      "Why don't we take a quick tour! I'll show you how to navigate Sentence Kit, organize your terms in components, create custom cards, and much more. I'll get you up to speed so you can start practicing in no time!",
    target: null,
    mascot: "welcome",
  },
  {
    id: "import",
    title: "Import Your File",
    description:
      "Already have an Anki deck? You can import your .apkg file here to bring your existing flashcards into Sentence Kit.",
    target: '[data-tour="import-file"]',
    mascot: "point",
  },
  {
    id: "add-component",
    title: "Add A Component",
    description:
      "Components represent a collection of flashcards, to help you organize your learning materials. Click the + button to create a component for a topic, such as verbs, nouns, or grammar rules.",
    target: '[data-tour="add-component"]',
    mascot: "point",
    waitForAction: true,
  },
  {
    id: "component-popup",
    title: "Build Your Component",
    description:
      "First, give your component a name, which can be anything you'd like.\nChoose whether it contains Words or Grammar terms: Words are terms used to construct a sentence, Grammar are terms that modify the whole sentence but are not used as words in a sentence.\nThen add tags, which is how you link what flashcards you want to associate with that component. They come from your Anki account, but you may also create tags yourself.",
    target: '[data-tour="component-popup"]',
    mascot: "point",
    waitForAction: true,
  },
  {
    id: "component-cards",
    title: "Your Components",
    description:
      "Each component has its own quantity controls, you can choose how many randomized terms you want to generate to add when practicing sentence creation.\nYou may also edit your components by clicking on its name.",
    target: '[data-tour="component-card"]',
    mascot: "point",
  },
  {
    id: "custom-cards",
    title: "Custom Cards",
    description:
      "You can also create your own custom cards! You can add a term, its translation, and the tags that you want to associate with it. Remember: you must have created tags before associating them with your custom cards.",
    target: '[data-tour="custom-cards"]',
    mascot: "point",
  },
  {
    id: "generate",
    title: "Ready to Practice?",
    description:
      "That's it! Once your components and quantities are set, click Generate to create a practice session. You're ready to get started!\nAnd if you ever need help again, just hit the ? button, and I'll be right back!",
    target: '[data-tour="generate"]',
    mascot: "point",
  },
];

export function Tutorial({
  step: currentStep,
  onStepChange,
  onClose,
}: TutorialProps) {
  const stepIndex = componentSteps.findIndex(
    (tutorialStep) => tutorialStep.id === currentStep,
  );

  const current = componentSteps[stepIndex] ?? componentSteps[0];

  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    if (!current.target) {
      setTargetRect(null);
      return;
    }

    const updateTarget = () => {
      const element = document.querySelector(current.target!);

      if (element) {
        setTargetRect(element.getBoundingClientRect());
      } else {
        setTargetRect(null);
      }
    };

    const frame = requestAnimationFrame(updateTarget);

    window.addEventListener("resize", updateTarget);
    window.addEventListener("scroll", updateTarget, true);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", updateTarget);
      window.removeEventListener("scroll", updateTarget, true);
    };
  }, [current]);

  const handleNext = () => {
    if (current.waitForAction) {
      return;
    }

    if (stepIndex < componentSteps.length - 1) {
      onStepChange(componentSteps[stepIndex + 1].id);
    } else {
      onClose();
    }
  };

  const handleBack = () => {
    if (stepIndex > 0) {
      onStepChange(componentSteps[stepIndex - 1].id);
    }
  };

  const panelAtTop =
    targetRect !== null && targetRect.top > window.innerHeight * 0.55;

  const placeBirdOnLeft =
    targetRect !== null &&
    (targetRect.left >= 160 || targetRect.right + 150 > window.innerWidth);

  const panelStyle: CSSProperties | undefined =
    current.id === "component-popup" && targetRect
      ? {
          left: targetRect.right + 24,
          top: targetRect.top + targetRect.height / 2,
          bottom: "auto",
          transform: "translateY(-50%)",
          width: Math.max(
            280,
            Math.min(650, window.innerWidth - targetRect.right - 24 - 20),
          ),
          maxHeight: "calc(100vh - 40px)",
          overflowY: "auto",
        }
      : undefined;

  const birdStyle = targetRect
    ? {
        top: Math.max(
          12,
          Math.min(
            window.innerHeight - 150,
            targetRect.top + targetRect.height / 2 - 70,
          ),
        ),
        left: placeBirdOnLeft
          ? Math.max(8, targetRect.left - 220)
          : targetRect.right + 40,
        transform: placeBirdOnLeft ? "none" : "scaleX(-1)",
      }
    : undefined;

  return (
    <div className="tutorial-overlay">
      {current.target && targetRect && (
        <div className="tutorial-pointing-mascot" style={birdStyle}>
          <img
            src="/images/parrot-pointing.png"
            alt="Sentence Kit parrot pointing to the feature"
          />
        </div>
      )}

      <div
        className={`tutorial-panel ${panelAtTop ? "tutorial-panel-top" : ""}`}
        style={panelStyle}
      >
        <button
          className="tutorial-close"
          onClick={onClose}
          aria-label="Close tutorial"
        >
          ×
        </button>

        <div className="tutorial-panel-content">
          {!current.target && (
            <div className="tutorial-mascot">
              <img
                src="/images/parrot-welcome.png"
                alt="Sentence Kit parrot mascot"
              />
            </div>
          )}

          <div className="tutorial-text">
            <p className="tutorial-step-count">
              Step {stepIndex + 1} of {componentSteps.length}
            </p>

            <h2>{current.title}</h2>
            {current.description.split("\n").map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}

            <div className="tutorial-navigation">
              <button
                className="tutorial-back"
                onClick={handleBack}
                disabled={stepIndex === 0}
              >
                Back
              </button>

              <button
                className="tutorial-next"
                onClick={handleNext}
                disabled={current.waitForAction}
              >
                {stepIndex === componentSteps.length - 1
                  ? "Finish"
                  : "Next"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
