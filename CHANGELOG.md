# Changelog

All notable changes to CASECRAFT. Newest first.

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
