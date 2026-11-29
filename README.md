# Daily Paradox 🧩

> **A daily arithmetic deduction puzzle for Reddit where one button secretly lies.**

[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-blue?logo=typescript)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19.3-61dafb?logo=react)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3-38bdf8?logo=tailwindcss)](https://tailwindcss.com/)
[![Devvit Web](https://img.shields.io/badge/Reddit-Devvit_0.15-FF4500?logo=reddit)](https://developers.reddit.com/)
[![Tests](https://img.shields.io/badge/Unit_Tests-126_Passed-brightgreen)](https://nodejs.org/)

---

## 🌟 Pitch & Overview

**Daily Paradox** is an interactive Reddit web game built for the Reddit Game of the Day Hackathon.

Every day at **00:00:00 UTC**, all Reddit users worldwide receive the exact same arithmetic puzzle: a **Start Number**, a **Target Number**, a **Par Goal**, and **4 Operation Buttons** (e.g. `+5`, `*2`, `-1`, `+4`). 

The twist? **Exactly one operation is a Paradox** — its button label lies, and it secretly computes an altered arithmetic transformation (for instance, a `+4` button that secretly adds `6`, or a `+2` button that inverts into `-2`).

Players cannot simply inspect network requests or UI code to find the secret rule. Instead, they apply buttons, observe the live equation history log, deduce the paradox through trial and error, and hit the target in as few moves as possible.

---

## 🎮 How to Play

1. **Check the Goals:**
   - Observe your **Start Number** and **Target Number**.
   - Note the **Par Goal** (optimal move count) and the **Move Limit**.
2. **Experiment & Deduce:**
   - Click or tap an operation button (or use keyboard keys `1`, `2`, `3`, `4`).
   - Look at the **Recent Equation Feedback**:
     - *Normal Move:* `3 [+5] = 8`
     - *Paradox Move:* `3 [+4] = 9 (Actual: +6)` with a distinct purple paradox badge.
3. **Reach the Target Exactly:**
   - Overshooting does not count as a win.
   - If you run out of moves, hit **Reset (`R`)** to try a new route without penalty.
4. **Use Hints Wisely:**
   - **Tier 1:** Deduction nudge (e.g., *"Observe the odd/even parity of your outputs"*).
   - **Tier 2:** Suspect narrowing (e.g., *"Focus on the addition operations"*).
   - **Tier 3:** Direct rule reveal (e.g., *"The +4 button actually adds 6"*).
   - Hints cost a modest score penalty (-100 pts per tier), but never prevent completion.
5. **Win & Share:**
   - Score up to **1,350+ points** with bonuses for par completion and pure deduction (zero hints).
   - Grow your daily streak and compare your score on the subreddit **Daily Leaderboard**.

---

## ✨ Features Implemented

- **🧩 Pure Arithmetic Deduction Engine:**
  - Standard arithmetic with strict integer division safety (no floating point fractions) and overflow protection ($\pm 999,999$).
  - Paradox operation mechanics: value offsets, operator inversions, constant replacements, and parity-dependent transformations.
- **🔍 Automated BFS Solver & Curated Catalog:**
  - Built-in Breadth-First Search solver verifies solvability, calculates optimal par paths, and guarantees fairness.
  - **30 hand-crafted, fully validated daily puzzles** in catalog with tiered hints.
- **🕒 Deterministic Daily System (UTC Midnight Reset):**
  - Unified daily reset at 00:00:00 UTC with real-time countdown timer (`hh:mm:ss`).
  - Deterministic epoch date mapping ensures every user plays the exact same puzzle on any given calendar day.
  - Development override support (`?puzzle=id` or `overrideIdOrIndex`).
- **🛡️ Server-Side Anti-Cheat & Sanitized Payloads:**
  - Client payloads are completely stripped of paradox definitions (`sanitizePuzzleForClient`) so players cannot cheat via Devvit network inspection.
  - Solutions are re-simulated and validated server-side on Reddit Devvit before scores or streaks are awarded.
- **💾 Player Persistence & Daily Streaks:**
  - Devvit Redis storage preserves player completion state, personal best scores, and consecutive day streaks with UTC reset awareness.
- **🏆 Community Daily Leaderboard:**
  - Real-time standings ranked by: **Score $\downarrow$ $\rightarrow$ Fewer Moves $\downarrow$ $\rightarrow$ Fewer Hints $\downarrow$ $\rightarrow$ Completion Timestamp $\uparrow$ $\rightarrow$ Alphabetical Username $\uparrow$**.
  - Highlights the current player's 1-based rank and handles empty state gracefully.
- **📱 Spoiler-Safe Result Cards & Reddit Loop:**
  - Share text generates an emoji deduction trail (`🟪` paradox move, `🟦` standard move, `🎯` target reached).
  - Secret rule is hidden by default; players can optionally toggle Reddit spoiler tags (`>!Secret Rule: ...!<`).
  - One-tap **"Discuss on Reddit"** connects directly to post comments via Reddit's native `navigateTo` API.
- **♿ Accessibility & Polish (WCAG 2.1 AA):**
  - Full keyboard shortcuts (`1-4` for operations, `R` for reset, `H` for hints, `L` for leaderboard, `?` for help, `Escape` to close modals).
  - Touch targets strictly enforced ($\ge 44\text{px}$ on mobile).
  - Accessible ARIA live announcements (`aria-live="polite"`), semantic headings, and high contrast colors.
  - Input debouncing prevents double-clicks or rapid tapping from corrupting game state.

---

## 🖼️ Screenshots & Media Placeholders

> *Note: Place screenshots and gameplay recordings in `docs/assets/`.*

### 1. Reddit Feed Post (Inline View)
```markdown
![Reddit Feed Inline View](docs/assets/feed-splash.png)
```
*(Shows `splash.html` inside Reddit feed with today's challenge card, streak badge, and "Play Daily Puzzle" button)*

### 2. Gameplay & Deduction
```markdown
![Active Gameplay](docs/assets/gameplay-deduction.png)
```
*(Shows Start `3`, Target `23`, operation buttons, and live equation log highlighting deduced paradox `+6`)*

### 3. Victory & Score Breakdown
```markdown
![Victory Modal](docs/assets/result-modal.png)
```
*(Shows score calculation, par bonus, pure deduction bonus, streak counter, and share action)*

### 4. Community Daily Leaderboard
```markdown
![Daily Leaderboard](docs/assets/leaderboard.png)
```
*(Shows subreddit rankings, top scores, move counts, and current player rank)*

---

## 🛠️ Tech Stack & Architecture

```
daily-paradox/
├── src/
│   ├── client/                  # Frontend (React 19, Tailwind CSS 4, Vite)
│   │   ├── splash.html / .tsx   # Inline view for Reddit feed
│   │   ├── game.html / .tsx     # Expanded view (gameplay, keyboard nav, debouncing)
│   │   └── components/          # Modular UI components
│   │       ├── Header.tsx       # Title, date, countdown, stats, action controls
│   │       ├── NumberCard.tsx   # Start, current, target display cards
│   │       ├── OperationGrid.tsx# Accessible operation buttons with keyboard hints
│   │       ├── EquationLog.tsx  # Dynamic arithmetic history & paradox badge
│   │       ├── HintModal.tsx    # 3-tier progressive deduction system
│   │       ├── ResultModal.tsx  # Score breakdown, streak, share card, Reddit discuss
│   │       ├── LeaderboardModal.tsx # Subreddit leaderboard with tie-breaking
│   │       └── HelpModal.tsx    # Rules, shortcuts, and onboarding guide
│   ├── server/                  # Backend (Devvit Web Serverless, Hono)
│   │   ├── index.ts             # Server entry point & Hono router
│   │   ├── routes/api.ts        # REST endpoints (/api/daily, /progress, /leaderboard, /submit)
│   │   ├── core/storage.ts      # Devvit Redis storage client & move sequence validator
│   │   ├── core/post.ts         # Reddit menu item & post creation handlers
│   │   └── *.test.ts            # Test suites (126 unit tests across 51 test suites)
│   └── shared/                  # Isomorphic Game Engine & Types
│       └── engine/
│           ├── types.ts         # Strictly typed interfaces and type aliases
│           ├── operations.ts    # Arithmetic operations & paradox transformations
│           ├── engine.ts        # Game state reducer & move evaluation
│           ├── validator.ts     # Puzzle schema & deduplication validator
│           ├── solver.ts        # Breadth-first search solver & par calculator
│           ├── scoring.ts       # Transparent scoring model & score floor
│           ├── catalog.ts       # 30 curated daily puzzles
│           ├── daily.ts         # UTC date resolution & midnight countdowns
│           ├── streak.ts        # Consecutive streak logic
│           ├── leaderboard.ts   # Sorting & multi-factor tie-breaker
│           └── share.ts         # Emoji trail & spoiler-safe share formatting
├── devvit.json                  # Devvit Web configuration & post handlers
└── package.json                 # Scripts and dependencies
```

---

## 💻 Local Setup & Development

### Prerequisites
- **Node.js**: v22.x or v24.x (`>=24.0.0` recommended)
- **Reddit Developer Account** with Devvit CLI installed

### Installation
```bash
# Clone the repository
git clone https://github.com/K-HARISHWAR/daily-paradox.git
cd daily-paradox

# Install dependencies
npm install
```

### Verified Development Commands
```bash
# Run all 126 unit tests with Node's native test runner
npm run test:unit

# Type check all client, server, and shared code
npm run test:types

# Run ESLint across all TypeScript sources
npm run lint

# Compile production Vite bundles (client & server)
npm run build

# Start Devvit playtest in your test subreddit
npm run dev

# Upload app version to Reddit Devvit
npm run deploy
```

---

## 🕹️ Testing & Playing on Reddit

1. **Log in to Devvit:**
   ```bash
   npx devvit login
   ```
2. **Create a Test Subreddit:**
   - Create a private subreddit on Reddit (e.g. `r/DailyParadoxTest`).
3. **Launch Playtest:**
   ```bash
   npx devvit playtest r/DailyParadoxTest
   ```
4. **Create a Game Post:**
   - Navigate to your test subreddit on Reddit.
   - Click the subreddit `...` (more actions) menu or moderator menu and select **"Create Daily Paradox Post"**.
   - An interactive post will be published immediately displaying the inline `splash.html` card.
   - Click **"Play Daily Puzzle"** to enter the expanded full-screen gameplay experience.

---

## 📐 Puzzle Design & Daily-Reset Policy

- **Reset Time:** Exactly **00:00:00 UTC** every night.
- **Deterministic Resolution:** Daily puzzles map to an epoch index (`Math.floor(Date.UTC / 86400000)`). The catalog rotates seamlessly through 30 curated puzzles without duplicate days or unvalidated states.
- **Fairness Guarantee:** Every puzzle in the catalog is mathematically verified by our Breadth-First Search solver (`solvePuzzle`) to ensure:
  - At least one valid solution exists within `moveLimit`.
  - The paradox operation can be clearly deduced from its arithmetic outcome.
  - The optimal path matches the specified `parMoves`.

---

## 👥 Team & Contributors

- **Lead Developer & Game Designer:** [Your Name / @RedditUsername]
- **Project Repository:** [https://github.com/K-HARISHWAR/daily-paradox](https://github.com/K-HARISHWAR/daily-paradox)
- **Built for:** Reddit Game of the Day Hackathon 2026

---

## 🔮 Known Limitations & Roadmap

### Current MVP Scope
- **Client Offline Resilience:** The game engine runs entirely client-side for ultra-responsive input, but submitting final scores to the community leaderboard requires a connection to Reddit's Devvit Redis service.
- **Audio & Haptics:** Sound effects and audio cues are currently omitted to keep the bundle ultralight (<150KB) and conform to Reddit autoplay restrictions.

### Planned Post-Hackathon Improvements
1. **Community Puzzle Authoring:** Enable weekly featured puzzles authored and submitted by Reddit community members through a verified solver validator.
2. **Subreddit vs. Subreddit Battles:** Aggregate daily participation and streak scores into subreddit team leaderboards.
3. **Soundtrack & Sound Synthesis:** Optional ambient synth chimes using Web Audio API (zero audio file assets required).
