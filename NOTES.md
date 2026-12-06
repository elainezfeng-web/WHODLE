# WHO.DLE Notes

## How to run it

From this folder, one command:

```
node server/server.js
```

Then open **http://localhost:8000/**

- Needs Node 18 or newer. No `npm install`, no build step.
- The small server serves the game and answers Job Bot at `/api/chat`, so the AI key stays on the server and never reaches the browser.
- Press Ctrl+C in the terminal to stop it.
- `career.html` opened by itself still plays, but Job Bot needs the server.

## What's done (V1)

- [x] Landing page now opens the one-minute **Career Shift** (`career.html`). The old 3D night shift is still there as **Classic mode** (`game.html`).
- [x] Career Shift sits on the CRT in the same 3D office as Classic mode. On phones the CRT expands to fill the screen so the game stays readable.
- [x] Start screen with how-to-play, privacy warning, and a Play button.
- [x] Step 1: two quick questions about the player's interests and the job they are curious about (optional).
- [x] Step 2: three cases per shift, 20 seconds each, 3 lives, score plus a time bonus. Simple colored shapes only, keyboard 1–4 and tap.
- [x] Step 3: score report, what was missed, exact BLS source links with the checked date, and a short Job Bot chat.
- [x] Job Bot has six pickable voices: **Friendly** (default), **Old English**, **Angelic**, **Professional**, **Kind Old Woman**, and **Drill Sergeant**. Pick one on the start screen or in the chat panel; the choice is remembered. Job Bot animates while talking, types his reply out, and beeps in a pitch that matches the voice (there is a BEEP ON/OFF button). An **EXPAND** button opens a full-screen Job Bot with a big mascot; **CLOSE** or **Esc** returns to the report. Crisis replies always stay in plain modern English. Model: `gpt-4o-mini` (override with `OPENAI_MODEL`).
- [x] Safety: every pay/outlook fact comes from the BLS fact sheet checked 2026-12-04; study, daily-work, and skills notes come from BLS + O*NET (checked 2026-12-06); only approved links survive. Job Bot answers those questions directly; a job outside the fact sheet gets a short "General info:" answer with no numbers. Specific college, scholarship, or local-program questions still get "I don't know — check with a counselor."
- [x] Safety: no name/address/SSN fields, visible privacy warning, emails and phone numbers hidden on both the page and the server.
- [x] Safety: crisis, abuse, or bullying words stop career talk, skip the AI, and show 988lifeline.org, "tell a trusted adult," and stopbullying.gov.
- [x] AI key comes only from `getKey()` in `server/minddo-key.js`; `.env` stays git-ignored and secret values are never printed.
- [x] `api/chat.js` is the Vercel version of the same endpoint. `/api/key-test` is a temporary key check.
- [x] Firebase visitor counter stays as decoration and hides itself if Firebase is unavailable.

## What's next

1. Record the video (4 minutes max) and build the PDF (10 pages max) for Dec 18.
2. Register by Dec 23.
3. Deploy to Vercel and add `KEYGEN_URL` and `KEYGEN_TOKEN` in the Vercel dashboard.
4. Test on a real phone and on slow internet. Delete `api/key-test.js` after the last deploy check.

## Where to change things

- Cases and BLS links: `career_cases.js`
- Speed, lives, points, time limit: `CONFIG` at the top of `career.js`
- Facts, Job Bot voice prompts, and safety rules: `server/job-bot.js`
- Voice buttons, beeps, and talking animation: `career.js` and `career.css`
- Job Bot mascot on the asking step: `mascot.png`
- Home-page text: `index.html`

## Maybe Later

- put in the summary page + job advice section

## Save points

- Latest V1 save point: see `git log --oneline -5`.
- GitHub: https://github.com/elainezfeng-web/WHODLE
