# Controller

### useDesign.ts

Controller file. Holds current state of program (selected components, loaded API file, generated cards, etc), and methods the view can call to change that state (randomize cards, add/remove/edit components/cards).

# Model

Holds these datatype classes:

### Card.ts

Holds information for a flashcard (term, definition, language, tags, etc). Can be created from scratch or converted from Anki data.

### Component.ts

Holds information for a component, an object that has a set of tags and a name. Can get a list of cards that fit all tags in the component, or pick a random card that fits the tags.

### SKCollection.ts

A list of cards with functions to iterate over them or search through them. Can either be created from scratch or converted from an Anki Collection object.

# Repository

Holds methods and data that affect the persistent state of the program and read from API files.
The data being held is both for the Cards and the Components.
Cards imported from an .apkg file are also earmarked as imported from Anki

### AnkiApiClient.ts

Communicates with the bundled server program to store and read API data. When importing a file, the program automatically uploads that data to the server, if connected. If data already exists serverside when the program is started, it is read and restored.

### AnkiPackConnector.ts

Reads from and iterates over .akpg files. The model uses this to construct SKCollection objects.

# View

### AccountRecovery.tsx / Login.tsx / Signup.tsx

Dummy files - account signup is not supported. May be used in a later version of this program.

### ComponentsScreen.tsx / ComponentsScreen.css

Represents the components screen, which allows you to manage your created components and transition to the practice screen.

### EditComponentsScreen.tsx

Popup over the components screen allowing you to create and edit one component at a time.

### CustomCardsScreen.css / CustomCardsScreen.tsx

A popup that allows you to create a custom card.

### PracticeScreen.tsx / PracticeScreen.css

Allows you to practice with randomly generated terms, as well as translate and reroll them. Also allows you to transition to the components screen.

### Term.tsx

Represents a single flashcard (model equivalent being the Card object) on the practice screen.

### Tutorial.tsx / Tutorial.css

Represents the tutorial popup. Can appear over either the Practice or ComponentsScreen.
