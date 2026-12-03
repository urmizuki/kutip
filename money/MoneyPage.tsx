import type { Budget } from "../logic/types";

// Placeholder only. TODO (Awang): money page (target, members + sponsors, spending, claims, balance).
// Use fake data in the CONTRACT.md shape until Aqeel's /api/budget is ready.
const example: Budget = { target: 0, fromMembers: 0, fromSponsors: 0, spent: 0, owedBack: 0, balance: 0 };

export default function MoneyPage() {
  return (
    <section>
      <h2>Money</h2>
      <p>Balance: RM{example.balance}</p>
    </section>
  );
}
