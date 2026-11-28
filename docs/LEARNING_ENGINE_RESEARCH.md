# QUIZFORGE Learning Engine — Research and Product Decisions

## Scope
An offline-first Android practice app for Ghana SHS learners preparing for WASSCE and NSMQ. The app is a practice aid, not an official NSMQ product or a substitute for teacher guidance.

## Evidence-led decisions

### 1. Interleaved retrieval
Use mixed-subject and mixed-topic practice after initial topic familiarisation. Keep topic-focused practice available for first learning or targeted remediation. A classroom study of Grade 9–12 science learners found better delayed performance for interleaved quizzes than blocked quizzes, but this result should not be assumed to transfer identically to every Ghana SHS topic.

### 2. Spaced revision
Revisit questions across days rather than relying only on massed repetition. Mathematics-specific evidence supports a modest benefit from spacing; evidence for retrieval versus restudy in mathematics is less conclusive than in some other domains. Therefore the review scheduler is a transparent heuristic, not a claim to know a learner's true memory strength.

### 3. Feedback and procedural practice
After an attempt, show the correct answer and a concise explanation. For calculations, future question-bank items should include worked steps, units and common-error notes. A secondary-school randomized trial of a Cover-Copy-Compare app reported improved procedural fluency for a straight-line graph procedure; this is a promising design precedent, not proof for every subject or question type.

### 4. Adaptive difficulty
Progress from guided examples and shorter prerequisite checks toward independent recall and mixed problems. Do not use response speed alone as a mastery signal. Accuracy, repeated success, topic coverage and later review performance should all matter.

### 5. Mental Math
Train number sense, arithmetic, fractions, percentages, ratios, indices, algebra and science calculations separately before combining them. Keep an untimed accuracy mode alongside timed competition practice. Do not reward speed when the answer is wrong.

### 6. Motivation and privacy
Use personal progress, achievable practice goals and streaks as optional encouragement. Do not present XP as official NSMQ points, public school rankings or proof of mastery. Keep student histories local and profile-separated; profiles are not secure accounts.

## Implemented in this revision
- A profile-local Review Lab.
- Incorrect answers are scheduled to return sooner (10-minute retry interval).
- Correct answers receive gradually longer review intervals.
- Review cards can be graded Again, Hard, Good or Easy, updating the next review date.
- Upcoming review dates are visible.
- The scheduler is explicitly described in-app as a heuristic, not a validated memory predictor.
- Drill configuration JSX was repaired so the source can be compiled again.

## Research sources

1. Ruitenburg et al. (2026), *A Meta-Analysis of the Effectiveness and Boundary Conditions of Retrieval Practice, Distributed Practice, and Interleaved Practice in Authentic School Classrooms*. 53 studies, 7,303 learners; average effects were positive but varied by conditions. https://link.springer.com/article/10.1007/s10648-026-10225-5
2. Murray, Horner & Göbel (2025), *A Meta-analytic Review of the Effectiveness of Spacing and Retrieval Practice for Mathematics Learning*. Spaced practice showed a small-to-medium average benefit; the retrieval-versus-restudy result was not robust. https://doi.org/10.1007/s10648-025-10035-1
3. Sana & Yan (2022), *Interleaving Retrieval Practice Promotes Science Learning*. Classroom study of 155 Grade 9–12 students with a delayed assessment. https://doi.org/10.1177/09567976211057507
4. Agarwal, Nunes & Blunt (2021), *Retrieval Practice Consistently Benefits Student Learning: A Systematic Review of Applied Research in Schools and Classrooms*. https://doi.org/10.1007/s10648-021-09595-9
5. Strauss, Foster & Jay (2025), *The Effectiveness of a Cover-Copy-Compare App for Developing Secondary School Students’ Mathematical Procedural Fluency with Straight-Line Graphs*. Randomized trial with 224 students aged 14–16. https://doi.org/10.1007/s42330-025-00380-8
6. Valero Larico et al. (2026), *Digital applications in mathematics learning for secondary school students: A systematic literature review*. https://doi.org/10.29333/EJMSTE/17760
7. Carpenter, Pan & Butler (2022), *The science of effective learning with spacing and retrieval practice*. https://doi.org/10.1038/s44159-022-00089-1

## Important evidence limitations
- Much learning-science research is not conducted in Ghana; only a small proportion of classroom retrieval studies in the cited review were from non-WEIRD contexts.
- Results from one age group, subject or task do not guarantee identical effects in another.
- Mental arithmetic-specific recommendations in this app are practical training design choices; the cited sources do not establish a single best timer or drill sequence for NSMQ.
- The review algorithm is deliberately simple and explainable. It must be evaluated with actual student outcomes before being described as optimal.
- Content quality and curriculum alignment remain essential: scheduling cannot compensate for incorrect, ambiguous or off-syllabus questions.

## Next validation priorities
1. Verify profile isolation and persistence after app restart.
2. Test review scheduling at the 10-minute, 1-day and multi-day intervals.
3. Check that timeouts and submitted answers create only one review record.
4. Validate all question wording, answer keys and explanations against NaCCA/GES-aligned SHS materials and teacher review.
5. Compare topic accuracy and delayed-review success over several weeks before changing the scheduler.
