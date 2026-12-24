# What a perfect score can hide

There are three different questions here. What did people do on a historical test? What does a specified mathematical rule do? Would this lesson help a learner next week? Only the first two have results so far.

## 1. Historical responses

The public [mokken balance dataset](https://rdrr.io/cran/mokken/man/balance.html) has 484 deidentified records and 25 binary responses per record. The five item families are weight (W), distance (D), conflict-weight (CW), conflict-distance (CD) and conflict-balance (CB), each with five items. In W, both stacks are equally far from the center. In D they weigh the same. In CD, distance lets the lighter stack tip down. See [the descriptions and item table in Chapter 2](https://pure.uva.nl/ws/files/3776046/48157_UBA002000357_06.pdf#page=15).

For each row, sum the five indicators for each family. Select rows using the middle column below, then count those with all five CD responses incorrect. No imputation, exclusions for low scores or fitting a student model.

| Group | Selection | 0/5 on CD | 5/5 on CD |
| --- | --- | ---: | ---: |
| All responses | All 484 records | 219/484 (45.2%) | 11/484 |
| Every W item right | W = 5 | **191/395 (48.4%)** | 7/395 |
| Every W and D item right | W = 5 and D = 5 | **67/209 (32.1%)** | 6/209 |

These groups overlap. Their scores come from one test. They cannot show change over time, the cause of an error, the prevalence of any particular shortcut or the effectiveness of this app. An incorrect binary response does not identify which alternative was chosen. The grades 5–8 target is a proposed audience for the lesson.

[The full aggregate table](counts.csv) contains 90 frequency cells. The app ships those counts. It contains no participant rows.

```sh
# Run from the repository root with base R. No package installation required.
Rscript --vanilla research/audit.R
# An existing copy of the exact input also works.
Rscript --vanilla research/audit.R /path/to/balance.rda
```

[The script](audit.R) uses the [CRAN mirror snapshot](https://github.com/cran/mokken/blob/5afc93a8c268a63fdfe2d98ab08bbf05593e23b4/data/balance.rda). It checks the input file, schema and all 90 cells against the committed CSV. The input SHA-256 is `c084ae549972910564996e445301a4191d6b79e01730054095a52bae39d5d097`. Use `--write` only to regenerate the CSV, then rebuild the app with `npm run build`.

## 2. An exact model check

A beam code gives left weight, left distance, right weight and right distance. Each number ranges from 1 to 5 independently. There are 625 **ordered** setups. A reflected setup counts separately in this reference grid. Practice prevents reusing either orientation.

For a horizontal beam with equal point loads, an unloaded central balance and gravity acting vertically, the starting turning effect on a side is proportional to weight × perpendicular distance. The side with the larger product falls. Equality gives balance. For distances in equal spaces and identical unit loads, shared unit factors cancel. The display illustrates direction with an eight-degree stop and a small rebound. Travel time, angle, friction and safe operation of physical equipment are outside the lesson model.

[check-uci.mjs](check-uci.mjs) compares all setups with the separately published [UCI Balance Scale](https://archive.ics.uci.edu/dataset/12/balance+scale) labels. All 625 agree, including 288 left, 49 level and 288 right. UCI is model-generated. This verifies implementation against the same ideal law. It provides no classroom evidence.

```sh
node research/check-uci.mjs                  # Downloads the pinned reference
node research/check-uci.mjs /path/to/balance-scale.data
node research/benchmark.mjs                  # Entirely offline
npm run check                                # Includes a snapshot comparison
```

### Could a shortcut earn a perfect score?

| Fixed rule | Correct on grid | Perfect on 4 random setups | Unique match on 4 random setups | Correct on adaptive path |
| --- | ---: | ---: | ---: | ---: |
| Count weights only | 413/625 | 18.97% | 50.30% | 1/4 |
| Weight first, then distance for ties | 513/625 | 45.29% | 23.06% | 2/4 |
| Distance first, then weight for ties | 513/625 | 45.29% | 52.83% | 1/4 |
| Add weight and distance | **573/625** | **70.59%** | 25.67% | **2/4** |
| Multiply weight and distance | 625/625 | 100% | 13.57% | 4/4 |

For a fixed rule with `s` successes, the probability of four correct answers drawn uniformly without replacement is `(s/625) × ((s−1)/624) × ((s−2)/623) × ((s−3)/622)`. It is a deliberately simple baseline, with mirrored beams allowed as distinct draws. A carefully designed fixed quiz could also separate rules. This comparison does not establish superiority to teacher-designed practice.

A **unique match** means only one of these five simulated rules reproduces all four picks, irrespective of correctness. [The benchmark](benchmark.mjs) computes it by inclusion–exclusion over subsets of rival rules whose predictions agree. See [raw results](benchmark.json) for precision and all five simulated routes.

### How the next setup is chosen

- The opening beam `3323` deliberately allows five different reasons to support “left.”
- The [selector](../src/engine.mjs) scores a candidate by how many pairs of the best-matching rules disagree about it. It prefers the highest count. A secondary score sums products of rule weights over disagreeing pairs. Each previous matching pick multiplies a rule’s weight by six. This is a design choice, without a probabilistic interpretation.
- Among remaining ties it prefers small edits, inexpensive distance changes and varied outcomes. It skips a previously seen arrangement and its reflection.
- After four responses Pip uses a high-agreement shortcut. Ties favor addition. A shortcut can be challenged even after a perfect run. The device tells learners when their choices mix rules.

Each of the five consistent policies gives a unique match on its own adaptive path. There are 3⁴ = 81 possible response paths. Five exactly match one policy and 76 match none. The selector finds a useful rival in every case. An exact match does not reveal a learner’s thoughts.

**Stress test.** Let a fixed simulated rule slip independently 10% of the time, splitting that probability equally between the other answers. Across all 81 paths per policy, an exact match to the originating policy falls to 65.61%. An exact match to another rule occurs 0.24–3.68% of the time, depending on the policy. The rest produce no exact match. The app reports agreement and asks for a constructed example. It avoids student labels.

### What the exit ticket keeps

First attempts, changed answers, hints, tile use and viewing the comparison are visible separately. A correct prediction must conflict with Pip on a fresh arrangement to earn new-example credit. If every eligible arrangement has been exhausted, a rehearsed example can finish the lesson with `newCounterexample: false`. The reusable beam code contains only four digits. Downloaded results are optional local files. Spoken reasoning is reviewed by a teacher.

## 3. A proposed one-week pilot

**Question.** Can more learners construct a lighter-side win and explain its mechanism a week after building counterexamples than after equal time studying worked examples?

Use the [four-page packet](../output/pdf/Proof-by-Tilt-Classroom.pdf), with school approval and appropriate permission. Pilot the timing and clarity first. A small exploratory class can expose design problems. It cannot establish general effects.

| When | Procedure |
| --- | --- |
| Before teaching | Individually give one paper slip without hints or feedback. Within each condition, counterbalance A→B and B→A. Cover later prompts until the first answer is committed. Keep matching codes separate from student names. |
| Day 0 | Assign pairs by chance to ten minutes of Proof by Tilt or ten minutes of worked examples from page 4. Keep time, partner contact, teacher prompts and the model crane comparable. Start the app from a fresh load. Record help and incomplete activities. |
| Day 7 | Collect the other slip individually before debriefing. Ask for an oral, written or drawn explanation. Have a reviewer unaware of condition score both slips. Have a second reviewer independently score a subset of explanations and report agreement. |
| After scoring | Offer both groups the full lesson. Report group sizes, baseline performance, who returned, missingness and first attempts separately. Keep identifiable work in the classroom. |

**Prespecified main measure.** Among learners with a follow-up, report the count and proportion earning both construction and explanation credit, by group. Give the percentage-point difference and raw denominators. Also show a sensitivity table counting missing follow-ups as unsuccessful. Summarize each item and both form orders. If estimating uncertainty, respect pair-level randomization.

1. **Prediction, 1 point.** Correct direction on the hanging sculpture. Each includes a mass outside the practice range and equal additions with unequal products.
2. **Construction, 1 point.** Exactly five weights split across the two sides, a strictly lighter side that tips down and a correct prediction of that side.
3. **Explanation, 1 point.** Compare both weights and distances using groups, areas or products and describe the effect of one concrete move. A correct guess or an unexplained formula alone earns zero here.

If students can predict but cannot build and explain, redesign the construction scaffold. If the forms differ strongly, calibrate them before a larger study. Both forms reuse the construction prompt. The app’s independent checks give feedback at the end of a session, so use the paper slips when baseline feedback must be withheld. Prior practice, partner coaching, memorization and form difficulty are plausible confounds.

## Sources and attribution

- [mokken balance documentation](https://rdrr.io/cran/mokken/man/balance.html) and [CRAN package](https://cran.r-project.org/package=mokken). Data collected by Leo van Maanen. See Van Maanen, Been & Sijtsma (1989), “Problem solving strategies and the Linear Logistic Test Model.” Counts here are a new descriptive tabulation.
- [Balance task item types and response rules](https://pure.uva.nl/ws/files/3776046/48157_UBA002000357_06.pdf#page=15) and [Inquiry-Based Learning and Conceptual Change in Balance Beam Understanding](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2020.01621/full). These inform the approach, including the addition strategy. The app’s five explicit rules constitute a teaching model.
- [OpenStax, the second condition for equilibrium](https://openstax.org/books/college-physics/pages/9-2-the-second-condition-for-equilibrium), for the underlying physics.
- R. Siegler (1976), [Balance Scale](https://doi.org/10.24432/C5488X), UCI Machine Learning Repository, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The checker reads original labels and maps L, B and R to left, level and right in memory. The reference file is not bundled.
