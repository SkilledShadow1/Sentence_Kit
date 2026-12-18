# Instructions 

Sentence Kit is a web app for practicing sentence writing with randomized vocabulary and grammar terms. These instructions take you from a fresh clone to a running app.

## Access / Hosting

Sentence Kit is **not deployed**. It runs locally only; follow the setup steps below.

## Prerequisites 

- **Git** (any recent version is sufficient) 
- **Node.js 22.13.0 or newer** (24 is recommended) 
    - The data server is a TypeScript file that Node runs directly (`npm run server`), which needs Node 22.18 or newer. Older 22.x versions fail with a syntax error.
    - Vite 8 requires `^20.19.0 || >=22.12.0` and ESLint 10 requires `^20.19.0 || ^22.13.0 || >=24`, which 22.18+ also satisfies.
    - Check your version with `node --version`.
- **npm 10 or newer**
    - Check with `npm --version` - this is included with Node.js.
- A current desktop browser (Chrome, Edge or Firefox). See "Known Issues" below.

## Instructions for local setup

Run these commands in a terminal.

1. Clone the repository:

```bash
git clone https://github.com/SkilledShadow1/Sentence_Kit.git
```

2. Move into the project folder:

```bash
cd Sentence_Kit
```

3. Install dependencies:

```bash
npm install
```

4. Start the data server (see "The data server" below), in its own terminal window:

```bash
npm run server
```

5. In a second terminal window, in the same folder, start the app:

```bash
npm run dev
```

### What you should see

- The data server prints `Repository API listening on http://localhost:3001`.
    - **Note:** *further action is required here. You do not neet to open the link.*
- The app normally runs at **http://localhost:5173/**. Open that address in your browser.
    - **Note**: *this may not always be the case, open the address that your terminal prints after running ```npm run dev```*
- The page opens on the **Components** screen, with a header (Cards, Import File, Logout), a **+** button, and a **Generate** button at the bottom. 
    - **Note:** *Generate is grayed out whenever there are no components.*
- Click the **?** button in the bottom-right corner for a guided tour of the app.

### The data server

Sentence Kit saves imported cards, custom cards and components through a small server in `server/`, which stores them as JSON files in `server/repository/`. Without it, the app still opens and works for the current session, but nothing is saved, and cards and components are gone when the page is reloaded. The browser console will show `/api/cards` errors. Start it as in shown in **Step 4** to get saved data.

The repository ships with sample data (an imported Japanese deck and a "Noun" component), so you will see some cards and a component when the server is running. An example deck for trying the import is included at `server/repository/Japanese.apkg`. Click **Import File** on the Components screen and choose it.

## Running Tests

1. Install the browsers Playwright needs (one time only):

```bash
npx playwright install
```

2. Run the test suite:

```bash
npm test
```

*The tests do not need the data server running, because they replace the server's responses with in-memory data.*

## Known Issues

- **No login:** sign-up, login and password recovery are not implemented. The app opens directly on the Components screen, and the Logout button is disabled.
- **Shared data:** with no accounts, all saved data is shared by everyone who uses the same server.
- **Generate button is disabled**: the Generate button is disabled until at least one component is created.
- **Cards/Components disappearing when page refreshes** the data server must be running, in its own terminal, for cards and components to be saved. If it is not running, `/api/...` errors in the browser console are expected.
- **Port conflicts:** the app uses port 5173 and the data server uses port 3001. Close anything else that is using them, or on macOS/Linux set a different server port with `PORT=3002 npm run server`. If you change the server port, the app will no longer find it unless the proxy setting in `vite.config.ts` is changed to match.
    - Alternatively, fix by opening the local host link provided by the terminal upon running ```npm run dev```.
- **Import file not being accepted:** only `.apkg` files exported from Anki are supported, and only notes with Front and Back fields and at least one tag are imported.