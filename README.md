# Echo Orchard

Echo Orchard is a tiny local-first web app for turning messy thoughts into “living specimens” and one small next action.

It is intentionally a little unusual: part journal, part task-shrinker, part animated garden. Everything stays in the browser through `localStorage`; there is no backend and no account.

## Run it

Open `index.html` directly in a browser, or serve the folder locally:

```bash
python3 -m http.server 4173
```

Then visit:

```text
http://127.0.0.1:4173
```

## What it does

- Plant a worry, task, idea, memory, or question.
- Rate pressure and clarity.
- The app classifies the thought into a fictional specimen.
- It generates a reframe and one deliberately tiny next action.
- The specimen appears in an animated canvas orchard.
- You can nudge a card for a new action, compost it, export your garden, or import it later.

## Files

- `index.html` — app structure
- `styles.css` — visual design and responsive layout
- `app.js` — local storage, generation logic, canvas animation, import/export

## Build note

This first version uses plain HTML/CSS/JavaScript on purpose: no install step, no API key, no database, and no framework lock-in.
Commit 1: weekday 2024-01-01
Commit 2: weekday 2024-01-02
Commit 3: weekday 2024-01-03
Commit 4: weekday 2024-01-04
Commit 5: weekday 2024-01-05
Commit 6: weekday 2024-01-08
Commit 7: weekday 2024-01-09
Commit 8: weekday 2024-01-10
Commit 9: weekday 2024-01-11
Commit 10: weekday 2024-01-12
Commit 11: weekday 2024-01-15
Commit 12: weekday 2024-01-16
Commit 13: weekday 2024-01-17
Commit 14: weekday 2024-01-18
Commit 15: weekday 2024-01-19
