# Changelog

This file documents every place the final Sentence Kit implementation deviates from our Requirements Specification (Part 4: System Requirements, plus the architecture plan in Part 3). It details features we cut, requirements we revised, and requirements we added during implementation.

**Summary:** 18 entries below.
- **Cut:** F1–F3 and F5 (sign-up and login), F4 (remembered logins), F6–F9 (forgot password and account recovery), F14 (tag limit), F21 (shared-tag deletion warning).
- **Revised:** F12 (delete button position), F15 (persistence without accounts), F16 and F30 (tutorial), F22 (logout), F28 (path to Add Custom Card), F29 (Anki import), the data storage plan, and the architecture plan.
- **Added:** component deletion with confirmation, card search and tag filter, most-used tag suggestions, component colors, and tutorial spotlights.

---

## F1, F2, F3, F5 — Sign-up and login — 2026-12-01

**Change:** Removed requirements F1 (duplicate username message), F2 (sign-up goes to the Components page), F3 (mismatched passwords message) and F5 (log in with existing credentials). F2 and F5 were Must have.

**Original:** Users create an account on a Sign Up screen (with duplicate-username and password-mismatch messages) and log in with their credentials on a Login screen before reaching the Components page.

**Revised:** Removed entirely. The app opens directly on the Components screen. `Login.tsx` and `Signup.tsx` files were deleted, and the `login` and `createAccount` actions are commented out of the controller.

**Reason:** Following the Professor's feedback on our Specification Requirements, we decided to place less focus on the login and sign up functionalities. Instead, we put the effort into the core loop of the application: building components, generating terms, and practicing. We decided as a group to leave the idea of dealing with user accounts to a possible future expansion of Sentence Kit, but that the best thing to do for our class assignment was to focus on having a working interface that followed nice design principles. Currently we have a small Node HTTP server that saves cards and components to shared JSON files (`server/repository/`), and the server-side user class is an unused stub.

---

## F4 — Remembered returning users — 2026-12-01

**Change:** Removed requirement F4 (Nice to have).

**Original:** When the browser recognizes the user, they go straight to the Components page instead of the Login screen.

**Revised:** Removed entirely. All users are directed to the Components page directly.

**Reason:** F4 only makes sense on top of login (F5). With no login screen, there is nothing to skip, so the requirement has no meaning.

---

## F6, F7, F8, F9 — Forgot password and account recovery — 2026-12-01

**Change:** Removed requirements F6 (forgot-password link goes to the Forgot Password page), F7 (unknown-email message), F8 (reset email sent for a known email) and F9 (new password replaces the old one). F6 and F9 were Must have.

**Original:** From the Login page a user can open a Forgot Password page, receive a reset email, and set a new password on an Account Recovery page.

**Revised:** Removed entirely. `ForgotPassword.tsx` and `AccountRecovery.tsx` files were deleted entirely. The `forgotPasswordRequest` and `resetPassword` actions are commented out of the controller.

**Reason:** Password recovery depends on accounts (see F1, F2, F3, F5) and needs a service that can send email with a reset link. Since we decided to cut the login/accounts system, this feature was not necessary and, in fact, could not be implemented. A reset flow with no accounts has nothing to reset.

---

## F22 — Logout — 2026-12-14

**Change:** Revised requirement F22 (Should have).

**Original:** On the Components page, users can log out, which revokes the login token and returns them to the Login page.

**Revised:** The Logout button is still shown on the Components screen, but it is disabled and grayed out.

**Reason:** Logging out has no effect when there is no login to end. We kept the button, visibly disabled, so the interface still matches the state diagram and can be switched on if the accounts feature is added later.

---

## F12 — Delete button on custom cards — 2026-12-09

**Change:** Revised requirement F12 (Should have).

**Original:** Users delete a custom card with an 'x' button at the top left of each card.

**Revised:** Each card has a trash-can button in an action group at the top right, next to the edit (pencil) button. Deleting still removes the card from the screen and from the saved repository.

**Reason:** Edit and delete were placed together in one action group so the card's term and definition stay at the left, where the user reads. We decided to go for a more visual representation, using a trash-can icon, since a bare 'x' next to a term was easy to mistake for an alphabetical letter related to the card. To keep the design choices cohesive, we added the pencil icon to the edit button. The function is unchanged, only the position and icon moved.

---

## F14 — Limit on tags per custom card — 2026-12-11

**Change:** Removed requirement F14 (Should have).

**Original:** There is a reasonable maximum number of tags that a custom card can have.

**Revised:** No limit is enforced. Cards trim whitespace and drop duplicate or empty tags, but accept any number of tags.

**Reason:** We decided that enforcing a limit of tags per card would defeat the application's purpose of being very flexible and adaptive to each user's unique experience and desires. Instead, we focused on making sure the design fit any number of tags a user wish to attribtue (both to components and cards). Tags are chips that wrap inside the popup, so a large number of tags does not break the layout, and we put the effort into the tag-entry experience (see "Most-used tag suggestions" below).

---

## F15 — Persistent data after signing back in — 2026-12-12

**Change:** Revised requirement F15 (Must have).

**Original:** All persistent data (custom cards, Anki cards, components) repopulates from the server when the user signs back in.

**Revised:** There is no sign-in, so the data loads from the server whenever the page loads. The app also re-saves any missing cards or components to the server when the browser window regains focus. Components are saved to the server as well as cards (`repositoryComponents.json`).

**Reason:** Accounts were cut due to time (see F1, F2, F3, F5). The persistence requirement itself still holds, but the trigger changed from "signing in" to "opening the page". Data is shared, not per user.

---

## Data storage location — 2026-12-12

**Change:** Revised the storage plan at the end of Part 4.

**Original:** "Stored locally (in browser cache): Anki API data. Stored in our servers: custom card data."

**Revised:** Imported Anki cards, custom cards, and components are all saved on our server as JSON files. The browser keeps them in memory while the page is open and reloads them from the server.

**Reason:** Imported Anki cards need to survive page reloads and clearing the browser cache, and F15 requires Anki cards to repopulate from the server. Keeping them in browser storage would have made F15 impossible for imported cards. Keeping both cards and components in one place also kept the sync logic (which restores missing records) simple.

---

## F16, F30 — Tutorial — 2026-12-12

**Change:** Revised requirements F16 and F30 (Must have).

**Original:** For any newly created account, a tutorial appears automatically on the Components screen, Edit Component popup, Practice screen and Add Custom Card popup, and it is not shown to accounts that have already completed it.

**Revised:** The tutorial is one continuous guided tour that the user starts with the `?` button on the Components screen or the Practice screen. It has 11 steps: welcome, Import File, Add Component, the Build Component popup, component cards, the Cards button, Generate, the practice terms, the practice text box, Translate and Reroll, and a closing step. The `?` button on the Practice screen starts the tour at the practice steps, without going through the Components screen steps (skips steps 1-8). There is no separate tutorial for the Cards screen or the Add Card popup, the Cards button gets one step on the Components tour. The tutorial never starts on its own.

**Reason:** The initial trigger "new account" depends on accounts, which were cut (see F1, F2, F3, F5), so there was no way to tell new users from returning ones. Starting the tour on demand with the `?` button works for every user. We also merged the per-screen tutorials into one tour because the screens form a single workflow, so a user can follow it from creating a component to generating terms. We also wanted to avoid an over-complicated tutorial with too many steps, since in our personal experience that would make the user less interested and inclined to simply skip through it. Hence, we determined that a dedicated tutorial for the Cards screen and the Add Card popup was less valuable than the main tour, since those screens are simpler.

---

## F21 — Warning when deleting a tag used by several cards — 2026-12-09

**Change:** Removed requirement F21 (Nice to have).

**Original:** A tag used by multiple cards cannot be deleted until it is removed from each card manually, and trying to delete it shows a warning that the user can confirm or cancel.

**Revised:** Removed entirely. Tags are not objects that can be deleted. A tag exists only as text on cards and components, and it disappears when nothing uses it.

**Reason:** Early controller drafts had `createCustomTag`, `deleteCustomTag` and `assignTagToCard` actions (which were temporary as we were still determining as a group if we wanted to add this behavior to tags). Ultimately, we decided that this would make the tags system overly complicated and unecessary. Tags are better treated as plain text on each card and component. Making them separate objects would have added a second source of truth to keep in sync. Without tag objects, there is nothing to delete or warn about. Removing a tag from a component or a card is still possible and still works (F17).

---

## F28 — Opening the Add Custom Card popup — 2026-12-13

**Change:** Revised requirement F28 (Must have).

**Original:** Clicking 'Add custom card' on the Components screen brings up the Add Custom Card popup.

**Revised:** The Components screen has a **Cards** button that opens the Cards screen. The **+ Add Card** button on that screen opens the Add Custom Card popup. This matches the state diagram in Part 2, where the Custom Card screen is its own screen.

**Reason:** Originally, this button and separate screen was designed to manage and add custom cards (meaning cards that are not imported from Anki files, but created locally on Sentence Kit). However, with time we noticed a gap: after importing an Anki file, there was no place for users to manage or see their imported cards. Therefore, we changed the Custom Cards screen to being the Cards screen, which includes both, cards imported from Anki and custom cards. Also added the ability to search and filter through cards using tags (See "Search and tag filter on the Cards screen" below).

---

## F29 — Importing an Anki file — 2026-12-10

**Change:** Revised requirement F29 (Must have).

**Original:** The 'Add Anki Data' button imports an .apkg file and populates the backend with flashcards and tags. If an .apkg file was already imported, all existing Anki-based cards are deleted first.

**Revised:** The button is labeled **Import File**, and a green checkmark appears on it after a successful import. Importing adds the new cards to the existing ones and skips duplicates, instead of deleting the cards from the earlier import. Only cards that have both Front and Back fields and at least one tag are imported.

**Reason:** Not deleting earlier imports means users who import two decks keep both, and a failed or wrong file cannot wipe their existing cards. The duplicate check on import also keeps cards from being doubled when the same file is imported twice.

---

## Architecture plan — 2026-12-18
_(Change was not made on a specific date, throughout the building process we came to realize what files were/were not needed and how the architecture was going to be)_

**Change:** Revised the architecture plan in Part 3.

**Original:** The model has `Component.ts`, `GrammarComponent.ts`, `WordComponent.ts` and `Card.ts`. The controller is `HorizontalSwitch.ts`. The view has `renderers/` (`BaseObjectRenderer`, `ComponentRenderer`, `CardRenderer`) and `overlays/` (`DeleteObjectOverlay`, `AddRemoveOverlay`, `WordGrammarOverlay`). The repository is `AnkiPackConnector.ts` with AnkiPack.

**Revised:**
- **Model:** a single `Component` class with a `type` of "word" or "grammar" replaces the separate Grammar and Word classes. `SKCollection.ts` holds the card collection.
- **Controller:** `useDesign.ts` is a React hook that provides the state and actions to the views through a context.
- **View:** the `renderers/` and `overlays/` folders were empty and have been removed. Each screen and popup is its own file (`ComponentsScreen`, `EditComponentScreen`, `CustomCardsScreen`, `AddCustomCardPopup`, `PracticeScreen`, `Tutorial`).
- **Repository:** the browser client (`src/repository/AnkiApiClient.ts`) calls a new Node server in `server/`, which saves records to JSON files. `AnkiPackConnector.ts` still reads .apkg files.

**Reason:** Word and grammar components differ only in a label, so one class with a field was simpler than two subclasses. A React hook was the natural way to share state across screens, instead of a standalone controller class. The renderers and overlays were never needed, because React components are small enough to live with their screens. The server was added to meet the persistence requirement (F15).

---

## Component deletion with confirmation (new) — 2026-12-15

**Change:** Added a new requirement: the Edit Component popup has a Delete button, and deleting asks for confirmation first.

**Original:** The task analysis says users can "edit or delete existing components", but no numbered requirement covered deleting, and nothing mentioned confirmation.

**Revised:** In the Edit Component popup, a red **Delete** button appears when editing an existing component. Clicking it shows a confirmation ("Are you sure you want to delete "name"? This can't be undone."), and the component is deleted only if the user confirms. Cancelling keeps the popup open. Deletions are also removed from the server.

**Reason:** Users needed a way to delete components, seen as that was always a part of our task analysis but not added to the requirements table. Upon adding the delete option when editing components, we noticed the need for a confirmation dialogue. A delete button inside a popup is easy to hit by accident, and deleting a component also loses its tags and quantity.

---

## Search and tag filter on the Cards screen (new) — 2026-12-09

**Change:** Added a new requirement: the Cards screen has a search box and a "Filter by tag" dropdown.

**Original:** The Custom Card screen only needed to list cards, with add, edit and delete (F10–F13).

**Revised:** A search box filters cards by term or translation, and a dropdown filters them by tag. The dropdown lists every tag on any card.

**Reason:** Importing an Anki deck puts hundreds of cards on this screen (the example deck we test with has 568), so without search and filtering a user cannot find a specific card. Due to this, we decided to add this feature to improve usability and user experience.

---

## Most-used tag suggestions (new) — 2026-12-15

**Change:** Added a new requirement: the Edit Component and Add Card popups suggest the user's five most-used tags.

**Original:** F17 only required that users can add and remove tags and create new ones from scratch.

**Revised:** Both popups show one tag field. Users type a tag and press Enter to add it, or click one of the five most-used tags shown under the field. Usage is counted across all cards (imported and custom) and all components, without regard to capitalization. Typing an existing tag in a different case reuses the existing spelling.

**Reason:** Showing every existing tag was unusable for imported decks, which can have dozens of tags. Typing a tag from scratch also risked near-duplicates such as "Verb" and "verb", which would behave as two different tags. A short list of the most-used tags covers the common case.

---

## Component colors (new) — 2026-12-18

**Change:** Added a new requirement: components get clearly distinguishable colors, and users can optionally pick a preset color.

**Original:** The specification only mentioned colors in relation to terms, saying they should be "visually distinguished by the color associated with its category." It set no rule for how colors are chosen and did not mention components' colors.

**Revised:** Terms get their colors from their parent component, which they belong in. Automatic colors are spaced around the color wheel by the golden angle (137.5°) according to the component's order, so the first few components get clearly different colors. In the Edit Component popup, a row of 10 preset swatches lets users choose a color instead. The choice is optional and saved with the component. Leaving it blank keeps the automatic color.

**Reason:** Our first color generator picked colors from a hash of each component's ID, which in our own testing often produced two colors that look nearly identical. Our professor flagged the same problem ("those colors are not actually differentiable"). Even after increasing the gap between colors a small pastel palette cannot separate many components. So, we added a list of 10 presets give users a way to fix a clash themselves.

---

## Tutorial spotlights and gated steps (new) — 2026-12-15

**Change:** Added a new requirement: the tutorial highlights the button a step is about, and some steps wait for the user to act.

**Original:** F16 and F27 only required that the tutorial appears and sits on top of the page until it is closed.

**Revised:** On steps about a button (Import File, Add Component, Cards, Generate, Translate/Reroll), the page is dimmed except for a lit, outlined area around that button, and the area follows the button if it changes size. On the Add Component and Generate steps, the **Next** button is disabled until the user actually clicks the highlighted button. The Build Component step places its explanation box beside the popup so it does not cover it.

**Reason:** After testing the tutorial, we noticed that due to the dim background users often did not think the buttons were still clickable, even with the parrot pointing to it. Additionally, users could click Next without ever trying the feture the step was teaching, and we  wanted to make sure they opened the Build Component popup, since it is one of the most complicated steps/screens of our project. Highlighting and waiting for the action keeps users on the real workflow.

---

## Requirements implemented as specified

The following requirements were implemented as written, with no change to their text or priority: F10 (create a custom card), F11 (edit a custom card), F13 (back button on the Cards screen), F17 (add and remove tags, and create new tags), F18 (rename a component), F19 (switch between Word and Grammar), F20 (X button closes the Edit Component popup), F23 (Generate with at least one component opens the Practice screen), F24 (Generate is disabled with no components), F25 (Create Component opens the popup), F26 (clicking a component opens the Edit Component popup), F27 (the tutorial button shows the tutorial until it is closed), F31 (Reroll re-randomizes the terms), F32 (Translate Terms), F33 (click a term to translate it), and F34 (the back arrow returns to the Components screen).
