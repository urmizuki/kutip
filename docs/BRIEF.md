# Team brief (read this first)

Give this file to ILMUcode at the start of every session so it knows the project.

## The hackathon
- ILMUcode: Jom Bina by YTL AI Labs. Build week 1–8 Dec 2026. **Submit by Mon 8 Dec, 11:59am MYT.**
- Brief: pick a real person you know, find something that frustrates them, build the fix with ILMUcode, and get them using it.
- Judging: **working product 40%**, **a real user actually used it 30%**, creativity 20%, demo video 10%.
- Submission: a live link, the GitHub repo (commit history intact), a demo video of max 2 minutes, and proof the Real User used it.

## Our Real User and problem
- A koko club bendahari, collecting from about 30 members this week through a WhatsApp copy-paste list.
- Members keep using WhatsApp as usual. Only the bendahari uses Kutip.

## The 3 features (no more)
1. Paste → read the list into a table.
2. Repaste → warn about missing names, removed ✅, changed amounts, duplicates. Keep every paste as history.
3. Money page: target, collected (members + sponsors), spending from shop receipts, claims owed back, balance. Read-only group view without names or receipt photos.

## Rules from the T&C (breaking them can disqualify us)
- Build with **ILMUcode**. Other tools are allowed, but credit third-party code and note other AI tools used, where and why.
- Most code must be written from 1 Dec onwards. Commit every day.
- **Never collect bank details, bank screenshots or IC numbers.** Shop receipts only. Collect only what the app needs.
- Blur members' names in screenshots and video unless they agreed.
- **No fake usage or fake proof.** Only real pastes and real receipts from the bendahari.
- No passwords or API keys in the repo (use `.env`, which is ignored).

## How we work
- Each person works on **their own branch** and **only in their own folder** (see README).
- Commit at least once a day, push, open a Pull Request. Alif merges every night with "Create a merge commit" (not squash).
- If GitHub shows a conflict, stop and tell Alif.

## Timeline
- Thu 4 Dec: live link up, `parseList` works, paste page, money page draft
- Fri 5 Dec: `compareLists` + warnings screen; the bendahari starts using it
- Sat 6 Dec: money page + receipts + claims; fixes from the bendahari's feedback
- Sun 7 Dec: video, README, submit
- Mon 8 Dec: buffer only
