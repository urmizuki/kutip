# Kutip

Keep your WhatsApp list. Kutip catches what goes missing and shows every ringgit in and out, with the receipt behind it.

Built by **Team Oreo** for the ILMUcode: Jom Bina Hackathon (YTL AI Labs), 1–8 December 2026, with the ILMUcode desktop app.

**Live:** https://kutip-orpin.vercel.app (the app is at `/app`; accounts are created by the admin).

## Real User
**Arif Ezran, bendahari (treasurer) of our club.** He collects the club fund from 32 members with a WhatsApp chain list and, before Kutip, checked it by hand against bank transfer receipts. He agreed in writing (WhatsApp, 7 Dec 2026) to take part and to have his screenshots, statement and name used in this submission.

**What he did** (7–8 Dec 2026, on the live site, his own account):
- Created the kutipan *Dana Ahli Kelab – Aktiviti Tahunan*, RM50 per person.
- Pasted two real versions of **last month's (November) club fund list**, copied from the club WhatsApp group:
  - Paste 1: ILMU read **32 names: 27 paid, 5 not yet (named), RM1,350 of RM1,600**.
  - Paste 2 (the later list): **32 of 32 paid, RM1,600**, no warnings. History keeps both pastes with their time.
- Added a sponsor on the Money page (Spritzer, RM200, drinks). Balance: RM1,800.
- The server log shows both pastes read by ILMU (`ILMU read 33 lines into 32 rows`, about 4 s each; the title line is skipped).

**In his words** (his statement, which he checked against his screenshots):
> Sebelum ni aku check list memang kira manual satu-satu dari WhatsApp sambil tengok resit transfer. Kadang-kadang kalau ahli copy-paste list, terpadam nama kawan pun tak perasan.
>
> Bila masuk Kutip, aku paste dua version list dana kelab bulan lepas. Kutip baca 32 nama dalam beberapa saat, terus tunjuk 27 dah bayar dan nama 5 orang yang belum. Bila paste version terbaru, dia update jadi 32/32 dan History simpan dua-dua paste, so boleh tengok balik siapa bayar bila. Kat Money pulak dia auto kira jumlah kutipan dengan duit sponsor sekali.
>
> Memang membantu sebab tak payah pening-pening kira manual. Cuma kalau kat phone, button "Paste a list" tu nampak rapat sikit dengan border atas.

**What his use changed in Kutip:**
- His list puts the price only in the title ("(50 each)") with no amount on each line, so Kutip first showed **RM0 collected**. We made a tick with no amount count as the kutipan's price, tested it on his exact list, and shipped it the same night (PR #17). His next paste showed RM1,350.
- He noted that the "Paste a list" button sits close to the top edge on phones.

Proof (screenshots, his statement and his consent) is in the submission. Members' names are blurred there.

## The problem
A club bendahari collects money from about 30 members through a WhatsApp copy-paste list ("1. Ali ✅ 50"). It works, but:
- names disappear when two people paste at the same time
- ✅ marks and amounts get edited
- nobody can see where the money went

## What Kutip does
1. **Paste → read:** paste the latest WhatsApp list and get a clean table (name, paid, amount).
2. **Repaste → warnings:** paste the newer list and Kutip compares it with the last one: a name disappeared, a ✅ was removed, an amount changed, a duplicate name. Every paste is kept as history.
3. **Money page:** target → collected (members + sponsors) → spent (shop receipts) → balance, plus claims owed back to members. **Add spend → snap the receipt** and ILMU reads the shop, date and total. A member who paid can be marked as paid back.
4. **Remind:** one tap copies a WhatsApp message naming only the members who haven't paid.

**Next:** a read-only page the bendahari can share with the group (totals and spending, no member names or receipt photos). The server side (`GET /api/public`) exists; the screen doesn't yet.

## How Kutip uses ILMU
Built with ILMUcode. ILMU also runs inside the product, on the server (the key never reaches the browser):
- **`ilmu-mini-v3.3` reads every pasted list** (about 4–6 s for 30–40 names) into name, paid and amount. The screen says honestly whether ILMU or the backup reader read it.
- **`ilmu-vision-v1.3` reads receipt photos:** shop, date and total.
- If ILMU is slow or down, a rules-based reader (`logic/parseList.ts`) still reads the list, so the bendahari is never stuck.

## Project layout
| Folder | Owner | What's inside |
|---|---|---|
| `app/` | Alif | app layout, paste page, warnings screen |
| `logic/` | Amsyar | `parseList`, `compareLists`, AI fallback for messy lines, tests |
| `server/` | Aqeel | database, API, deploy |
| `money/` | Awang | money page, spending, claims, receipt reading |
| `app/landing/` | Alif | landing page at `/` |
| `public/landing/` | Alif | landing page images |
| `docs/` | everyone | team brief and data shapes |

Read `docs/BRIEF.md` first, then `CONTRACT.md`.

## Stack
TypeScript everywhere: React + Vite + Tailwind for the screens, Express for the API, Vitest for tests. The screens are on Vercel, which forwards `/api` to the Express server on Railway; data is in PostgreSQL on Railway (in memory when `DATABASE_URL` isn't set, for local work). Accounts: email and password (scrypt hashes, httpOnly session cookie); each bendahari sees only their own club, and the admin adds accounts.

## How to run
Needs Node.js 20 or newer.

```
npm install
npm run dev
```
Open http://localhost:5173 for the landing page. The app itself is at http://localhost:5173/app, which should say **Server: connected**.

| Command | What it does |
|---|---|
| `npm run dev` | screens on :5173 and API on :3000, both reload on save |
| `npm test` | runs the tests in `logic/` |
| `npm run typecheck` | checks types across the whole project |
| `npm run build` | builds the screens into `dist/` |
| `npm start` | runs the server; serves `dist/` and `/api` (used on Railway) |

## Credits
Third-party libraries, APIs and assets (T&C 9.4).

| What | Where | Licence / source |
|---|---|---|
| React, Vite, Tailwind CSS, Express, Vitest, TypeScript | whole project | MIT / Apache-2.0 (see `package.json`) |
| Instrument Serif, IBM Plex Sans | landing page and app fonts | SIL Open Font License, loaded from Google Fonts |
| Landing page photos (the club tab photos) | `public/landing/` | generated by us with **Google Gemini**, an AI tool other than ILMUcode, used only for images |
| 3D renders (the hero desk scene, the coin and other objects) | `public/landing/` | modelled and rendered by us in Blender |
| Icons and the Kutip logo | `app/landing/Landing.tsx` | drawn by us as inline SVG |

_Add any new library, API or asset here when you add it._
