# Kutip

Keep your WhatsApp list. Kutip catches what goes missing and shows every ringgit in and out, with the receipt behind it.

Built by **Team Oreo** for the ILMUcode: Jom Bina Hackathon (YTL AI Labs), 1–8 December 2026, with the ILMUcode desktop app.

## Real User
_To be filled in: who they are, their role, and that they agreed to take part._

## The problem
A club bendahari collects money from about 30 members through a WhatsApp copy-paste list ("1. Ali ✅ 50"). It works, but:
- names disappear when two people paste at the same time
- ✅ marks and amounts get edited
- nobody can see where the money went

## What Kutip does
1. **Paste → read:** paste the latest WhatsApp list and get a clean table (name, paid, amount).
2. **Repaste → warnings:** paste the newer list and Kutip compares it with the last one: a name disappeared, a ✅ was removed, an amount changed, a duplicate name. Every paste is kept as history.
3. **Money page:** target → collected (members + sponsors) → spent (shop receipts) → balance, plus claims owed back to members. A read-only link for the group shows totals and spending, without member names or receipt photos.

## Project layout
| Folder | Owner | What's inside |
|---|---|---|
| `app/` | Alif | app layout, paste page, warnings screen |
| `logic/` | Amsyar | `parseList`, `compareLists`, AI fallback for messy lines, tests |
| `server/` | Aqeel | database, API, deploy |
| `money/` | Awang | money page, spending, claims, receipt reading |
| `docs/` | everyone | team brief and data shapes |

Read `docs/BRIEF.md` first, then `CONTRACT.md`.

## How to run
_To be filled in once the stack is chosen._

## Credits
_List third-party libraries, APIs and assets here (T&C 9.4). Note any AI tool other than ILMUcode used, where and why._
