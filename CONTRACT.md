# Kutip data shapes (everyone follows this)

Everyone builds against these shapes, so the parts fit together without waiting on each other. Change this file only after agreeing in the team group.

```
Row      = { name: string, paid: boolean, amount: number | null, raw: string }
Warning  = { type: "missing" | "unticked" | "amount_changed" | "duplicate" | "new",
             name: string, before?: string, after?: string }
Paste    = { id: string, pastedAt: string (ISO time), rows: Row[], warnings: Warning[] }
Spend    = { id: string, date: string, shop: string, total: number,
             category: string, paidBy: "club" | string, repaid: boolean,
             receiptId?: string }   // set when the spend came from a receipt photo
Budget   = { target: number, fromMembers: number, fromSponsors: number,
             spent: number, owedBack: number, balance: number }
Receipt  = { id: string, shop: string, date: string, total: number }
```

## Functions (Amsyar, `logic/`)
- `parseList(text) -> Row[]`
- `compareLists(oldRows, newRows) -> Warning[]`

## API (Aqeel, `server/`)
**Accounts:** every route except `/health`, `/auth/login` and `/public` needs a logged-in account (an httpOnly cookie, set by `/auth/login`). A **bendahari** only sees and changes their own kutipan, pastes, spends and money in; the **admin** sees everything. There is no public sign-up: the admin creates accounts. The first admin comes from the Railway variables `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

```
Kutipan  = { id: string, club: string, title: string, perHead: number, createdAt: string }
MoneyIn  = { id: string, date: string, source: "sponsor" | "donation" | "grant" | "other",
             from: string, amount: number, note?: string }
User     = { id: string, email: string, name: string, role: "admin" | "bendahari" }
```

| Method | Path | Body | Returns |
|---|---|---|---|
| POST | `/auth/login` | `{ email, password }` | `User` + session cookie |
| POST | `/auth/logout` | | `{ ok }` |
| GET | `/auth/me` | | `User` (401 if not logged in) |
| POST | `/auth/password` | `{ current, password }` | `{ ok }` |
| GET | `/kutipan` | | `Kutipan[]` (yours; admin `?all=1` for everyone's) |
| POST | `/kutipan` | `{ title, club, perHead }` | `Kutipan` |
| POST | `/read` | `{ text }` | `Row[]`, read by ILMU; header `X-Read-By: ilmu \| rules` |
| POST | `/pastes` | `{ collectionId, rows?, text? }` | `Paste` (uses `rows` when sent) |
| GET | `/pastes?collection=<id>` | | `Paste[]` |
| GET / POST | `/spends` | `Spend` (without `id`; `receiptId` optional) | `Spend[]` / `Spend` |
| PATCH | `/spends/:id` | `{ repaid }` | `Spend` |
| POST | `/receipt` | `{ image }` — a photo as a data URL string, `"data:image/jpeg;base64,..."` (png/jpg/webp, up to 5MB) | `201` → `{ receiptId, shop, date, total }` — ILMU vision reads them off the photo, the photo is kept (linked later via `receiptId`). `422` when the shop/total can't be read — enter them by hand; nothing is saved. |
| GET | `/spends/:id/receipt` | | `{ receipt: Receipt, image }` — the saved photo (`image` is the same data URL), owner or admin only. 404 when the spend has no receipt. |
| GET / POST | `/money-in` | `MoneyIn` (without `id`) | `MoneyIn[]` / `MoneyIn` |
| GET | `/budget` | | `Budget` (yours; admin: everyone's) |
| GET | `/public?collection=<id>` | | club + `Budget` + spends, **no member names, no receipt photos**, no login |
| GET / POST | `/admin/users` | `{ name, email, password, role }` | `User[]` / `User` (admin only) |
| GET | `/admin/overview` | | every account with its kutipan count and `Budget` (admin only) |

## Screens (Alif `app/`, Awang `money/`)
Call only the functions and API above. Until the API is live, use fake data in exactly these shapes.
