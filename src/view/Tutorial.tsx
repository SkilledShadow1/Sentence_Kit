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
  | "generate"
  | "practice-terms"
  | "practice-input"
  | "practice-actions"
  | "finish";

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
  spotlight?: boolean;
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
    spotlight: true,
    title: "Import Your File",
    description:
      "Already have an Anki deck? You can import your .apkg file here to bring your existing flashcards into Sentence Kit.",
    target: '[data-tour="import-file"]',
    mascot: "point",
  },
  {
    id: "add-component",
    spotlight: true,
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
      "Each component has its own quantity controls, you can choose how many randomized terms you want to generate to add when practicing sentence creation.",
    target: '[data-tour="component-card"]',
    mascot: "point",
  },
  {
    id: "custom-cards",
    spotlight: true,
    title: "Custom Cards",
    description:
      "You can also create your own custom cards! You can add a term, its translation, and the tags that you want to associate with it. You can simply click on previously created tags, or add your new ones by typing them in the field and hitting Enter.",
    target: '[data-tour="custom-cards"]',
    mascot: "point",
  },
  {
    id: "generate",
    spotlight: true,
    title: "Ready to Practice?",
    description:
      "That's it! Once your components and quantities are set, click Generate to create a practice session.",
    target: '[data-tour="generate"]',
    mascot: "point",
    waitForAction: true,
  },
  {
    id: "practice-terms",
    title: "Your Terms",
    description:
      "These are your randomly generated terms, chosen from your components based on the quantities you set. You may click a term to see its translation.",
    target: '[data-tour="practice-terms"]',
    mascot: "point",
  },
  {
    id: "practice-input",
    title: "Write Your Sentence",
    description:
      "You may type your practice sentence in this text box, and don't forget to try to include at least all of the terms and modifiers above!\nYou may also simply practice with your own materials. Sentence Kit is a tool made to assist you, but you determine the flow of your learning!",
    target: '[data-tour="practice-input"]',
    mascot: "point",
  },
  {
    id: "practice-actions",
    spotlight: true,
    title: "Translate and Reroll",
    description:
      "The Translate Terms button flips all of your terms to their translations, and the Reroll button generates a fresh set of random terms to practice with.",
    target: '[data-tour="practice-actions"]',
    mascot: "point",
  },
  {
    id: "finish",
    title: "You're All Set!",
    description:
      "Now you're officially ready to start! And if you ever need help again, just hit the ? button, and I'll be right back!",
    target: null,
    mascot: "welcome",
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

  const [measuredRect, setTargetRect] = useState<DOMRect | null>(null);
  const [targetRadius, setTargetRadius] = useState("8px");

  const targetRect = current.target ? measuredRect : null;

  useEffect(() => {
    if (!current.target) {
      return;
    }

    const updateTarget = () => {
      const element = document.querySelector(current.target!);

      if (element) {
        setTargetRect(element.getBoundingClientRect());
        // match the button's own corner shape (round buttons stay round)
        setTargetRadius(getComputedStyle(element).borderRadius || "8px");
      } else {
        setTargetRect(null);
      }
    };

    const frame = requestAnimationFrame(updateTarget);

    const element = document.querySelector(current.target);
    const resizeObserver =
      element && typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(updateTarget)
        : null;
    if (element) {
      resizeObserver?.observe(element);
    }

    window.addEventListener("resize", updateTarget);
    window.addEventListener("scroll", updateTarget, true);

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver?.disconnect();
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

  const showSpotlight = Boolean(current.spotlight && targetRect);

  return (
    <div
      className={`tutorial-overlay ${showSpotlight ? "tutorial-overlay-spotlight" : ""}`}
    >
      {showSpotlight && targetRect && (
        <div
          className="tutorial-spotlight"
          style={{
            top: targetRect.top - 6,
            left: targetRect.left - 6,
            width: targetRect.width + 12,
            height: targetRect.height + 12,
            borderRadius: targetRadius,
          }}
        />
      )}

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
                disabled={stepIndex === 0 || current.id === "practice-terms"}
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
