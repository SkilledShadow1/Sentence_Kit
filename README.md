# Sentence Kit

**Team:** Ana Molina, Deepika Arulselvan, Jonathan Gaca, Ryder Schmelzle, Morgan Wills

**Repository:** https://github.com/SkilledShadow1/Sentence_Kit

To run the project, see [Instructions.md](Instructions.md). For how the final product differs from our original Requirements Specification, see [Changelog.md](Changelog.md).

## Problem and Solution

Intermediate language learners often study vocabulary and grammar separately, in fixed formats such as Anki decks and textbooks. There are few tools that give them new, randomized contexts to apply what they already know, and without a native speaker to practice with, there is little structure or accountability to push them to use the terms they are less comfortable with. Additionally, there are few opportunities to actually put the learned vocabulary to the test, with different tenses, grammar structures, pronouns, conjugations, and all the parts that make up sentence creation.

Sentence Kit lets learners organize what they have studied into **components** (for example verbs, nouns or a grammar point). Each component is a name, a Word or Grammar type, and a set of tags that decides which flashcards belong to it. Learners can import an Anki deck (`.apkg` file) or write their own **custom cards**, choose how many terms to draw from each component, and generate a random set of terms. On the **Practice** screen they use those terms to write a sentence of their own. Terms are color-coded by component, can be flipped to their translations one at a time or all at once, and can be re-rolled for a new set. A guided tutorial walks new users through each screen.

## Architecture Overview

Sentence Kit is a React and TypeScript web app, built with Vite. We organized it into four parts, as planned in our specification: **View**, **Controller**, **Model** and **Repository**. The View never talks to the Model or the Repository directly. It goes through the Controller.

```
VIEW         React screens and popups (src/view)
  |  user actions                         ^  state to display
  v                                       |
CONTROLLER   useDesign.ts: state + actions (src/controller)
  |  create / edit / delete / draw        ^  cards and components
  v                                       |
MODEL        Card, Component, SKCollection (src/model)
  |  load / save                          ^  stored data
  v                                       |
REPOSITORY   AnkiApiClient + AnkiPackConnector (src/repository)
  |  HTTP (/api/cards, /api/components)
  v
SERVER       Node HTTP server saving JSON files (server/)
```

- **View (`src/view`):** one React component per screen or popup: the Components screen, the Edit Component popup, the Cards screen, the Add Card popup, the Practice screen, and the Tutorial overlay. `App.tsx` decides which screen is showing and whether the tutorial is open. The views hold only interface state, such as which popup is open or which tag is selected in a filter.
- **Controller (`src/controller/useDesign.ts`):** a React hook that creates the app's shared state and makes it available to every view through a context (`useSentenceKitContext`). It holds the current components (with how many terms to draw from each), the card collection, the randomly drawn practice terms, and the name of the imported file. It also provides the actions the views can call: create, edit and delete components and custom cards, set a component's quantity, import an Anki file, roll new random terms, and look up a component's color. After a change, it tells the Repository to save it.
- **Model (`src/model`):** plain TypeScript classes with no React in them.
  - `Card` is one flashcard: a term, a definition and tags. It can come from an Anki note or be a custom card.
  - `Component` is a name, a type (word or grammar), an optional color and a set of tags. It can list the cards that match its tags.
  - `SKCollection` is the single shared collection of all cards, imported and custom. It supports adding, removing and searching by tag.
- **Repository (`src/repository` and `server/`):** everything that reads or stores data outside the running page.
  - In the browser, `AnkiPackConnector.ts` reads an `.apkg` file with the AnkiPack and `sql.js` libraries and turns its notes into cards. `AnkiApiClient.ts` calls the server's HTTP API.
  - The server, under `server/`, is a small Node HTTP program that stores cards and components in JSON files (`server/repository/repository.json` and `repositoryComponents.json`). It must be running for data to be saved, see [Instructions.md](Instructions.md).

### How the pieces connect

When a user imports an Anki file, the view calls an action on the controller. The controller reads the file through the repository connector, adds the resulting cards to the shared collection, and saves them through the API client. When the page opens, the controller loads saved cards and components from the server. When the user clicks Generate, the controller asks each component for the cards that match its tags and draws the requested number at random, and the Practice screen displays them.

### What changed from the original plan

Our specification used the same four parts. Several details changed during implementation (see [Changelog.md](Changelog.md) for a full description of all changes with reasonings):

- **Account system not built:** the Login, Sign Up, Forgot Password and Account Recovery screens from the state diagram were not implemented. Their files are placeholders. The app opens on the Components screen.
- **A server was added:** the plan had a backend but no design for it. We built a small Node server that saves JSON files, and the browser talks to it over HTTP. Saved data is shared, since there are no accounts.
- **One `Component` class:** the planned `WordComponent` and `GrammarComponent` classes became one `Component` class with a `type` field.
- **A hook replaced the controller class:** the planned `HorizontalSwitch.ts` controller became `useDesign.ts`, which fits React's way of sharing state.
- **No `renderers/` or `overlays/` folders:** the planned renderer and overlay classes turned out to be unnecessary. Each screen and popup is a React component in its own file.
- **New features:** the tutorial flow and design, the Cards screen with search and tag filter, component colors, and suggestions of the most-used tags.

## Repository Structure

```
.
├── src/
│   ├── main.tsx                  App entry point
│   ├── index.css                 Global styles
│   ├── model/
│   │   ├── Card.ts               A flashcard (term, definition, tags); also TypedCard for the Practice screen
│   │   ├── Component.ts          A component: name, type, tags, optional color
│   │   └── SKCollection.ts       The shared collection of all cards
│   ├── controller/
│   │   └── useDesign.ts          App state and the actions the views can call
│   ├── repository/
│   │   ├── AnkiApiClient.ts      Browser client for the server's /api/cards and /api/components
│   │   └── AnkiPackConnector.ts  Reads .apkg files into cards
│   ├── view/
│   │   ├── App.tsx               Chooses the screen and shows the tutorial
│   │   ├── ComponentsScreen.tsx/.css      Main screen: component list, import, Generate
│   │   ├── Component.tsx                  One component card on the Components screen
│   │   ├── EditComponentScreen.tsx        Popup to create and edit a component
│   │   ├── CustomCardsScreen.tsx/.css     Cards screen: list, search, tag filter
│   │   ├── AddCustomCardPopup.tsx         Popup to create and edit a custom card
│   │   ├── PracticeScreen.tsx/.css        Practice terms, translate, reroll, sentence box
│   │   ├── Term.tsx                       One term on the Practice screen
│   │   ├── Tutorial.tsx/.css              Guided tour overlay
│   │   ├── App.css
│   │   └── Login.tsx, Signup.tsx, ForgotPassword.tsx, AccountRecovery.tsx
│   │                                      Placeholders; accounts are not supported yet
│   ├── tests/                    Playwright test suite (see Instructions.md)
│   └── assets/                   Static images used by the app
├── server/
│   ├── server.ts                 Node HTTP entry point (port 3001)
│   └── repository/
│       ├── RepositoryApi.ts      Handles the /api/cards and /api/components requests
│       ├── Repository.ts         Card and component repositories
│       ├── FileRepository.ts     Generic repository backed by one JSON file
│       ├── JsonFileStore.ts      Reads and writes the JSON files, one write at a time
│       ├── repository.json       Saved cards (ships with sample data)
│       ├── repositoryComponents.json   Saved components (ships with sample data)
│       ├── Japanese.apkg         Example Anki deck for trying the import
│       └── RepositoryConsole.ts, SentenceKitServerConnector.ts
│                                 Testing helper and an unused stub
├── public/                       Static files served as-is (tutorial images, sql.js WebAssembly file)
├── Instructions.md               How to install, run and test
├── Changelog.md                  Differences from the Requirements Specification
└── package.json                  Scripts: dev, server, build, lint, test
```