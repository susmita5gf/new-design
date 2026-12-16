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

## Math Learning Game

এই project-এ Home-এর **Explore games** button game list খোলে; এরপর যেকোনো game card চাপলে তার level menu আসে। 10টি game-এর আলাদা challenge mechanics আছে, আর প্রতিটি game-এ 10টি level।

### চালানো

`index.html` browser-এ খুলে guest হিসেবে খেলা যায়। Guest progress শুধু বর্তমান page session-এ থাকে। Account progress sync করতে Firebase setup করে localhost বা hosted website থেকে চালান; সরাসরি `file://` থেকে email/password login কাজ করবে না।

### ফাইলগুলো কী করে

- `index.html` — navigation, 10টি playable game card, সব game-এর rules, level menu এবং email/password dialog রাখে।
- `style.css` — responsive layout, আলাদা game artwork, board ও challenge UI, level states এবং rewards-এর styling রাখে।
- `script.js` — page navigation, Firebase Auth, level unlock, score/reward হিসাব এবং Firestore progress load/save চালায়।
- `arcade-games.js` — Addition/Subtraction, Ludo, Chess Tactics, Memory Match, Carrom, Runner, IQ Patterns, Car Track ও Brain Sequence-এর আলাদা challenge তৈরি করে।
- `firebase-config.js` — Firebase Web app configuration রাখে। Placeholder বদলে নিজের Firebase project-এর values দিতে হবে; password বা service-account key এখানে রাখা যাবে না।
- `firestore.rules` — signed-in user যেন শুধু নিজের progress পড়তে/লিখতে পারে, তা enforce করে।
- `firebase.json` — Firebase CLI-কে Firestore rules ফাইলের path জানায়।

### Layout শেখা: ধাপে ধাপে

1. `.header` হলো sidebar-এর বাইরের container। Desktop-এ `position: fixed` ও `width` দিয়ে সেটিকে বাম পাশে রাখা হয়।
2. `main`-এর `margin-left` sidebar-এর জায়গা ছাড়ে, যাতে page content sidebar-এর নিচে না যায়।
3. `@media (max-width: 760px)` হলো responsive rule। ছোট screen-এ sidebar উপরে horizontal navigation-এ বদলায় এবং `main` পুরো width নেয়।
4. `.game-launch-card[data-game="ludo"]`-এর মতো selector প্রতিটি game card-কে আলাদা color ও artwork দেয়; card চাপলে তার নিজস্ব game শুরু হয়।
5. `arcade-games.js`-এ game ID অনুযায়ী আলাদা renderer আছে; যেমন Memory Match-এ card reveal, Chess-এ board square নির্বাচন, আর Brain Sequence-এ color sequence মনে রাখতে হয়।
6. `showPage()` section দেখায়/লুকায় এবং active navigation link-এ `aria-current="page"` বসায়। `homePlayBtn` একই function ব্যবহার করে Games screen খোলে।
7. Signup-এ email ও password Firebase Authentication-এ যায়। Progress `users/{uid}/gameProgress/{gameId}` document-এ থাকে; Firestore rules `uid` owner মিলিয়ে access দেয়।

### Firebase email/password login চালু করা

1. Firebase Console-এ project তৈরি করে Web app যোগ করুন.
2. **Authentication → Sign-in method**-এ **Email/Password** চালু করুন.
3. Web app-এর `apiKey`, `authDomain`, `projectId` ও `appId` values `firebase-config.js`-এ বসান। এগুলো client-side Firebase configuration; password বা private service key এখানে বসাবেন না।
4. Firebase Console-এ **Cloud Firestore** database তৈরি করুন.
5. Firebase CLI-তে project বেছে `firebase deploy --only firestore:rules` চালিয়ে `firestore.rules` deploy করুন.
6. **Authentication → Settings → Authorized domains**-এ `localhost` এবং deployed website-এর domain যোগ করুন.
7. VS Code-এর Live Server বা অন্য local HTTP server দিয়ে চালান। Production-এ HTTPS ব্যবহার করুন.
8. **Sign up** করে account তৈরি করুন; পরে একই email/password দিয়ে **Log in** করুন. Signed-in progress account-এ sync হবে; guest progress reload হলে মুছে যাবে.

Firebase Web config না থাকলে account login/sync কাজ করবে না; dialog-এ setup message আসবে। Internet connection প্রয়োজন। Password Firebase Auth-এ থাকে, app-এ নয়. Progress client থেকে পাঠানো হয়; rules account isolation দেয়, তবে competitive anti-cheat protection নয়.

### Level ও reward নিয়ম

- প্রতিটি level-এ 10টি task; প্রতি correct task-এ 10 points.
- 7/10 correct হলে level pass হয় এবং পরের level unlock হয়; কম হলে retry করতে হয়.
- 9–10/10 correct হলে সেই level-এর Gold badge পাওয়া যায়.
- Total points প্রতিটি level-এর best score থেকে গণনা হয়; একই level বারবার খেলে duplicate points পাওয়া যায় না.

### নিজে পরিবর্তন করে দেখুন

- Sidebar-এর রং বদলাতে `style.css`-এ `--page-bg`, `--panel-bg` ও `--accent-lime` variable খুঁজুন।
- Addition card-এর রং বদলাতে `.mode-card[data-mode="addition"]`-এর gradient পরিবর্তন করুন।
- Mobile breakpoint বদলাতে `@media (max-width: 760px)`-এর `760px` মানটি পরিবর্তন করুন।
- Game-এর challenge behavior বদলাতে `arcade-games.js`-এ ওই game ID-এর renderer দেখুন।
- Signed-in progress-এর access rules বদলানোর আগে `firestore.rules` পরীক্ষা করুন।

পরিবর্তনের পর game card খুলে 10টি task, level unlock, guest mode এবং signed-in cloud save আলাদা করে পরীক্ষা করুন।
