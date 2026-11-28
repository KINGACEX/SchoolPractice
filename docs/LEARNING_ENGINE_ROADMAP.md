# QUIZFORGE Learning Engine Roadmap

Status: PROPOSED — design specification, not yet implemented.
Scope: Android-first, offline-first, SHS-level study and NSMQ preparation.

## Product direction

QUIZFORGE should combine four systems:
1. NSMQ round and team practice.
2. Mental calculation fluency.
3. Curriculum-aligned subject learning.
4. Personal revision and mastery.

Keep the app free-first. Do not introduce paid APIs, advertising, account sign-in, cloud storage, or external voice services without explicit approval. Keep student records local and explain backup limitations.

## Learning principles

- Retrieval practice: ask learners to recall before showing the answer.
- Spaced review: revisit material after increasing intervals, adjusted by recall quality.
- Interleaving: mix related topics after learners have initial topic familiarity.
- Immediate explanatory feedback: explain the correct reasoning and why plausible distractors fail.
- Metacognitive calibration: let learners mark confidence separately from correctness.
- Worked examples and fading: show complete steps initially, then hide selected steps as competence improves.
- Deliberate practice: short sessions target a specific weakness and give measurable feedback.

These are learning-design principles, not guarantees of a particular score increase.

## Feature specifications

### 1. Revision Queue

Each question attempt should retain question ID and content version, correctness, response duration, confidence rating, mistake category where relevant, last attempt timestamp, next review timestamp, and consecutive successful reviews.

Proposed transparent starter schedule:
- Incorrect or low-confidence: review again in the same session, then next day.
- Correct but low confidence: review in 1–2 days.
- Correct with medium confidence: review in 3 days.
- Correct with high confidence: review in 7 days.
- Successful later reviews can extend to 14 and 30 days.

This is a starter schedule, not a claim to reproduce Anki's algorithm. Keep scheduling logic isolated and versioned.

### 2. Mistake Intelligence

Controlled mistake tags:
- Concept misunderstanding
- Formula selection
- Formula rearrangement
- Arithmetic / mental calculation
- Unit conversion
- Significant figures / rounding
- Keyword or definition omission
- Misread question
- Time pressure
- Guess / low confidence

After an attempt, offer a short explanation and targeted follow-up. Do not infer a mistake category automatically without evidence; allow "Not sure".

### 3. Mental Math Lab

Organise practice by number sense and estimation; four operations; fractions, decimals and percentages; ratio, rate and proportion; squares, cubes, roots and indices; algebraic substitution and rearrangement; standard form and significant figures; SHS Physics and Chemistry calculations.

Modes:
- Learn: untimed, hints and worked steps.
- Accuracy: no speed pressure; track correctness.
- Fluency: short timed sets after untimed practice.
- Mixed: interleave skills.
- Team Relay: rotate turns and record each member's results.
- Error Replay: retry missed calculations with changed values.

Do not reward speed when accuracy is poor. Proposed default gate: at least 85% accuracy across 20 attempts before shorter time targets unlock.

### 4. Adaptive Drill Builder

Inputs: subject and topic, difficulty, question count, available time, objective (learn / revise / compete), and optional weak-topic weighting.

Selection should include due revision questions and weak topics, mix in some previously mastered topics, avoid repeating the same question too frequently, preserve source and difficulty metadata, and explain why questions were selected.

### 5. Understanding Engine

Question review should support hints before answers, formula or principle selection, step-by-step solution reveal, units and significant-figure checks, a teach-back prompt, and a parallel question with different values.

Use concise WASSCE/SHS-appropriate explanations. Flag content needing teacher review.

### 6. NSMQ Simulation

Separate official format data from training adaptations:
- configurable round set by competition stage/year;
- official scoring and timing metadata with source and effective date;
- solo-practice limitations clearly disclosed;
- multi-team buzzer simulation as a later milestone;
- no claim of official affiliation or official past-question status unless provenance is verified.

### 7. Study Planner and Reports

Add learner-selected weekly subject targets, daily short-session suggestions, due-review count, topic mastery based on recent evidence (not XP), weekly reports of accuracy, retention, time and mistake categories, and optional local reminders only after permission.

XP and badges remain motivational and must not be presented as academic mastery.

## Data and privacy requirements

- Keep local-first storage for the initial release.
- Do not store passwords or sensitive personal information.
- Provide JSON export and import with schema validation.
- Make clear that profiles on one device are not secure accounts.
- Never silently overwrite an existing question during import.
- Include a data schema version and migration tests.

## Content quality requirements

- Use NaCCA / Ghana SHS curriculum as the primary scope.
- Limit initial strand samplers to a maximum of two representative topics per strand.
- Keep question difficulty within SHS scope.
- Label every question as verified official past question (traceable source and year), teacher-provided, textbook-derived (title/edition/page where available), or original practice question.
- Independently verify answers, units and explanations.
- Never label an original question as an official NSMQ question.
- Include review status: draft / checked / teacher-reviewed.

## Delivery sequence and acceptance criteria

### P0 — Restore a clean build
- Fix existing TypeScript/JSX errors before feature work.
- Production web build must pass.
- Preserve current features and local profile data compatibility.
- Re-run Android debug APK workflow and confirm artifact exists.

### P1 — Protect the current learning record
- Add versioned local data schema.
- Test create/switch/relaunch profiles.
- Test export/import and malformed JSON rejection.
- Test profile history isolation.

### P2 — Revision Queue + Mistake Intelligence
- Add attempt metadata and review scheduling.
- Unit-test due dates, confidence handling and schedule progression.
- Add a revision-only drill.
- Confirm offline operation.

### P3 — Mental Math expansion
- Add skill taxonomy and untimed Learn mode.
- Add Accuracy, Fluency, Mixed, Team Relay and Error Replay.
- Add accuracy-gated speed progression.
- Validate generated arithmetic answers with deterministic tests.

### P4 — Adaptive drills + Understanding Engine
- Add transparent question selection.
- Add hints, worked steps, teach-back and parallel questions.
- Audit explanations and distractors.

### P5 — NSMQ simulation + Study Planner
- Add configurable round rules and source metadata.
- Add buzzer/team simulation.
- Add weekly planning and progress reports.

## Testing gate

A feature is not complete until TypeScript and production build pass, relevant unit tests pass, Android APK workflow succeeds, offline behaviour is checked, and a real Android device test is completed where device-specific behaviour is involved.

Known blocker when this document was written: Android workflow for commit 18284bd8f0846ede0706c1c0dec6c85bf1687c91 failed during web build. No APK was produced by that run.
