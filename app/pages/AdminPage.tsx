import { useEffect, useState, type FormEvent } from "react";
import { api, formatRM, type Me } from "../data";
import { CopyButton, Heading, Icon, In, Notice, Tile } from "../ui";

type Account = Me & { createdAt: string; kutipan: number; budget: { fromMembers: number; fromSponsors: number; spent: number; balance: number } };

/* For the Kutip admin: add bendahari accounts and see every club at a glance. */
export default function AdminPage({ me }: { me: Me | null }) {
  const [accounts, setAccounts] = useState<Account[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const res = await api("/api/admin/overview");
    if (res.ok) setAccounts((await res.json()) as Account[]);
    else setError("Could not load the accounts.");
  }
  useEffect(() => { if (me?.role === "admin") void load(); }, [me?.role]);

  if (me?.role !== "admin") return <Notice>Only the Kutip admin can open this page.</Notice>;

  return (
    <div>
      <Heading sub="Add a bendahari, then send them their login. Each one only sees their own club.">Admin</Heading>
      <AddAccount onAdded={load} />

      <In i={2} as="section" className="mt-12" aria-labelledby="accounts">
        <h2 id="accounts" className="a-h2">Accounts</h2>
        {error ? <Notice>{error}</Notice> : null}
        {!accounts ? <p className="a-muted mt-3">Loading…</p> : (
          <ul className="k-rows mt-1">
            {accounts.map((a) => (
              <li key={a.id} className="k-row">
                <Tile icon={a.role === "admin" ? "shield" : "user"} tone={a.role === "admin" ? "amber" : "muted"} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-medium">{a.name}{a.id === me.id ? " (you)" : ""}</span>
                  <span className="a-muted block truncate text-[13px]">{a.email} · {a.role} · {a.kutipan} kutipan</span>
                </span>
                <span className="text-right">
                  <span className="a-num block text-[15px]">{formatRM(a.budget.balance)}</span>
                  <span className="a-muted block text-[12.5px]">in {formatRM(a.budget.fromMembers + a.budget.fromSponsors)} · out {formatRM(a.budget.spent)}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </In>
    </div>
  );
}

/* A readable temporary password: three words and two digits, easy to send in WhatsApp. */
function suggestPassword() {
  const words = ["kunyit", "pandan", "sambal", "kelapa", "durian", "cempedak", "rambutan", "serai", "halia", "kopi", "teh", "roti"];
  const pick = () => words[crypto.getRandomValues(new Uint32Array(1))[0] % words.length];
  const n = 10 + (crypto.getRandomValues(new Uint32Array(1))[0] % 90);
  return `${pick()}-${pick()}-${pick()}-${n}`;
}

function AddAccount({ onAdded }: { onAdded: () => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState(suggestPassword);
  const [role, setRole] = useState<"bendahari" | "admin">("bendahari");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [made, setMade] = useState<{ name: string; email: string; password: string } | null>(null);

  async function add(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await api("/api/admin/users", { method: "POST", body: JSON.stringify({ name, email, password, role }) });
    setBusy(false);
    if (!res.ok) {
      const j = (await res.json().catch(() => ({}))) as { error?: string };
      return setError(j.error ?? "Could not add the account.");
    }
    setMade({ name, email: email.trim().toLowerCase(), password });
    setName(""); setEmail(""); setPassword(suggestPassword()); setRole("bendahari");
    onAdded();
  }

  const message = made
    ? `Hi ${made.name}, ni akaun Kutip awak:\n${location.origin}/app\nEmail: ${made.email}\nPassword: ${made.password}\nTukar password lepas log in (tekan nama awak → Change password).`
    : "";

  return (
    <In i={1} as="section" className="a-card p-5 md:p-6" aria-labelledby="add-account">
      <h2 id="add-account" className="text-[17px] font-semibold">Add a bendahari</h2>
      <form onSubmit={add} className="mt-4 grid gap-4 md:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-[14px] font-semibold">Name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className="a-input" placeholder="Nur Aisyah" autoComplete="off" />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[14px] font-semibold">Email</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={200} className="a-input" placeholder="bendahari@kelab.my"
            autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="off" />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[14px] font-semibold">Temporary password</span>
          <span className="flex gap-2">
            <input value={password} onChange={(e) => setPassword(e.target.value)} className="a-input a-num" autoComplete="new-password" />
            <button type="button" onClick={() => setPassword(suggestPassword())} className="a-btn a-btn-soft shrink-0 !px-3.5" aria-label="Suggest another password">
              <Icon name="swap" size={17} />
            </button>
          </span>
        </label>
        <fieldset>
          <legend className="mb-1.5 text-[14px] font-semibold">Role</legend>
          <div className="flex gap-2">
            {(["bendahari", "admin"] as const).map((r) => (
              <button key={r} type="button" aria-pressed={role === r} onClick={() => setRole(r)} className="k-chip capitalize">{r}</button>
            ))}
          </div>
        </fieldset>
        {error ? <p className="a-warn text-[14px] md:col-span-2" role="alert">{error}</p> : null}
        <button type="submit" disabled={busy} className="a-btn a-btn-accent md:col-span-2 md:justify-self-start">
          <Icon name="plus" size={17} /> {busy ? "Adding…" : "Add account"}
        </button>
      </form>

      {made ? (
        <div className="k-keep mt-5">
          <span className="text-[14px]">Account ready for <b>{made.name}</b>. Send them the login; they can change the password after.</span>
          <CopyButton text={message} label="Copy WhatsApp message" done="Copied" tone="line" className="!min-h-10 !px-3.5 text-[13.5px]" />
        </div>
      ) : null}
    </In>
  );
}
