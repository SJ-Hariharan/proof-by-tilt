# Proof by Tilt

**Pip gets 573 out of 625 balances right. Can you prove its rule is wrong?**

[Play the lesson](https://sj-hariharan.github.io/proof-by-tilt/) · [Watch the 98-second demo](https://sj-hariharan.github.io/proof-by-tilt/demo/) · [Try a single challenge](https://sj-hariharan.github.io/proof-by-tilt/#beam-4123) · [For teachers](https://sj-hariharan.github.io/proof-by-tilt/#teachers) · [Classroom packet](output/pdf/Proof-by-Tilt-Classroom.pdf) · [Evidence and limitations](research/README.md)

[![The first prediction in Proof by Tilt. Three weights face two at equal distances. Pip asks the learner to prove a shortcut wrong.](submission/gallery/01-predict.png)](https://sj-hariharan.github.io/proof-by-tilt/)

In a [public balance study](https://rdrr.io/cran/mokken/man/balance.html), 395 respondents answered all five equal-distance items correctly. **191 of those same people missed all five items where the lighter side tipped down.** A perfect score on one kind of question can leave a huge gap unseen.

Proof by Tilt is a ten-minute lesson for grades 5–8. It gives the student a different job halfway through. After answering four questions, **the student writes the test** that a fallible robot has to fail.

## Try it

1. **Predict** which side tips. Five plausible rules agree on the first beam. The next setups try to separate rules that still fit your choices. Open **See which rules fit** to compare predictions.
2. **Break a rule.** Pip adopts a shortcut. Drag a stack or use the plus and minus controls. Make a new example, then predict the real result before the beam moves. Replaying a revealed setup or its reflection earns no fresh credit.
3. **Teach Pip.** One row of squares represents one weight. Its length represents distance. Pick a rule and inspect its predictions across all 625 setups.
4. **Try the crane.** Find a missing distance, then decide how to restore balance when one load moves. The exit ticket records first attempts, revisions, hints and the learner’s example.

<details>
<summary>A one-minute walkthrough with spoilers</summary>

Start from a fresh page. Choose **Left tips → Stays level → Right tips → Stays level** and advance after each prediction. Press **Challenge Pip**.

Move the orange stack of four to space 1. Leave the two blue weights at 3. Pip adds 4 + 1 and 2 + 3, so it predicts a tie. Choose **Right tips**. The two blue weights make 6 turn units against orange’s 4.

Press **Teach Pip**, choose **Weight × distance** and **Test all 625**. Inspect a blue square to see a repaired prediction. Open **Crane test**, select **4 m**, check, then **Move orange halfway in**. Try again with a different first four predictions to challenge another rule.

</details>

| Make a counterexample | Check every case |
| --- | --- |
| ![Four weights at one versus two at three. Right tips even though both sums are five.](submission/gallery/03-counterexample.png) | ![A grid shows the 573 predictions retained and the 52 repaired.](submission/gallery/04-test-every-setup.png) |

## In a classroom

- Open **How to play → Save offline lesson** on the hosted site. Double-click the downloaded HTML on a computer with a modern browser. The lesson, fonts, illustrations and scoring all travel in one file.
- Drag with a pointer or touch, or use buttons and the keyboard. **1**, **2**, **3** answer predictions. Arrow keys inspect the test grid. The app follows the device’s reduced-motion preference.
- Use **Sandbox → Share challenge** to share a beam without giving away the outcome. Offline, send the four-digit code with the file. The order is left weight, left distance, right weight, right distance.
- Give [Form A](https://sj-hariharan.github.io/proof-by-tilt/#check-A) or [Form B](https://sj-hariharan.github.io/proof-by-tilt/#check-B) individually. A fresh sculpture, construction and explanation come before feedback. A person reviews the explanation. The [paper packet](output/pdf/Proof-by-Tilt-Classroom.pdf) includes cut-apart checks, a key and a proposed comparison lesson.
- No sign-in, app telemetry or external font calls. The site host receives normal web requests. Responses stay in memory until reload, restart or close. A saved JSON or printout can include a typed explanation. Keep personal details out and handle saved responses locally.

## What was tested

The [reproducible analysis](research/README.md) separates historical response data, model checks and a proposed classroom study. The historical results motivate the problem. The effect of this lesson on students remains unknown.

- All 625 initial directions match [UCI’s model-generated Balance Scale labels](https://archive.ics.uci.edu/dataset/12/balance+scale). Addition succeeds on 91.68% of them.
- A uniform four-setup quiz without replacement lets addition score perfectly about 70.59% of the time. On its adaptive path the same fixed strategy gets 2/4. The lesson distinguishes five consistent simulated policies. Four answers cannot establish how a child thinks.
- Tests traverse all 81 answer sequences, mirroring, retries, hint use, locked steps, fresh checks and predictions. The browser suite checks Chromium, touch emulation, keyboard controls, downloads and automated accessibility at multiple sizes. Real classroom, device and assistive-technology testing are still needed.

## Build and verify

Opening [index.html](index.html) requires no installation. Node.js 20+ can rebuild it with built-in modules alone.

```sh
npm run build
npm run check
npm start
```

Open [localhost on port 4173](http://127.0.0.1:4173/). The server binds only to this machine. Stop it with Ctrl+C.

```sh
npm run benchmark        # Offline enumeration of rules, quiz baselines and slips
npm run audit:physics    # Fetch and compare the pinned UCI reference
npm run audit:data       # Base R and internet access, verifies all aggregate counts
npm ci                   # Development tools for browser checks only
npx playwright install chromium
npm run test:browser
npm run test:hosted      # Starts a temporary local server and disconnects mid-lesson
npm run test:demo        # Verifies the player, chapters, captions and downloads
npm run print            # A4 and Letter previews in tmp/pdfs
npm run gallery          # Recreate the cover and seven screenshots
npm run package          # Static site and source ZIPs in dist, requires zip
```

The interactive model is in [engine.mjs](src/engine.mjs). [lesson.mjs](src/lesson.mjs) governs transitions and evidence, [check.mjs](src/check.mjs) runs the separate assessment, and [build.mjs](scripts/build.mjs) embeds the UI, data and fonts in one standalone file. Keep the generated HTML in sync with the source.

## Credits

Created for [ConstructEd 2026](https://constructed-2026.devpost.com/). OpenAI Codex provided substantial assistance with research, design, implementation, illustrations, tests and writing. The [video](https://sj-hariharan.github.io/proof-by-tilt/demo/) uses a scripted capture of the working lesson with AI narration from Sound. The demo, English captions and descriptive transcript are separate from the offline lesson. At runtime Pip uses transparent rules and arithmetic. The illustrations are original SVG. [DM Sans](src/fonts/dm-sans-OFL.txt) and [Bricolage Grotesque](src/fonts/bricolage-grotesque-OFL.txt) are bundled under the SIL Open Font License. See [data sources and attribution](research/README.md#sources-and-attribution).
