# Independent review of generated business questions

**Status: pending.** This review must be completed by someone who did not write or edit the prompts. Do not fill scores from expected behavior or automated tests.

Run `npm run ai:smoke` with the configured AI provider. For each of the eight requests, review every generated question. Rate relevance from 1 (unrelated) to 5 (directly useful). Mark any question that is leading, assumes a fact not present in the request, uses jargon, or repeats a topic already covered by the request/checklist. Add rows when a request generates multiple questions.

| Request | Generated question | Relevance (1–5) | Leading? | Assumption? | Jargon? | Repeats topic? | Notes / follow-up fix |
| --- | --- | ---: | --- | --- | --- | --- | --- |
| bakery | — | — | — | — | — | — | Pending run |
| gym | — | — | — | — | — | — | Pending run |
| photographer | — | — | — | — | — | — | Pending run |
| law firm | — | — | — | — | — | — | Pending run |
| school | — | — | — | — | — | — | Pending run |
| clinic | — | — | — | — | — | — | Pending run |
| restaurant | — | — | — | — | — | — | Pending run |
| NGO | — | — | — | — | — | — | Pending run |

Release bar: mean relevance is at least 4, there are zero flagged assumptions, and every flagged pattern is addressed by a validator rule or a prompt change with a regression test. Record reviewer, date, scores, and linked fixes here before release.
