# CASECRAFT

An interactive business simulation and career development platform for aspiring Management Trainees and Management Consultants.

> **Think. Analyze. Decide. Deliver.**

CASECRAFT puts you in a stylized corporate city at the fictional company **Meridian Group**. You work through realistic missions (in-tray prioritisation, quantitative analysis, written management insight), build evidence across seven business competencies, and progress through illustrative career ranks. Everything is available in **English and Vietnamese**.

## Current version: v4.0.1 (3D Career World)

- **Mission 001 — "The First 90 Days"**
  - Stage 1: In-tray prioritisation (Email / Teams / Call inbox).
  - Stage 2: Quantitative & business analysis (data room, 10 calculation fields, interpretation, 60-second executive insight, 20 points).
  - Stage 3: Strategic decision-making (CEO briefing, VND 2bn budget allocation across five initiatives, three strategic archetypes, a client escalation that tests adaptability, a structured executive recommendation, 15 points).
  - Stages 4–5: previews only.
- **Rule-based scoring** with transparent criteria (not AI), per-field worked solutions, and a Learning Mode.
- **Career progression:** 8 illustrative ranks gated by XP *and* demonstrated competencies; XP is paid once per source via a ledger (no farming).
- **3D Career World (v4.0):** a Three.js campus with Corporate HQ, Consulting Hub, Business Academy, Data Lab and Assessment Arena. Drag to rotate, pinch or Ctrl+scroll to zoom, tap a building and your avatar walks over and opens it. Falls back to the 2D map automatically if WebGL or the CDN is unavailable, and starts in 2D for players who prefer reduced motion.
- **Practice loop:** rotating daily drills, weekly cases with mid-case events, weekly goals, flexible consistency tracking, reflection journal, performance-based achievements.
- **Performance profile:** competency levels, trends, evidence log.
- **New players** start clean as a Business Intern with a short onboarding; a separate **demo profile** (stored apart from real progress) is available for presentations.
- Mobile-friendly (tested at 375px). Optional sound (off by default).

See [CHANGELOG.md](CHANGELOG.md) for full details.

## Running it

CASECRAFT is a single self-contained HTML file (vanilla HTML/CSS/JS, no build step, no backend). The only external dependency is Three.js 0.160.0, loaded from a CDN (unpkg, then jsDelivr) when the 3D Career World opens; without it the game runs fully on the 2D map.

- **Simplest:** open `index.html` in a modern browser.
- **Or serve locally:**
  ```bash
  python3 -m http.server 8000
  # then open http://localhost:8000
  ```

An internet connection is only needed for the Google Fonts (Outfit, Public Sans); the app falls back to system fonts offline.

## Saved progress

Progress is stored in the browser's `localStorage` under the key `casecraft_state_v1`. Clearing site data or switching browsers/devices starts fresh. New versions migrate existing saves rather than resetting them.

## Repository layout

```
.
├── index.html          # The full application (single file)
├── README.md
├── CHANGELOG.md        # Version history (v2 Stage 2, v3 QA + engagement)
├── .gitignore
├── tests/              # Playwright browser tests (regression, V3.1 players, Stage 3)
└── docs/
    └── screenshots/    # Screenshots (desktop + mobile)
```

## Stage 3: Strategic Decision-Making

Unlocks when Stage 2 is complete. About 10 minutes, 15 points, EN/VI.

1. **Briefing.** The CEO's email, the Stage 2 figures (revenue +12%, operating profit −46.7%, margin 15% → 7.14%, complaints 420 → 610, on-time delivery 94% → 82%), with facts, untested assumptions and an illustrative forecast shown separately. Budget: VND 2bn. Deadline: Thursday's ExCo.
2. **Budget.** Five all-or-nothing initiatives: supplier renegotiation 0.5bn, delivery optimisation 0.8bn, customer retention 0.6bn, marketing campaign 1.0bn, process automation 1.2bn.
   - Each shows its benefits, risks, time to impact and key assumption.
   - A live budget meter shows the remaining budget and blocks over-budget plans; nothing exceeds 2bn silently.
   - A trade-off table compares the five qualitatively.
3. **Strategy.** Choose A *Stabilise operations first*, B *Protect revenue and customer relationships* or C *Selective growth and transformation*. Justify the choice in four short answers: fit with the evidence, trade-offs accepted, what is not prioritised, and assumptions.
4. **New development.** After the decision is submitted, the Sales Director reports that a major client may cut volume unless delivery improves, and the CFO confirms the budget is unchanged.
   - Keep or adjust the plan within budget, and explain why.
   - The consequence is shown (labelled illustrative).
   - The event is delivered once, stored, and never repeated on refresh or navigation.
5. **Recommendation.** A structured note: direction and allocation are pre-filled, then expected impact, main risks, first 30-day actions and KPIs.
6. **Results.**
   - Score /15 with every rubric item and the reason it was earned or lost.
   - A score per competency.
   - What went well, the most important weakness, what a stronger candidate would do, one action, and a recommended drill.
   - A model recommendation, presented as one strong option, not the answer.

**Scoring (rule-based, deterministic, not AI):**

| Criterion | Points |
|---|---|
| Strategic alignment with evidence | 4 |
| Resource allocation and financial discipline | 3 |
| Trade-off awareness | 3 |
| Risk and assumption evaluation | 2 |
| Adaptability to new information | 2 |
| Clarity of recommendation | 1 |

- There is no correct archetype: points come from consistency between the strategy, the allocation, the evidence and the reasoning.
- Budget violations score 0 on discipline.
- Misstated figures and unsupported causal claims lose points.
- Keeping the original plan with sound reasoning scores as well as changing it.
- Long answers don't earn more than concise ones.
- An answer with no evidence, trade-off or assumption gets no credit for merely "avoiding mistakes".

**Progression.**
- XP is paid once through the existing ledger: 40 base + up to 40 performance bonus.
- Competency evidence (Strategic Thinking, Decision-Making, Business Acumen, Quantitative Analysis, Leadership & Adaptability, Structured Problem Solving) comes only from the first scored attempt.
- A completed Stage 3 is review-only.
- New achievement: *Adaptive Leader*.

## Tests

```bash
cd tests
npm install            # installs Playwright; or use a global install
npx playwright install chromium
npm test
```

The suites are `regression-v3.test.js` (Stages 1–2, XP, drills, saves, mobile), `v31-players.test.js` (new/returning players, demo mode, Stage 1 timing, evidence) `stage3.test.js` (Stage 3 flow, scoring battery, VI, mobile) and `world3d.test.js` (3D campus: loading, tap-to-open, walk cancelling, lock state, render-loop pausing, 2D toggle, CDN/WebGL fallbacks incl. runtime context loss and hanging CDNs, reduced motion, keyboard, VI, 375px touch and pinch, legacy saves). The 3D suite serves the locally installed `three` package, so it runs offline. Output goes to `tests/output/`.

## Screenshots

| 3D Career World | 3D World on mobile |
|---|---|
| ![3D world](docs/screenshots/w3d_desktop.png) | ![3D mobile](docs/screenshots/w3d_mobile_world.png) |

| Career World panel | Performance profile |
|---|---|
| ![World panel](docs/screenshots/world_panel.png) | ![Profile](docs/screenshots/profile_after.png) |

| Stage 3 budget allocation | Stage 3 client escalation |
|---|---|
| ![Stage 3 allocation](docs/screenshots/s3_allocate.png) | ![Stage 3 event](docs/screenshots/s3_event.png) |

| Stage 2 per-field solution | Completion overlay |
|---|---|
| ![Stage 2 calc](docs/screenshots/s2_calc_perfield.png) | ![Overlay](docs/screenshots/s2_overlay.png) |

## Development principles

- Iterate on the single-file HTML/CSS/JS; no frameworks, backend or heavy libraries.
- Preserve existing features and save compatibility.
- Every user-facing string is bilingual (EN/VI).
- Realism over gimmicks: no XP farming, no fake AI.

## Known limitations

- Written answers use transparent rule-based scoring, which can misjudge unusual phrasing.
- Stages 4–5 and advanced missions are previews.
- Stage 3 written answers are scored with keyword and structure rules (EN/VI); unusual phrasing can be misjudged, which is why every point shows its reason.
- Stage 3 consequences of the client event are illustrative narratives, not a simulation model.
- Progress is local to one browser.

## Disclaimer

Meridian Group, its people and data are fictional and illustrative. Ranks and competency indicators are learning milestones inside CASECRAFT, not real job titles or objective assessments.
