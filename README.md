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
