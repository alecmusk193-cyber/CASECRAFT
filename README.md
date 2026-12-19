# CASECRAFT

An interactive business simulation and career development platform for aspiring Management Trainees and Management Consultants.

> **Think. Analyze. Decide. Deliver.**

CASECRAFT puts you in a stylized corporate city at the fictional company **Meridian Group**. You work through realistic missions (in-tray prioritisation, quantitative analysis, written management insight), build evidence across seven business competencies, and progress through illustrative career ranks. Everything is available in **English and Vietnamese**.

## Current version: v3.1

- **Mission 001 — "The First 90 Days"**
  - Stage 1: In-tray prioritisation (Email / Teams / Call inbox).
  - Stage 2: Quantitative & business analysis (data room, 10 calculation fields, interpretation, 60-second executive insight, 20 points).
  - Stages 3–5: previews only.
- **Rule-based scoring** with transparent criteria (not AI), per-field worked solutions, and a Learning Mode.
- **Career progression:** 8 illustrative ranks gated by XP *and* demonstrated competencies; XP is paid once per source via a ledger (no farming).
- **Interactive Career World:** Corporate HQ, Consulting Hub, Business Academy, Data Lab, Assessment Arena.
- **Practice loop:** rotating daily drills, weekly cases with mid-case events, weekly goals, flexible consistency tracking, reflection journal, performance-based achievements.
- **Performance profile:** competency levels, trends, evidence log.
- **New players** start clean as a Business Intern with a short onboarding; a separate **demo profile** (stored apart from real progress) is available for presentations.
- Mobile-friendly (tested at 375px). Optional sound (off by default).

See [CHANGELOG.md](CHANGELOG.md) for full details.

## Running it

CASECRAFT is a single self-contained HTML file (vanilla HTML/CSS/JS, no build step, no backend, no dependencies).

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
└── docs/
    └── screenshots/    # v3 screenshots (desktop + mobile)
```

## Screenshots

| Career World panel | Performance profile |
|---|---|
| ![World panel](docs/screenshots/world_panel.png) | ![Profile](docs/screenshots/profile_after.png) |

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
- Stages 3–5 and advanced missions are previews.
- Progress is local to one browser.

## Disclaimer

Meridian Group, its people and data are fictional and illustrative. Ranks and competency indicators are learning milestones inside CASECRAFT, not real job titles or objective assessments.
