# FunLearn

An orange-and-sky-blue learning site where each unit is a Escape Room / Treasure Hunt quiz game.
Three subjects (English, Mathematics, Science), chapters → units, **Escape Room** and **Treasure Hunt** game modes,
per-user learning records, and an automatic **PDF summary report** after every won unit.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
```

`npm run dev` / `npm run build` first compile the lesson files in `content/` into `src/data/curriculum.json`.

## Deploy (GitHub + Vercel)

1. Push this folder to a GitHub repository.
2. In Vercel choose **Add New → Project**, import the repository (the Next.js preset is detected automatically).
3. Add environment variables (Project → Settings → Environment Variables):

| Variable | Purpose |
| --- | --- |
| `AUTH_SECRET` | Long random string used to sign login cookies. Generate with `openssl rand -base64 32`. **Required in production.** |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Stores accounts and learning records permanently. Add the free **Upstash Redis** integration from the Vercel Marketplace and it sets these for you (`KV_REST_API_URL` / `KV_REST_API_TOKEN` also work). |

Without a Redis database the app still works, but accounts and records are kept in a temp file and are lost when the
serverless function restarts. The *My records* page shows a notice when that is the case.

## How it works

* `content/*.txt` – lesson content, one file set per subject (see the format below).
* `src/lib/generators.ts` – procedural maths questions (fresh numbers every game).
* `src/lib/questions.ts` – builds each unit's question pool from key facts, hand-written questions and generators.
* `src/components/EscapeRoom.tsx`, `TreasureHunt.tsx` – the two game scenes (riddles find clues and keys; puzzles earn coins for a mission).
* `src/lib/report.ts` – builds the PDF report in the browser (jsPDF + DejaVu Sans for maths symbols).
* `src/app/api/*` – register/login/logout (scrypt-hashed passwords, signed httpOnly cookie) and learning records.

### Lesson file format

```
@chapter id | Chapter title | optional original-language title
@unit Unit title | optional original-language title
= Term | Definition or formula        (key fact – shown in the PDF and turned into 2 questions)
? Question | correct | wrong | wrong | wrong   (hand-written multiple choice)
@gen quad_roots                       (a generator from src/lib/generators.ts, 3 questions each)
```

A unit needs about 18+ questions in its pool; the player wins after 16 correct answers
(`WIN_TARGET` in `src/lib/questions.ts`).

## Content sources

* **English** – exam-preparation vocabulary, topic and skills material (education, environment, health, cities, crime and law, idioms,
  spelling; listening, reading, writing and speaking vocabulary).
* **Mathematics** – Grade 9 textbook (Vol. 1: special parallelograms, quadratic equations, probability, similarity,
  projections and views, inverse proportion; Vol. 2: trigonometry, quadratic functions, circles).
* **Science** – Cambridge Lower Secondary Science Stage 7 (cells, materials, forces and energy, grouping organisms,
  properties of materials, Earth physics).

The source PDFs are not part of this repository.

## English question types

English units mix several question types, all answered by clicking:
standard meaning questions, true/false, word scramble, spelling check, word puzzle (fill the gaps), word order and short readings.
The puzzles are generated automatically from each unit's key facts. Short readings live in `content/readings_english.txt`:

```
@read edu-u1 | Title
> passage text
? question | right answer | wrong | wrong | wrong
```

## Maths question types and difficulty

Every Maths question has a type badge and a hidden difficulty level (easy, medium, hard). Each game picks about 26 questions
(30% easy, 40% medium, 30% hard) and asks them from easy to hard.

- 📘 Concept: definitions and formulas (from the unit's key facts), plus true/false.
- 🧮 Calculation: the procedural generators in `src/lib/generators.ts`.
- 🛒 Real-life problem: word problems in `src/lib/wordproblems.ts`. Each family has an easy, medium and hard version with random numbers.
- 💡 Think it through: hand-written reasoning questions, written in the lesson file as `?2 question | right | wrong | wrong | wrong` (use `?1`, `?2` or `?3` for the level).

To attach word problems to a unit, add a line such as `@wp wp_shadow, wp_map_scale, wp_photo` under its `@unit` line. The first family gets more questions.
