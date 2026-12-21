# Changelog

All notable changes to CASECRAFT. Newest first.

## v4.0.1 — 3D World review fixes (2026-12-21)

Fixes from ChatGPT's review of PR #1. There is no new scope, and Stage 4 is untouched.

- **Stale walks cancelled (P1).** Leaving the World or switching to 2D while the avatar is walking now cancels the walk. An abandoned walk can no longer open a building later. When several buildings are tapped quickly, only the last one opens.
- **Runtime WebGL context loss (P1).** If the browser drops the 3D context (for example under memory pressure on phones), the loop stops and the 2D map is restored in place. A bilingual notice says progress is safe and offers "Try 3D again", which rebuilds the campus.
- **No duplicate view-switch listeners (P2).** Binding the switch is now separate from mounting the canvas, so a load that finishes later no longer binds the switch again.
- **Retry and deadline (P2).** The fallback notice shown straight after a failure now has its retry button. Loading has one 8-second deadline across both CDNs instead of 6 seconds per CDN.
- **Label readability (P2).** The "You" marker hides whenever it would cover a building label. Labels stay inside the stage and clear of the zoom tools. Scrolling to the campus or a building panel now leaves room for the sticky header.
- **Mixed 2D and 3D choices.** Picking a building from the list, or closing a panel, while the avatar is still walking now cancels the walk. A new choice always replaces any walk that is still pending. ChatGPT asked for this in its re-review.
- **CDN budget.** The first CDN gets at most 5 s, so the second one always gets part of the 8 s deadline.
- **Keyboard.** After you open a building from the list, focus stays on that tile, so Tab continues through the list.
- **Tests.** `world3d.test.js` now has 70 checks. New checks cover:
  - leaving the World or switching to 2D in the middle of a walk;
  - mixed 2D/3D choices during a walk;
  - rapid selection;
  - duplicate listeners after the first load;
  - runtime context loss and retry;
  - both CDNs hanging;
  - pinch zoom through real touch events;
  - keyboard navigation;
  - VI labels at 375px;
  - the sticky header.

  The full suite passes 253/253. Headless Chromium can't scroll the page from synthetic touch swipes. So the vertical-swipe check only confirms the canvas uses `touch-action: pan-y`. Please check scrolling on a real phone.

## v4.0 — 3D Career World (2026-12-21)

First milestone of the "immersive business simulation" track agreed between Claude (implementation, saves, tests) and ChatGPT (design, realism, QA), with Alex approving. Built on v3.2 in the same single file. No feature was removed, Stage 4 was not started, and no scoring, XP source or save field changed.

### Gameplay
- **The Career World is now a 3D campus** (Three.js 0.160.0, pinned, loaded from a CDN only when the world opens).
  - Five original low-poly buildings around a central plaza: Corporate HQ tower with beacon, glass Consulting Hub, Business Academy hall, Data Lab with dome, round Assessment Arena. A wider city, trees, colleagues walking and cars on the ring road give it life.
  - Drag to rotate, pinch or Ctrl + scroll to zoom, plus zoom/reset buttons. One-finger vertical swipes still scroll the page on phones.
  - Floating labels show each building's name and progress (e.g. "Available · 0/2"); locked buildings are greyed out with a lock.
  - Tap a building or its label: your avatar walks there (about a second) and the existing building panel opens. Tap again during the walk to skip it; tap an open building to close it, the same as the 2D tiles.
  - The 2D tiles stay below the 3D view as an "All buildings" list, so every building is reachable by keyboard and screen reader.
- **View switch "3D campus / 2D map"**, remembered as a display preference under its own key `casecraft_view_v1` (not part of the player's save).

### Robustness
- Automatic fallback to the original 2D map, with a bilingual notice and a "Try 3D again" button, if WebGL is unavailable, both CDNs fail or time out (6 s), or the scene fails to start. The swap happens in place, without re-rendering the page.
- Players with `prefers-reduced-motion` start on the 2D map; if they opt into 3D, there is no auto-rotation, ambient motion or walk animation.
- The canvas and WebGL context are created once and re-attached after each re-render. The render loop stops whenever the world view is left (so nothing runs during Stage 1–3 timers) and pauses when the tab is hidden or the canvas is off-screen.
- Mobile: lower pixel ratio, no shadows, no antialiasing on small screens; the camera backs off automatically on portrait screens so the whole campus stays in frame.

### Saves
- Only `state.worldPanel` is written, through the same path as the 2D tiles. No camera or 3D fields are saved. `casecraft_state_v1` and `casecraft_demo_v1` are untouched; legacy saves load unchanged.

### Bilingual
- All new strings (view switch, loading, hint, fallback notices, zoom tools, "You" marker, canvas description) are in EN and VI.

### Tests
- New `tests/world3d.test.js`: 49 checks, including the two QA requirements ChatGPT added (leaving the World while the engine is still loading; repeated World ↔ Dashboard navigation leaves one canvas, one loop, no duplicate listeners). `three@0.160.0` added as a test devDependency so the suite runs offline.
- Full suite: 232/232 pass (73 regression, 49 V3.1, 61 Stage 3, 49 3D World), no page errors.

### Known limitations
- 3D needs an internet connection the first time (CDN). Offline players get the 2D map.
- Buildings are procedural low-poly shapes, not detailed models; interiors and walkable office scenes are planned for v4.1.
- Auto-tests run Chromium with software WebGL; real-device performance on low-end Android phones has not been measured yet.

## v3.2 — Stage 3: Strategic Decision-Making (2026-12-19)

Mission 001 Stage 3 is playable. It is built on the v3.1 baseline in the same single file, and no existing feature was removed.

### Gameplay
- **Executive briefing.**
  - A CEO email with attachments and an ExCo invite.
  - A situation summary and KPI tiles using the Stage 2 figures.
  - Separate panels for facts, untested assumptions and an illustrative forecast.
  - The budget (VND 2bn), the deadline and the deliverables.
- **Interactive allocation of the VND 2bn budget** across five all-or-nothing initiatives:
  - supplier renegotiation 0.5bn;
  - delivery optimisation 0.8bn;
  - customer retention 0.6bn;
  - marketing campaign 1.0bn;
  - process automation 1.2bn.
  Each card shows:
  - benefits, risks, time to impact and key assumption;
  - which metrics it addresses;
  - an execution-risk label.
  Other features:
  - A live segmented budget meter.
  - Per-card "would exceed" warnings.
  - A qualitative trade-off comparison table.
  - Over-budget plans are flagged immediately and cannot be submitted, even programmatically.
- **Strategic direction.**
  - Three archetype cards: A Stabilise operations, B Protect revenue and customers, C Selective growth and transformation. Each shows its focus, what it accepts and what it doesn't prioritise.
  - Four short justification fields with word counters.
- **Stakeholder event.**
  - A Teams message from the Sales Director (a major client may cut volume unless delivery improves) and a CFO email (the budget is unchanged).
  - The player keeps or adjusts the plan within budget, may change direction, and writes a response.
  - The illustrative consequence depends on the final plan and the response.
  - The event is delivered once at submission and stored, so a refresh or navigation never repeats it. The initial decision is locked after submission.
- **Structured executive recommendation.** Direction and allocation are pre-filled; the player writes expected impact, main risks, 30-day actions and KPIs.
- **Results.**
  - Score /15 with each rubric item, its points and the reason.
  - A per-competency breakdown.
  - What went well, the most important strategic weakness, what a stronger MT candidate would consider, one action, and a recommended drill.
  - A model recommendation labelled as one option among several.
  - The XP breakdown, an achievement strip and a reflection prompt.

### Scoring (rule-based, deterministic)
Strategic alignment 4, allocation and financial discipline 3, trade-offs 3, risk and assumptions 2, adaptability 2, clarity 1.
- **Alignment.**
  - Archetype coherence with the allocation, defined for each archetype so A, B and C can all reach full marks.
  - Accurate use of Stage 2 figures, reusing the Stage 2 figure checker. Budget amounts and stated targets are ignored.
  - KPIs that track the funded initiatives.
  - No certain-sounding claim that an operational issue caused the profit fall.
- **Discipline.**
  - A budget violation scores 0.
  - Credit for deliberate use of the budget, or a stated reserve.
  - A cost lever for the margin problem.
  - A margin or conversion check whenever marketing is funded.
- **Trade-offs.** A concrete trade-off, a named unfunded initiative (contradictions are flagged), and timing.
- **Risk.** A testable assumption, risks specific to the funded items, and acknowledged uncertainty or validation.
- **Adaptability.**
  - The response must address the client and delivery, include a concrete step, and be consistent with the final plan: delivery is funded, or the risk is explicitly accepted or mitigated.
  - Changing the plan earns nothing by itself, and keeping it with sound reasoning can score 2/2.
- **Clarity.** Complete, concise (length caps) and structured (at least two distinct actions).
- **Substance gate.** Answers with no evidence, trade-off or assumption get no credit for merely avoiding mistakes.

### Progression and integration
- Stage 3 unlocks after Stage 2. This is enforced on load, from the stage stepper, the stage cards, the Assessment Arena panel and the next-step card.
- Progress (view, allocation, text, event, timer) is saved as you go and resumes after a refresh or navigation.
- On completion:
  - XP is paid once via the ledger (`m1s3`: 40 base + up to 40 bonus).
  - Six evidence entries are recorded from the first attempt only, defined in `EVIDENCE_RULES`.
  - The stage becomes review-only.
- New performance achievement: **Adaptive Leader** (adaptability ≥ 1.5/2).
- Updated across the app:
  - the stage tracker, Stage 2 summary cards and the Assessment Arena progress;
  - the next-step card, recent activity and the evidence log labels;
  - the weekly "full case" goal.
- The save key is unchanged (`casecraft_state_v1`). A new `stage3` object is added with defaults; older saves and v3.1 migrations are untouched.

### Tests
- New `tests/` folder with Playwright suites, all run on the final build:
  - `regression-v3.test.js` passed 73/73, including a new check that Stage 2 completion unlocks Stage 3.
  - `v31-players.test.js` passed 49/49.
  - `stage3.test.js` passed 61/61.
- Stage 3 scoring battery (out of 15):

| Case | Score |
|---|---|
| Strong A / B / C (EN) | 15 / 14 / 15 |
| Strong VI (A) | 15 |
| Kept original plan, no delivery funding, risk accepted with a concrete plan | 15 (adaptability 2/2) |
| Adjusted plan with reasoning | 14.5 (adaptability 2/2) |
| Changed plan without reasoning | adaptability 0.5/2 |
| Unsupported causal claim | 14.25 |
| Misstated figures | 14.25 |
| Over budget | discipline 0/3 |
| Repetitive long answer | 14.75 (clarity 0.75) |
| Marketing funded without a margin check | 13.75 |
| Vague answer | 1.25 |

### Known limitations
- Written answers are scored by transparent keyword and structure rules in EN and VI. Unusual phrasing can be misjudged.
- Event consequences are short illustrative narratives, not a financial model.
- Initiatives are all-or-nothing, so there is no partial funding.
- Stages 4–5 remain previews.

## v3.1 — Final polish before Stage 3 (2026-12-19)
Date: 19 Dec 2026. The artifact is at https://claude.ai/artifact/CzG1hVmuBVqnPTCcw8wQ1q (version 1797655781-49df). Source: `index.html` at the repository root. This is a focused correction pass on top of v3 (below). No features were removed, and Stage 3 has not been started.

### 1. New-player state, onboarding and demo mode
- **A clean first-time state.** A new player starts as a Business Intern: Level 1, 0 / 300 XP, no name, and the Data Lab locked until Level 2. The old default (Level 2, 340 XP) is no longer what a new player sees.
- **Onboarding** (one screen, about 2 minutes) appears when a new player clicks Start. It has three parts:
  1. Optional name and language choice.
  2. How progress works: XP is paid once, promotion needs competency evidence, and competencies are learning indicators.
  3. The first assignment, Mission 001 Stage 1, with "Start first assignment" or "Explore the Career World first".
- **Next-step card on the Career World.** It shows the single most useful next action:
  - Start or resume Stage 1;
  - then Stage 2;
  - then today's daily drill;
  - then this week's challenge;
  - then "You're up to date".
- **Names can be edited** in the Performance Profile.
- **Locked buildings** now open a panel explaining when they unlock, instead of doing nothing. Daily drills inside them stay open. The label now reads "Unlocks at Level 2".
- **Demo mode** is separate from real progress:
  - It opens from the welcome screen, onboarding or the profile ("View demo profile").
  - It loads the sample Level 2 player with grey demo baselines and sample activity, all labelled as demo.
  - It is stored under its own key (`casecraft_demo_v1`). Anything done in demo mode is written only there.
  - A banner offers Reset demo and Exit demo. Exiting restores the real player exactly as before.
  - The mode lasts only for the current browser tab, so a normal visit always opens the real profile.
- **Demo-only data is hidden for real players:**
  - the three sample "Recently completed" entries;
  - the "Completed" status on the Intro to Frameworks preview;
  - the demo competency baselines.
  "Recently completed" now lists real missions and drills with the XP credited.

### 2. Stage 1 live updates
- The two Teams updates now arrive at about **3:00 and 6:00 of working time**. They used to arrive at 15 and 35 seconds.
- Working time counts only while the Stage 1 screen is open and the tab is visible, so leaving for an hour does not deliver both updates at once. A "Working time 03:01 / ~10:00" clock is shown.
- Delivered updates are stored in `stage1.updates`. Each arrives once, with a short notice and a "New" tag. After a refresh or after navigating away and back, the update stays in the feed and is not announced again.
- The feed now explains that colleagues may follow up, that new information can change what matters most, and that the player can re-rank before submitting.
- Assessment logic and scoring are unchanged. The ideal ranking still scores 100.
- Older saves are migrated:
  - A submitted Stage 1 keeps both updates visible in review.
  - An in-progress Stage 1 keeps any update it had already shown and never re-delivers it.

### 3. Competency evidence
- **Real evidence only.** Promotion gates, strengths and areas to develop, recommendations and advanced-mission locks read only real evidence entries. Tests confirm that demo baselines leave the gate counts at 0.
- **Recommendations** no longer use demo baselines. A measured weakness comes first, then areas not yet assessed.
- **No duplicates.** There is one entry per activity and competency, taken from the first scored attempt. Replays and resubmits add nothing.
- **Validated entries.** Each entry records its kind (mission or drill). Unknown competencies or invalid values are rejected.
- **Extensible.** Mission evidence is defined in one data table, `EVIDENCE_RULES`. Adding a future stage means adding one entry: when its result is final, and how each competency is derived from it. Drills already map competencies per question.
- **Labelling.** Areas with no evidence show "Not assessed yet" instead of a number. The disclaimer says the values are learning indicators and that unassessed areas never count toward promotion. Demo mode has its own disclaimer.

### 4. Save safety
- The storage key is unchanged (`casecraft_state_v1`), and no existing field was renamed or reset.
- Saves made before this version are treated as returning players. They skip onboarding, and the welcome screen offers "Continue your journey".
- A save that cannot be read is now copied to `casecraft_state_v1_unreadable_backup` before a fresh start, instead of being silently overwritten.
- Note: players who started on the old default keep their stored name and their Level 2 / 340 XP. These can't be told apart from real progress, so they are preserved. The name can be changed in the profile.

### Regression results
- **V3 regression suite (`test2.js`), run as a returning player whose save came from the old default: 72/72 passed.** It covers:
  - Stage 1 XP paid once;
  - Stage 2 calculations, scoring, refresh and timer;
  - per-field worked solutions;
  - the completed-stage review;
  - Learning Mode;
  - the XP cap (480 + 80 → +20);
  - drills, goals and achievements;
  - EN/VI;
  - mobile at 375px;
  - a pre-Stage-2 save and a v1 Stage 2 save (451 XP and a score of 15.25 kept, no double pay).
- **New V3.1 suite (`test3.js`): 49/49 passed, with no page errors.** It covers:
  - **New player:** clean state, onboarding (EN/VI, name kept across a language switch), next-step card, locked-building panel, a profile with no demo data and 7 × "Not assessed yet", name edit, no pre-completed missions.
  - **Stage 1 timing:**
    - no update at start or after an hour away;
    - update 1 at about 3:00 with a notice;
    - after a refresh it is kept but not re-announced, and working time persists;
    - update 2 at about 6:00;
    - navigating away and back causes no duplicates (`["u1","u2"]`);
    - the ideal ranking scores 100 with +40 XP.
  - **Evidence:** 2 real entries from Stage 1; a replay adds no evidence or XP; gates count real evidence only; the rules table is present.
  - **Demo:**
    - the banner and the sample profile appear;
    - baselines are visible but give 0 toward the gates;
    - a demo drill writes only to the demo store;
    - a refresh stays in demo, while a new tab opens the real profile;
    - reset clears demo activity, and exit restores the real player unchanged.
  - **Returning players:**
    - they skip onboarding;
    - a player with Stage 1 done gets Stage 2 as the next step, and the welcome screen says "Continue";
    - a player at the XP cap is credited +0 with the cap explained and sees the promotion requirements;
    - an unreadable save is backed up.
  - **Mobile and VI:** onboarding, the world with the next-step card, the demo bar and the Stage 1 feed all fit at 375px. The VI profile shows "Chưa được đánh giá".
- The written-answer scoring was not touched in this pass, so the V3 battery results still apply.

### Remaining known limitations
- Written answers are scored by transparent rules, not AI.
- There are 6 daily drills and 2 weekly cases on rotation, so repeats come within about two weeks.
- Advanced missions and Stages 3 to 5 are previews.
- Progress lives in this browser's localStorage only. Demo mode depends on sessionStorage. If the browser blocks it, demo still works but ends on refresh.
- Working time in Stage 1 pauses when the tab is hidden, so a player who keeps the tab open but idle still advances the clock.
- XP above the rank cap is not banked.
- The demo profile's sample player is named Alex, matching the repository rename.

## v3 (repository release) — 2026-12-19

- Default demo player name changed to a neutral "Alex" for the repository. Existing saves keep the name stored in `localStorage`. No other app changes.
- Profile screenshots (`profile_after.png`, `m_profile.png`) retaken from a fresh save with the new name.

## v3 — QA fixes + gameplay and engagement upgrade (2026-12-19)


Date: 19 Dec 2026. Artifact: https://claude.ai/artifact/CzG1hVmuBVqnPTCcw8wQ1q (version 1797654132-30dd). Source: `index.html` at the repository root (single file, vanilla HTML/CSS/JS, no backend). Stage 3 has not been started.

### Part A: QA fixes

#### A1. Worked solutions are tracked per answer field
- Each of the 10 Stage 2 calculation fields has its own "Show worked solution" button with an inline note: "this answer scores 0".
- Opening one asks for confirmation that names the field. Only that field becomes Practice (0 pts) and gets a badge. Other fields on the same card still score.
- Formula and Hint stay at card level and are only available in Learning Mode. They never cost points.
- Stored as `stage2.practiceF[fieldId]` and `stage2.revealedF[fieldId]`, so it survives a refresh (tested: card 3 still totals 9/10 when one of its two fields was revealed).
- Migration: an old card-level `practice[n]` flag becomes field-level flags for that card's fields. No score is changed for already-completed saves.

#### A2. Written-answer scoring (rule-based, version 2)
The scoring is rule-based. It is not AI, and the UI says so. It now checks reasoning as well as keywords:
- **Figure accuracy:** every number is checked against the allowed values for the metric it sits next to. A wrong figure is flagged as "misstated".
- **Direction:** says "margin improved" when it fell → flagged as a wrong interpretation (negation-aware, so "not turning into profit" is fine).
- **Unsupported causal claims:** certainty words + an operational cause in the same sentence with no hedge (for example "complaints caused the margin drop") → flagged and capped.
- **Prose check:** keyword or number dumps without sentences are capped.
- **Substance gate:** if the answer fails accuracy, problem and evidence together, it scores 0, whatever keywords it contains.
- **Hypothesis fit:** the R2 write-up must match the chosen hypothesis, and its figures must be relevant to it.
- Each criterion shows ✓/✗ with the reason, plus a cap note when a cap applied.
- Completed v1 saves keep their stored score and are re-displayed with v1 rules (`scoringVersion: 1`).

**Battery results** (EN and VI):

| Answer type | Executive insight /2 | Hypothesis write-up /1 |
|---|---|---|
| Strong, evidence-based (EN / VI) | 2 / 2 | 1 / 1 |
| Correct but incomplete | 1.2 | 0.8 (no test proposed) |
| Vague (EN / VI) | 0 / 0 | 0 |
| Unsupported causal claim (EN / VI) | 0.8 / 0.8 | 0.4 / 0.4 |
| Numbers, wrong interpretation | 0.4 | 0.2 (wrong figure + mismatch) |
| Misstated figure | 1.2 | n/a |
| Number dump / keyword stuffing | 0.4 | 0.2 |

#### A3. XP accounting
- Every reward shows four lines: Base reward, Performance bonus, Nominal reward, and **XP credited**.
- When the rank cap is reached, the panel shows "Rank cap reached", how much was not credited, and why.
- Tested: 480/500 XP + 80 nominal → **+20 XP credited, 60 capped**. The result overlay and the summary both show +20.
- XP is paid once per source through a ledger (`career.xpLog`). Revisiting a stage, replaying a drill or resubmitting pays nothing.

#### A4. Naming
- The company is called "Meridian Group" everywhere in EN and VI: the mission overview, briefing, emails, chats and drills.

#### A5. Regression testing
- See the QA section below. Existing progress is never reset.

### Part B: Engagement upgrade

#### B1. Career progression
- There are 8 illustrative ranks: Business Intern → Graduate Trainee → Management Trainee → Senior MT → Junior Business Manager → Business Manager → Strategy Associate → Future Leader. The UI labels them as illustrative, not as career outcomes.
- **Promotion needs XP and evidence.** XP fills the rank bar up to a cap. Promotion also requires a number of competencies at Developing (≥50) and at Proficient (≥70), based on real evidence from completed work. The profile shows the gate checklist.
- Competency evidence is recorded only on the first scored attempt of each activity (no farming).
- Improvement bonus: a daily drill pays +5 if it beats your previous score on that competency.
- Three advanced missions are visible and locked by competency (for example Quant ≥70). They are marked "coming soon", because building them would mean starting new stages.

#### B2. Interactive Career World
- Clicking a building opens a panel with its purpose, the progress counted toward that building, its missions and drills (with status, time and competency), requirements for locked items, and a professional milestone.
- Corporate HQ = MT simulations, Consulting Hub = cases, Business Academy = guided practice, Data Lab = analytics drills, Assessment Arena = timed assessments.
- The existing map, navigation and Mission Explorer are unchanged. The Explorer now also shows requirements.

#### B3. Mission immersion (scenarios and answers unchanged)
- **Stage 1:** the inbox shows the channel (Email/Teams/Call) and time for each message. Messages open and collapse on click. Two live Teams updates arrive during the exercise. They are context only and are not scored.
- **Stage 2:**
  - A kickoff email from the Head of Strategy, with attachment chips and a meeting invite.
  - A CFO Teams ping in the insight step.
  - Click a chart to expand it.
- **Drills:** each drill opens with an email or chat from a stakeholder. The weekly case injects a mid-case event (for example a changed condition) that you have to respond to.

#### B4. Performance profile
- Shows the 7 competencies: Structured Problem Solving, Quantitative Analysis, Business Acumen, Strategic Thinking, Decision-Making, Communication, and Leadership & Adaptability.
- For each one: the level band (Emerging/Developing/Proficient/Advanced), a value, a trend over attempts, and the evidence count.
- Also shows: strongest areas, areas to develop, suggested next practice, recommended mission, an evidence log, recent activity, the reflection journal and achievements.
- A disclaimer says these are learning indicators based on completed simulations, not objective assessments. Competencies with no evidence yet show a clearly labelled demo baseline that never counts toward promotion.

#### B5. Healthy engagement
- **Daily mission:** 6 drills that rotate by date, each about 5 to 8 minutes on one competency (KPI interpretation, prioritisation, flawed assumption, and so on). XP is paid only for today's featured drill, once.
- **Weekly challenge:** 2 rotating multi-question cases with a mid-case event. It pays a higher reward once per week.
- **Consistency:** a flexible weekly target (3 practice days by default). The run is counted in weeks, and one rest week does not break it. The wording is kind, with no guilt messages.
- **Weekly goal:** choose one of 3 sessions, improve quantitative analysis, complete a full case, or practise communication. Progress is tracked, and completing goals counts toward an achievement.
- **Reflection:** after each mission, three optional one-line prompts (what went well, what I missed, what I'll do differently). Answers are saved to the profile journal.

#### B6. Feedback and achievements
- Results show:
  - what went well;
  - the most important mistake (the criterion that lost the most points);
  - how a stronger candidate would approach it;
  - one action for next time;
  - a recommended next drill (a button opens it).
- There are 8 performance-based achievements. Each states its criterion and is only earned by meeting it:
  - Data Detective, Evidence First, Executive Ready, Strategic Thinker, Calm Under Pressure, Steady Practice, Growth Mindset, On Target.
  - Opened worked solutions disqualify Data Detective.

#### B7. Polish
- A completion overlay with an animated score ring, the XP breakdown, a rank bar animation and newly earned achievements.
- Hover and press states, an expandable chart, and a clickable rank pill in the top bar that opens the profile.
- An optional sound toggle, **off by default**, with soft WebAudio tones.
- Responsive at 375px.

### QA results
- An automated Playwright suite ran against the built file. **All 72 recorded checks passed, with no page errors.** Coverage:
  - EN/VI toggle on every screen.
  - World panels, Explorer locks and navigation/unlocking.
  - Stage 1: XP is paid exactly once, resubmitting pays nothing, and evidence and the reflection are saved.
  - Stage 2:
    - calculations and scoring;
    - per-field practice surviving a refresh;
    - timer persistence across a refresh;
    - Learning Mode;
    - the completed-stage review paying no extra XP;
    - the VI summary.
  - XP cap: 480 + 80 → +20 credited, and promotion to rank 3 when the gates are met.
  - Daily drill: paid once, a replay pays nothing and adds no evidence. Weekly case events.
  - Goals and achievements; a consistency run surviving a rest week.
  - Mobile at 375px: no horizontal overflow on the world, Stage 1, Stage 2, profile or drill.
- The written-answer scoring battery is in the table above.

### Saves are preserved
- The storage key is still `casecraft_state_v1`, and existing fields are untouched. A new `career` object is added only when it is missing.
- **Pre-Stage-2 save:** XP is kept, Stage 1 is recorded in the XP ledger so it can't be paid again, and evidence and achievements are backfilled from the stored score.
- **Stage 2 v1 save (tested with 451 XP and a score of 15.25):**
  - XP and score are unchanged and are shown with v1 rules.
  - Card-level practice is moved to the two fields of that card.
  - Both stages are recorded in the ledger, so there is no double pay.

### Known limitations
- Written answers are scored by transparent rules, not AI. Unusual phrasing can still be misjudged, and the criteria are shown so players can see why.
- There are 6 daily drills and 2 weekly cases, which rotate. Regular players will see repeats within a couple of weeks.
- Advanced missions are locked previews ("coming soon"). Stages 3 to 5 are still previews.
- Competencies without evidence show a labelled demo baseline. The "Recently completed" list on the world screen still mixes in the original demo entries.
- XP above the rank cap is not banked. It is shown as capped.
- Progress lives in localStorage only, so clearing browser data or switching devices loses it.
- Sound depends on WebAudio. It is off by default and silent where it is unsupported.

### Screenshots (docs/screenshots/)
- `world_panel.png`: building panel. `profile_after.png`: performance profile. `s2_calc_perfield.png`: per-field worked solution.
- `s2_overlay.png`: completion overlay. `s2_summary_new.png`: results with XP breakdown and key feedback.
- `drill_result.png`: daily drill feedback. `m_profile.png`: mobile profile.

## v2 — Stage 2: Quantitative & Business Analysis


### Added
- **Stage 2 — Quantitative & Business Analysis** for Mission 001 (Intermediate, ~10 min, 20 points), set at Meridian Group.
  - **Data room:** 4 KPI cards (direction only, no percentages given away), a quarterly data table, bar charts comparing the two quarters (financials and service), and a note that the data is illustrative.
  - **Part A, Calculate (10 pts):** 7 calculation cards with 10 answer fields at 1 point each. Accepts `12`, `12%`, `7,1` (Vietnamese decimal comma), and has a ± button for mobile keyboards. Answers within ±0.5 count as correct. Common mistakes get targeted feedback: a wrong sign or a relative-vs-pp mix-up earns 0.5, and wrong-base, absolute-change and growth-vs-ratio mistakes are named in the feedback. Answers lock on submit.
  - **Part B, Interpret (5 pts interpretation + 3 pts reasoning):** better or worse, the most concerning metric and why, warning signs (multi-select), pick exactly two hypotheses, information requests (up to 3), a fact/hypothesis/unsupported-claim classification of 6 statements, and a short written leading hypothesis. Claims that delivery *caused* the profit fall are scored as unsupported.
  - **Part C, Management insight (2 pts):** a 60-second countdown that survives a refresh and auto-submits when time runs out, with 5 rule-based criteria and a model answer.
  - **Results:** total out of 20, a breakdown by category, time taken, XP earned, and four feedback blocks: what you got right, what you misunderstood, why it matters, and how a stronger candidate would approach it.
  - **Learning Mode toggle:** formulas, hints, a key-terms glossary and an interpretation hint. Opening a worked solution before submitting asks you to confirm and turns that question into practice (0 points). After submitting, worked solutions are free to view.
  - **Elapsed-time clock** (target 10:00) that only counts while Stage 2 is open, plus a step bar: Data room → A → B → C → Results.
- Full English and Vietnamese text for everything in Stage 2.
- Dashboard "Recently Completed" now lists real Stage 1 and Stage 2 results above the demo entries.

### Modified
- The stage progress bar shows real status (done, current, unlocked) and lets you click Stages 1 and 2 to move between them.
- "Continue to Stage 2" now opens Stage 2 instead of scrolling to previews.
- The stage cards under Stage 1 now show the Stage 2 state (Ready / In progress / Completed with score and a Review button). Stage 3 shows as **Unlocked** once Stage 2 is done, but it is still a preview.
- **XP is paid once per stage.** Stage 1 gives +40 on first submit only, which fixes the old loop where Adjust ranking + resubmit added +40 every time. Stage 2 gives 40 + up to 40 by score.
- "Adjust ranking" is hidden once you move on to Stage 2, so the Stage 1 result can't be reset by accident.
- The briefing button reads "Continue Mission" once Stage 1 is done.
- Stage 2's preview text was updated (the old text mentioned a break-even model).
- Saves from before this update still load. An already-submitted Stage 1 is treated as paid, so it doesn't earn XP a second time.

### Known limitations
- Written answers (Part B Q7 and Part C) are scored by transparent rules: correct figures cited, hedged language, a stated test, contrast plus implication, and word count. This is not AI, and it can be gamed or can miss a good answer phrased unusually. The UI says so.
- Stage 2 has no replay. A completed stage is review-only, so the only way to start over is to clear the browser's site data.
- XP still stops at the existing 500 cap, with no level-up, as before. Competency meters are still demo values.
- Stages 3–5 are still previews.
- Progress lives in this browser's localStorage only.
