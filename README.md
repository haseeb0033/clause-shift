# Clause Shift

[Try the live comparison](https://haseeb0033.github.io/ai-engineering-portfolio/clause-shift/) · Runs in your browser with no sign-in.

Compare two scopes of work even when the client rearranges the paragraphs. Freelancers and agency leads can review changed fees, deadlines and permissions side by side and export the evidence before accepting a revision.

![Actual desktop interface showing reordered payment and delivery clauses and a changed sharing permission](docs/desktop.png)

*Running demo with invented drafts.* [Mobile screenshot](docs/mobile.png)

## Run locally

1. Download and extract the repository or clone it with Git. Open a terminal in its root.
2. Install Python 3 and a current browser. Node.js 22+ is needed only for verification. No packages or API keys are required.
3. Run `python -m http.server 8076 --bind 127.0.0.1` and visit http://127.0.0.1:8076/ over HTTP so JavaScript modules load.
4. Select **Load sample**. The review shows five rows including two reordered clauses, one addition and one removal. Payment moves from line 1 to 2, PKR 80,000 becomes PKR 95,000 and 14 days becomes 30. Check how “must not share” becomes “may share”.
5. Paste one clause per line in each draft and select **Compare drafts**. Try `Pay PKR 100` against `Pay USD 100` to see the amount flag. Toggle unchanged rows and export JSON. The review shows one-based pasted line numbers, including blank lines. Export keeps zero-based nonempty-clause indices (`i`, `j`, where -1 means unmatched) and adds one-based source lines (`oldLine`, `newLine`, where null means unmatched). Export includes draft text, so protect the file. Editing clears stale results.

## How it works

Both drafts form a temporary corpus. Normalized English aliases, word pairs and character trigrams feed a TF-IDF cosine matrix. Numbers carry little weight so price changes can still pair. A Hungarian assignment maximizes total similarity with a 0.38 unmatched option per source. Review pairings below 0.54 or within 0.09 of a competing row or column. These are heuristic thresholds.

An inversion marks both clauses whose relative order changed. A simple insertion alone causes no inversion. Longest common subsequence highlighting preserves original wording within trimmed lines. Pattern checks surface changes in numeric tokens, time terms, modal verbs and exceptions. A changed number of days can trigger the quantity flag alone.

## Reproduce the pairing check

Run `node --test test.mjs` and `node evaluate.mjs`. Compare with [results.json](results.json). Six original synthetic draft pairs include repeated templates, removals, insertions, permutations and paraphrases. The evaluator uses explicit line correspondences independent of scoring. Each correct pair must match both indices. All proposed pairs count, including uncertain ones.

| Method | Correct / proposed | Recall out of 18 | F1 |
|---|---:|---:|---:|
| Same line number | 5/20 | 5/18 | 0.263 |
| Best unused candidate in source order, same features and cutoff | 15/17 | 15/18 | 0.857 |
| Global assignment | 17/17 | 17/18 | 0.971 |

This small developer check measures pairing only. It cannot establish real contract accuracy or legal significance. “Keep all records confidential” and “Never disclose documents” lack lexical overlap. Always check unmatched lines. Similar templates can pair incorrectly. Split or merged clauses, scanned files and multilingual semantics are outside scope. English rules miss indirect obligations. If the targets of existing modal verbs swap, e.g. 'must not publish previews but may share source files' becomes 'must not share source files but may publish previews', the word diff may label it only Edited. Review both texts even at high similarity; flags are hints, not semantic or legal judgments. Compare 1–100 nonempty lines per draft, each at most 600 UTF-16 units.

## Pilot

The app processes text locally without a backend. Start with redacted documents and have a second reviewer check every pair. A paid agency integration could add approval history and document import if a pilot shows time saved without missed edits. No legal advice or automated acceptance.

AI-assisted implementation and synthetic examples created with OpenAI Codex. MIT licensed. No external datasets or trained weights.
