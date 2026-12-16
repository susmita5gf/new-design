# Smart Coding Tutor

A reusable, beginner-friendly coding tutor package for GitHub Copilot in VS Code.

**Default teaching language:** Bengali (বাংলা)
**Default behavior:** inspect first, explain before editing, ask permission before changes, then test and explain what changed.

## What is included

- `.github/copilot-instructions.md` — project-wide rules automatically used by GitHub Copilot when supported.
- `.github/agents/` — optional role-based custom agents: Teacher, Developer, Tester, Reviewer.
- `.github/skills/` — reusable task skills with `SKILL.md` entry points:
  - inspect-project
  - explain-code
  - fix-bugs
  - add-feature
- `examples/` — example prompts to start common tasks.

## Important

This package is an instruction/configuration starter, not a separate AI model. Copilot availability and support for custom agents/skills depend on your VS Code version, GitHub Copilot plan, and enabled features. Copilot may not follow every instruction perfectly; review changes and test them.

## Quick setup (VS Code on Windows)

1. Open your existing project folder in VS Code.
2. Keep this `.github` folder in the root of your project.
3. If your project already has a `.github` folder, merge files instead of overwriting them.
4. In VS Code, open **Copilot Chat**.
5. Select the **Agent** mode if available.
6. Start with the prompt from `examples/prompts.md`.
7. Check the **Agents** picker for `Teacher`, `Developer`, `Tester`, and `Reviewer` if your VS Code version supports custom agents.
8. To invoke a skill, ask Copilot to use the relevant skill by its name.

## Safety rules

- Make a backup or use Git before substantial changes.
- Never paste API keys, passwords, tokens, or private credentials into prompts.
- Do not accept a claim that something was tested unless the tool output or test result confirms it.

## Math Arcade

Math Arcade is a static HTML, CSS, and JavaScript game site. It includes 13 games, Bengali/English text, theme selection, 10 open levels per game, score/pass tracking, and account-based cloud progress. The three newest games—Number Grid, Word Spell, and Spot the Difference—currently support Vs Computer only. The computer score is a simulated rival score, not an AI that independently solves each challenge.

### Project files

- `index.html` — navigation, game cards, rules, progress tracker, game screen, and one email/password account form.
- `style.css` — responsive layout, game boards, progress tracker, and theme styles.
- `script.js` — navigation, game session/scoring, pass/fail states, Firebase Authentication, and Firestore progress reads/writes.
- `localization.js` — Bengali and English UI text, rules, and game prompts.
- `arcade-games.js` — the 13 challenge renderers. Each level contains 10 tasks.
- `firebase-config.js` — the Firebase Web App configuration object used by the static frontend.
- `firestore.rules` — owner-only progress access and rules for online rooms/matches.
- `functions/index.js` — callable Cloud Functions for online room operations, chat, rate limits, reports, and blocks.
- `firebase.json` — Firebase CLI paths for Firestore rules and Cloud Functions.

### What Firebase is used for

Firebase provides the project's account and cloud features:

| Firebase service | Used for |
| --- | --- |
| Authentication | Email/password sign-up, login, and logout |
| Cloud Firestore | Per-account best scores and online room/match data |
| Cloud Functions | Trusted online room operations and match chat/report/block actions |

This project does not currently use Firebase Storage or Analytics. Firebase is optional for local guest play; an account and deployed Firebase services are needed for cloud syncing and online matches. (বাংলায়: Firebase account login ও cloud progress সিঙ্ক করে; Firebase ছাড়াও guest হিসেবে game খেলা যায়।)

### Run the static site locally

The frontend has no package installation or build step. From the project root in PowerShell, start a local HTTP server:

```powershell
py -m http.server 8000
```

Open `http://localhost:8000` in a browser. Stop the server with `Ctrl+C`. Do not open the site using `file://` when testing Firebase Authentication; use localhost or an HTTPS host.

### Create and configure a Firebase project

1. Open the [Firebase Console](https://console.firebase.google.com/) and create a project. A Google Analytics connection is not required for this app.
2. In **Project settings → General → Your apps**, select **Add app → Web**. Register a Web App and copy its Firebase configuration object.
3. In **Build → Authentication → Sign-in method**, enable **Email/Password**.
4. In **Build → Firestore Database**, create a database. Choose the production/locked rules option; the repository rules will be deployed in a later step.
5. Add `localhost` and the production website hostname in **Authentication → Settings → Authorized domains**.
6. Open `firebase-config.js` and replace the placeholder values with the Web App's `apiKey`, `authDomain`, `projectId`, and `appId`. Keep the existing `window.mathArcadeFirebaseConfig` object shape. Do not paste a service-account key here.

The Web App config is public client configuration; it is not an authorization secret. Access is protected by Authentication, Firestore Security Rules, and Cloud Functions. Never put a Firebase Admin/service-account key, private key, or user password in frontend code or Git.

This repository is a plain static site, with no bundler or environment-variable substitution. A `.env` file or `process.env` value will not automatically be available to browser JavaScript. For this setup, configure the separate `firebase-config.js` file. If a build/deployment pipeline is added later, it can substitute public Web App settings at build time; private credentials must remain server-side.

### Configure and deploy Firestore rules

The app stores per-user progress at:

```text
users/{uid}/gameProgress/{gameId}
```

The document contains each level's best score. The rules in `firestore.rules` restrict progress reads and writes to the authenticated owner and allow only the game's known IDs. Room and match documents have separate membership checks.

Install the Firebase CLI if needed, then run these commands from the repository root:

```powershell
npm install -g firebase-tools
firebase login
firebase use <your-project-id>
firebase deploy --only firestore:rules
```

The CLI uses the existing `firebase.json` and deploys `firestore.rules`; no `firebase init` overwrite is needed. Review the deployed rules in the Firebase Console before enabling real users.

### Enable online rooms, matches, and chat

The original 10 games support the existing Online 1v1 flow. The three new games are deliberately computer-only for now: the UI disables Online 1v1 for them, and they are not added to the server's allowed online-game list.

Cloud Functions run on Node.js 20. From the project root, select the same Firebase project and deploy both services:

```powershell
firebase deploy --only firestore:rules,functions
```

Functions deployment may require the Firebase project's billing plan to be upgraded (often to Blaze). Follow any billing/setup prompts shown by Firebase. Test with two separate accounts: create a room for the same game and level, share the six-character room code, join from the second account, and test the match and chat controls.

The chat filter is limited and cannot guarantee that every harmful or unwanted message is blocked. Use report/block controls and do not share personal information. Match scores are supplied by the clients, so online matches are not cheat-proof or suitable for ranked competition. Expiring old waiting rooms also requires configuring a Firestore TTL policy if automatic cleanup is desired.

### Authentication, progress, and game rules

- **Sign up** creates an email/password account in Firebase Authentication; **Log in** uses that account. Firebase handles the password—the app does not save it.
- Guest scores are held only for the current browser session. Signed-in best scores are saved per account and game in Firestore.
- Each level has 10 tasks. Correct answers earn 10 points; 7/10 passes; 9/10 earns a Gold badge.
- All 10 levels are available from the beginning. A fail does not lock a level; use the progress page to review each level's best score and pass/fail state.
- Total points use the best result for each level, so replaying a level does not add duplicate points.

### Test the setup

1. Run the site through localhost or HTTPS and switch between Bengali and English; try Auto, Light, and Dark themes.
2. Open each game and confirm its level buttons are available from 1 to 10. Play a level and check the pass/fail result and score.
3. Open **Progress** and confirm the per-game level status and score. Guest data is temporary; reload to confirm it is not cloud-synced.
4. Sign up, log in, complete a level, reload the page, and confirm the saved score appears in the progress tracker.
5. If testing online play, deploy rules and Functions first, then test with two signed-in accounts. Confirm the three new games remain Vs Computer only.

Cloud behavior cannot be confirmed until you provide your own Firebase project configuration and deploy its rules/Functions. Never share passwords or service-account credentials to get help with setup.

### Troubleshooting

- **Firebase setup message appears:** check that `firebase-config.js` has the Web App's four required public values, with no `YOUR_...` placeholders.
- **Firebase failed to load:** check the internet connection and browser access to the Firebase CDN scripts in `index.html`.
- **Login is blocked:** confirm Email/Password is enabled and the current hostname is in Authorized domains.
- **Permission denied while saving progress:** deploy the latest `firestore.rules` to the same Firebase project configured in `firebase-config.js`.
- **Online buttons are unavailable:** sign in and deploy Cloud Functions; online matching is not enabled for Number Grid, Word Spell, or Spot the Difference.
- **Functions deployment fails:** confirm the selected project, Node.js 20 compatibility, Firebase CLI authentication, and any required billing setup.
