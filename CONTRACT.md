# Kutip data shapes (everyone follows this)

Everyone builds against these shapes, so the parts fit together without waiting on each other. Change this file only after agreeing in the team group.

```
Row      = { name: string, paid: boolean, amount: number | null, raw: string }
Warning  = { type: "missing" | "unticked" | "amount_changed" | "duplicate" | "new",
             name: string, before?: string, after?: string }
Paste    = { id: string, pastedAt: string (ISO time), rows: Row[], warnings: Warning[] }
Spend    = { id: string, date: string, shop: string, total: number,
             category: string, paidBy: "club" | string, repaid: boolean }
Budget   = { target: number, fromMembers: number, fromSponsors: number,
             spent: number, owedBack: number, balance: number }
```

## Functions (Amsyar, `logic/`)
- `parseList(text) -> Row[]`
- `compareLists(oldRows, newRows) -> Warning[]`

## API (Aqeel, `server/`)
| Method | Path | Body | Returns |
|---|---|---|---|
| POST | `/pastes` | `{ text }` | `Paste` |
| GET | `/pastes` | | `Paste[]` |
| POST | `/spends` | `Spend` (without `id`) | `Spend` |
| PATCH | `/spends/:id` | `{ repaid }` | `Spend` |
| GET | `/budget` | | `Budget` |
| GET | `/public` | | `Budget` + spends, **no member names, no receipt photos** |

## Screens (Alif `app/`, Awang `money/`)
Call only the functions and API above. Until the API is live, use fake data in exactly these shapes.
