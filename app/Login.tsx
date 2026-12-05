import { useEffect, useRef, useState, type FormEvent } from "react";
import { logIn, type Me } from "./data";
import { Icon, Logo } from "./ui";

/* Log in, after Wise: one clear heading, labels above the fields, a show-password eye, one full-width
   button, and a "Trouble logging in?" line. Desktop adds a picture panel. There is no public sign-up:
   the Kutip admin creates each bendahari's account. */
export default function Login({ onIn }: { onIn: (me: Me) => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [help, setHelp] = useState(false);
  const first = useRef<HTMLInputElement>(null);
  useEffect(() => { first.current?.focus(); }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) return setError("Write your email and password.");
    setBusy(true);
    setError(null);
    try {
      onIn(await logIn(email.trim(), password));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not log in.");
      setBusy(false);
    }
  }

  return (
    <div className="k-login">
      {/* desktop: the product's own render and promise */}
      <aside className="k-login-art" aria-hidden="true">
        <img src="/landing/hero.webp" alt="" />
        <div className="k-login-art-copy">
          <p className="text-[15px] opacity-80">Kutip</p>
          <p className="mt-2 font-serif text-[clamp(2.2rem,3.6vw,3.4rem)] leading-[1.02]">Every RM,<br />checked.</p>
          <p className="mt-3 max-w-[34ch] text-[15px] opacity-80">Paste the WhatsApp chain list. ILMU reads every name, Kutip flags what changed.</p>
        </div>
      </aside>

      <main className="k-login-form">
        <a href="/" aria-label="Kutip home page" className="inline-flex min-h-11 items-center"><Logo className="h-8 w-auto" /></a>

        <form onSubmit={submit} className="mt-10 w-full max-w-[400px] md:mt-0" noValidate>
          <h1 className="a-h1">Log in</h1>
          <p className="a-muted mt-2 text-[15px]">For the club bendahari. Your Kutip admin gives you an account.</p>

          <label className="mt-8 block">
            <span className="mb-1.5 block text-[14px] font-semibold">Your email</span>
            <input ref={first} type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="a-input"
              autoComplete="email" inputMode="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" placeholder="bendahari@kelab.my" />
          </label>

          <label className="mt-5 block">
            <span className="mb-1.5 block text-[14px] font-semibold">Password</span>
            <span className="relative block">
              <input type={show ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} className="a-input pr-12"
                autoComplete="current-password" enterKeyHint="go" />
              <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show}
                className="a-muted absolute right-1 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full hover:text-[var(--text)]">
                <Icon name={show ? "eye-off" : "eye"} size={19} />
              </button>
            </span>
          </label>

          {error ? <p className="a-warn mt-4 text-[14px]" role="alert">{error}</p> : null}

          <button type="submit" disabled={busy} className="a-btn a-btn-accent mt-7 w-full">{busy ? "Logging in…" : "Log in"}</button>

          <div className="mt-5 text-center">
            <button type="button" onClick={() => setHelp(!help)} aria-expanded={help} className="inline-flex min-h-11 items-center text-[14px] font-semibold underline underline-offset-4">
              Trouble logging in?
            </button>
            {help ? (
              <p className="a-muted mx-auto mt-1 max-w-[36ch] text-[13.5px] leading-snug">
                Ask your Kutip admin to reset your password. Kutip has no public sign-up: each bendahari gets an account from the admin.
              </p>
            ) : null}
          </div>
        </form>

        <p className="a-muted mt-auto pt-10 text-center text-[12.5px]">Kutip never asks for bank details or IC numbers.</p>
      </main>
    </div>
  );
}
