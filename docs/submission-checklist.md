# Daily Paradox — Devpost Hackathon Submission Checklist

This checklist prepares **Daily Paradox** for final submission to the **Reddit Game of the Day Hackathon** on Devpost.

---

## 📋 Pre-Submission Verification

### 1. Codebase Quality & Stability
- [x] **Type Checking:** Run `npm run test:types` (`tsc --build`) — zero compilation errors.
- [x] **Automated Tests:** Run `npm run test:unit` — 126 unit tests across 51 test suites pass with 0 failures.
- [x] **Linting:** Run `npm run lint` — ESLint passes with 0 warnings and 0 errors across all TypeScript files.
- [x] **Production Build:** Run `npm run build` — Vite compiles client and server bundles without warnings or bundle size issues.
- [x] **Secret Audit:** Verified no `.env`, local API keys, Reddit tokens, or credentials are committed to version control.
- [x] **Git Hygiene:** Working tree clean, `.gitignore` ignores `dist/`, `node_modules/`, `.devvit/`, and local caches.

---

## 📝 Devpost Form Fields

### 1. Project Title
```text
Daily Paradox
```

### 2. Tagline (Short Pitch — under 100 characters)
```text
A daily arithmetic deduction puzzle for Reddit where one button secretly lies.
```

### 3. About the Project / Description
*Use the structure from `README.md`:*
1. **Inspiration:** Daily logic puzzles (Wordle, 24 Game) meet deductive reasoning and social Reddit discussion.
2. **What It Does:** Every day at 00:00 UTC, Reddit players receive a Start value, Target value, and 4 operation buttons. Exactly one operation has a secretly altered behavior (the "Paradox"). Players observe equation logs, deduce the true rule, and solve in the fewest moves.
3. **How We Built It:**
   - **Frontend:** React 19, Tailwind CSS 4, Vite with accessible WCAG tap targets and keyboard shortcuts (`1-4`, `R`, `H`, `L`, `?`).
   - **Backend:** Node 22/24 serverless Hono architecture on Reddit Devvit with Devvit Redis persistence.
   - **Engine:** Pure deterministic arithmetic engine with BFS solver validating all 30 curated daily puzzles.
   - **Reddit Native:** Feed splash card (`splash.html`), expanded full view (`game.html`), daily leaderboards, and spoiler-safe share cards.
4. **Challenges We Overcame:** Preventing client-side rule leaks (`sanitizePuzzleForClient`), server-side move simulation for anti-cheat verification, UTC midnight timezone alignment, and multi-factor leaderboard tie-breaking.
5. **Accomplishments That We're Proud Of:** 100% test coverage with 126 unit tests, fluid responsive dark UI, and zero external dependencies outside Devvit.
6. **What's Next:** Community-authored weekly puzzles, sound design, and subreddit-vs-subreddit team challenges.

---

## 🎥 Media & Assets Checklist

- [ ] **Demo Video:** Record a video under 60 seconds following [`docs/demo-video-script.md`](./demo-video-script.md) and upload to YouTube / Vimeo / Loom.
- [ ] **Cover Image / Thumbnail:** Capture an attractive 1200x630 banner of the gameplay screen showing the dark aesthetic, number cards, and victory modal.
- [ ] **Screenshots:** Take 3–4 high-resolution screenshots:
  - Reddit Feed inline card (`splash.html`)
  - Active gameplay with equation log showing deduced paradox
  - Victory modal with score breakdown and streak
  - Real-time community leaderboard

---

## 🔗 Links & Repositories

- **GitHub Repository:** `https://github.com/K-HARISHWAR/daily-paradox.git`
- **Demo Video URL:** *(Insert your unlisted YouTube or Loom link after recording)*
- **Test Subreddit Post:** *(Insert link to live interactive post created via `devvit playtest` or `devvit upload`)*

> [!IMPORTANT]
> **Approval Notice:** Do not submit to Devpost or publish the Reddit app version to the Devvit App Directory without explicit team / user approval.
