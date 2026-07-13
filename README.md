# Signal — Ecommerce Personalization Rules Engine

A live shopper-state classifier: feed it an event stream, it tells you whether
this session looks like a **Browser**, **Comparer**, **Discount Seeker**,
**Cart Abandoner**, or **Loyal Customer** — with the evidence, a confidence
score, and a ready-to-ship on-site nudge. A simulator lets you add/remove
events and watch the classification update live.

## Try it

```bash
npm install
npm run dev
# open http://localhost:3000
```

Optional — add an `ANTHROPIC_API_KEY` to `.env.local` to enable the "Refine
with Claude" button. The app works fully without it.

Run the eval suite:

```bash
npm run eval
```

## The one product decision that shapes everything else

**Classification is deterministic. The LLM is not in the decision path.**

A shopper's state drives real, revenue-affecting site behavior — which
banner shows, whether a discount is offered, what a nudge says. That
decision needs to be:

- **Fast** — computed on every session, not just the ones a human opens
- **Reproducible** — same events in, same state out, every time
- **Debuggable** — when a discount fires on the wrong session, you need to
  be able to point at the exact rule that fired, not guess at a model's
  reasoning
- **Cheap** — no per-session inference cost for a decision that's really
  pattern-matching against explicit signals, not an open-ended judgment call

So `lib/classifier.ts` is a plain, testable scoring function: extract
features from the event stream (unique products viewed, cart deltas,
discount code attempts, checkout state, purchase history), score all five
candidate states, pick the highest with a confidence that reflects both the
winning score and its margin over the runner-up.

**Claude's job starts *after* that decision is made.** It takes the
evidence the rules engine already produced and turns it into a well-written
one-sentence narrative and a polished nudge — a genuine language task
(explaining, tightening copy) that a rules engine is bad at and an LLM is
good at. It never sees raw events and can't override the state. If the
LLM call fails or no API key is set, the app falls back to a deterministic
narrative built from the same evidence — the core product never breaks
because of an LLM outage.

This is the "not a gimmick" line from the JD in practice: the LLM is used
exactly where its strengths apply, and nowhere else.

## Architecture

```
lib/types.ts          Domain types: events, sessions, classification output
lib/classifier.ts      Deterministic feature extraction + per-state scoring
lib/mockSessions.ts     6 hand-built sample sessions (also used as eval fixtures)
lib/llmNarrative.ts     Claude call: evidence -> narrative + refined nudge copy
app/api/classify/route.ts   POST endpoint: session -> ClassificationResult
app/page.tsx            Session simulator + live results panel
components/              EventPalette, EventTimeline, SignalMeters, ProfileControls
eval/fixtures.ts         Labeled sample sessions
eval/run-eval.ts         Scores the classifier against the labels, exits non-zero on regression
```

## Evals

`npm run eval` runs the classifier against 6 hand-labeled sessions covering
each state (including two "browser" cases — a quick look and a near-empty
session — since that's the default/catch-all state and easiest to get
wrong). It's intentionally small and readable rather than an exhaustive
benchmark: the goal is to catch regressions when scoring weights change,
the same way you'd want a unit test on a pricing function.

```
PASS  New visitor, quick look         expected=Browser         got=Browser         conf=76%
PASS  Comparing running shoes         expected=Comparer        got=Comparer        conf=69%
PASS  Hunting for a promo code        expected=Discount Seeker  got=Discount Seeker conf=82%
PASS  Cart left at checkout           expected=Cart Abandoner   got=Cart Abandoner  conf=72%
PASS  Repeat customer, fast checkout  expected=Loyal Customer   got=Loyal Customer  conf=77%
PASS  Idle browse, no direction       expected=Browser          got=Browser         conf=51%

6/6 passed (100%)
```

## What I'd build next with more time

- **Score calibration against real data.** The weights in `classifier.ts`
  are hand-tuned and reasonable, but the right next step is fitting them
  (or a small model) against labeled production sessions rather than
  intuition.
- **Multi-state sessions.** Right now a session gets one label. Real
  shoppers are often 60% comparer / 40% discount seeker — surfacing the
  top two when they're close (small margin) instead of forcing a single
  answer would be more honest and more useful for triggering the right nudge.
- **Persisted evidence + narrative cache**, so the LLM enrichment for a
  given session/evidence combination is computed once, not on every view.
- **A/B hook**: log which nudge fired per state and join against downstream
  conversion, so the recommended actions become empirically tuned instead
  of just reasoned-about.

## Stack

TypeScript, Next.js (App Router), Tailwind, Anthropic SDK (`claude-sonnet-4-6`).
No database — sessions live in React state for the simulator, which is all
this demo needs; a real deployment would persist event streams in Postgres.
