import express, { type Request, type Response } from "express";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { parseList } from "../logic/parseList";
import { compareLists } from "../logic/compareLists";
import { ilmuConfigFromEnv, ilmuVision } from "./ilmu";
import { readWithIlmu } from "./read";
import {
  clearAttempts, clearSessionCookie, hashPassword, hashToken, newSessionToken, noteFailedAttempt, readSessionToken,
  requireAdmin, requireUser, SESSION_DAYS, setSessionCookie, tooManyAttempts, validEmail, validPassword, verifyPassword,
  type AuthedRequest,
} from "./auth";
import {
  addKutipan, addMoneyIn, addPaste, addReceipt, addSpend, createSession, createUser, deleteSession, findSpend, findUserByEmail, findUserById,
  getKutipan, getMoneyIn, getPastes, getReceipt, getSpends, listKutipan, listUsers, ready, setPassword, setRepaid, usingDb,
  type Kutipan, type MoneyIn, type Receipt, type Role, type User,
} from "./store";
import { budget } from "./budget";
import type { Paste, Row, Spend } from "../logic/types";

const app = express();
app.set("trust proxy", true); // Railway and Vercel sit in front; needed to see https for the Secure cookie
// Receipt photos (POST /api/receipt) are photo-sized: the skip below dispatches them straight
// to receiptRouter (5MB cap, login checked inside) before the global 1mb parser ever runs.
app.use("/api/receipt", (req, res, next) => {
  if (req.method === "POST") return receiptRouter(req, res);
  next();
});
app.use(express.json({ limit: "1mb" }));

const userOf = (req: Request) => (req as AuthedRequest).user;
/* the admin sees every account's data; a bendahari only their own */
const scope = (u: User) => (u.role === "admin" ? null : u.id);
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
/* the JSON object in a model answer, fences and prose stripped; null if there isn't one */
function toJson(answer: string): Record<string, unknown> | null {
  const cleaned = answer.replace(/```(?:json)?/gi, "");
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, db: usingDb() ? "postgres" : "memory" });
});

/* ---------------- accounts ---------------- */

app.post("/api/auth/login", async (req, res) => {
  const email = str(req.body?.email, 200).toLowerCase();
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  const key = `${email}|${req.ip}`;
  if (tooManyAttempts(key)) {
    res.status(429).json({ error: "Too many tries. Wait 15 minutes, then try again." });
    return;
  }
  const user = email ? await findUserByEmail(email) : null;
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    noteFailedAttempt(key);
    res.status(401).json({ error: "That email and password don't match." });
    return;
  }
  clearAttempts(key);
  const token = newSessionToken();
  await createSession(hashToken(token), user.id, SESSION_DAYS);
  setSessionCookie(req, res, token);
  const { passwordHash: _p, ...me } = user;
  res.json(me);
});

app.post("/api/auth/logout", async (req, res) => {
  const token = readSessionToken(req);
  if (token) await deleteSession(hashToken(token));
  clearSessionCookie(res);
  res.json({ ok: true });
});

// Everything below needs a logged-in account.
app.use("/api", (req, res, next) => (req.path === "/public" ? next() : requireUser(req, res, next)));

/* Receipt photos: the request skips the global 1mb parser (see top of file), so the body is
   buffered here with its own 5MB cap. The login gate runs after the body is in. */
function receiptRouter(req: Request, res: Response) {
  const chunks: Buffer[] = [];
  let size = 0;
  let tooLarge = false;
  req.on("data", (c: Buffer) => {
    size += c.length;
    if (size > 5 * 1024 * 1024) {
      tooLarge = true;
      return;
    }
    chunks.push(c);
  });
  req.on("error", () => {
    /* the stream died; nothing more to answer */
  });
  req.on("end", () => {
    if (tooLarge) {
      res.status(413).json({ error: "That photo is over 5MB. Take the picture again, or crop it first." });
      return;
    }
    try {
      req.body = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
    } catch {
      res.status(400).json({ error: "That body isn't valid JSON." });
      return;
    }
    requireUser(req, res, () => void receiptHandler(req, res));
  });
}

app.get("/api/auth/me", (req, res) => {
  res.json(userOf(req));
});

app.post("/api/auth/password", async (req, res) => {
  const me = userOf(req);
  const current = typeof req.body?.current === "string" ? req.body.current : "";
  const next = req.body?.password;
  const full = await findUserById(me.id);
  if (!full || !(await verifyPassword(current, full.passwordHash))) {
    res.status(401).json({ error: "Your current password isn't right." });
    return;
  }
  if (!validPassword(next)) {
    res.status(400).json({ error: "Use at least 8 characters." });
    return;
  }
  await setPassword(me.id, await hashPassword(next));
  res.json({ ok: true });
});

/* ---------------- admin ---------------- */

app.get("/api/admin/users", requireAdmin, async (_req, res) => {
  res.json(await listUsers());
});

app.post("/api/admin/users", requireAdmin, async (req, res) => {
  const name = str(req.body?.name, 80);
  const email = str(req.body?.email, 200).toLowerCase();
  const role: Role = req.body?.role === "admin" ? "admin" : "bendahari";
  const password = req.body?.password;
  if (!name) return void res.status(400).json({ error: "Write the person's name." });
  if (!validEmail(email)) return void res.status(400).json({ error: "That email doesn't look right." });
  if (!validPassword(password)) return void res.status(400).json({ error: "Give them a password of at least 8 characters." });
  if (await findUserByEmail(email)) return void res.status(409).json({ error: "There's already an account with that email." });
  const user = await createUser({ id: randomUUID(), email, name, role, passwordHash: await hashPassword(password) });
  res.json(user);
});

/* Every account with its kutipan and money, for the admin page. */
app.get("/api/admin/overview", requireAdmin, async (_req, res) => {
  const users = await listUsers();
  const out = [];
  for (const u of users) {
    const kutipan = await listKutipan(u.id);
    out.push({ ...u, kutipan: kutipan.length, budget: await budget(u.id) });
  }
  res.json(out);
});

/* ---------------- kutipan ---------------- */

app.get("/api/kutipan", async (req, res) => {
  const me = userOf(req);
  // the admin's own list by default; ?all=1 for every account's
  res.json(await listKutipan(me.role === "admin" && req.query.all === "1" ? null : me.id));
});

app.post("/api/kutipan", async (req, res) => {
  const me = userOf(req);
  const title = str(req.body?.title, 80);
  const club = str(req.body?.club, 80);
  const perHead = Number(req.body?.perHead);
  if (!title || !club) return void res.status(400).json({ error: "A kutipan needs a name and a club." });
  if (!Number.isFinite(perHead) || perHead <= 0) return void res.status(400).json({ error: "Write how much each person pays." });
  const k: Kutipan = { id: randomUUID(), ownerId: me.id, club, title, perHead: Math.round(perHead * 100) / 100, createdAt: new Date().toISOString() };
  await addKutipan(k);
  res.json(k);
});

/* The kutipan a request names, if this account may use it. */
async function ownKutipan(req: Request, res: Response, id: unknown): Promise<Kutipan | null> {
  const me = userOf(req);
  const k = typeof id === "string" && id ? await getKutipan(id) : null;
  if (!k || (me.role !== "admin" && k.ownerId !== me.id)) {
    res.status(404).json({ error: "No kutipan with that id in your account." });
    return null;
  }
  return k;
}

/* ---------------- lists ---------------- */

// The ILMU model reads the whole pasted list (one call); the rules reader is the backup.
// X-Read-By says which one was actually used.
app.post("/api/read", async (req, res) => {
  const text = typeof req.body?.text === "string" ? req.body.text : "";
  if (!text.trim()) return void res.status(400).json({ error: "Paste the list text first." });
  const { rows, by } = await readWithIlmu(text, ilmuConfigFromEnv());
  res.setHeader("X-Read-By", by);
  res.json(rows satisfies Row[]);
});

// Save a pasted list and compare it with the kutipan's previous paste. The screen sends the rows
// the bendahari checked; without them the server reads the text itself.
app.post("/api/pastes", async (req, res) => {
  const k = await ownKutipan(req, res, req.body?.collectionId);
  if (!k) return;
  const text = typeof req.body?.text === "string" ? req.body.text : "";
  const sent = req.body?.rows;

  let rows: Row[];
  if (Array.isArray(sent)) {
    rows = sent
      .filter((r: unknown): r is Row => typeof r === "object" && r !== null && typeof (r as Row).name === "string" && (r as Row).name.trim().length > 0 && typeof (r as Row).paid === "boolean")
      .map((r) => ({ name: r.name.trim().slice(0, 120), paid: r.paid, amount: typeof r.amount === "number" && Number.isFinite(r.amount) ? r.amount : null, raw: typeof r.raw === "string" ? r.raw.slice(0, 300) : "" }));
    if (rows.length === 0 && text.trim()) rows = parseList(text);
  } else if (text.trim()) {
    rows = (await readWithIlmu(text, ilmuConfigFromEnv())).rows;
  } else {
    return void res.status(400).json({ error: "Send { text } or { rows }." });
  }

  const previous = (await getPastes(k.id)).at(-1);
  const paste: Paste = { id: randomUUID(), pastedAt: new Date().toISOString(), rows, warnings: previous ? compareLists(previous.rows, rows) : [] };
  await addPaste(k.id, paste);
  res.json(paste);
});

app.get("/api/pastes", async (req, res) => {
  const k = await ownKutipan(req, res, req.query.collection);
  if (!k) return;
  res.json(await getPastes(k.id));
});

/* ---------------- money ---------------- */

app.get("/api/spends", async (req, res) => {
  res.json(await getSpends(scope(userOf(req))));
});

// Add a shop receipt spend. Accepts the Spend shape without id and repaid (repaid starts
// false); receiptId links it to a photo read earlier via /api/receipt.
app.post("/api/spends", async (req, res) => {
  const b = req.body ?? {};
  const total = Number(b.total);
  const shop = str(b.shop, 120);
  if (!shop || !Number.isFinite(total) || total <= 0) return void res.status(400).json({ error: "A spend needs a shop name and a total above 0." });
  const receiptId = str(b.receiptId, 80);
  if (receiptId) {
    const receipt = await getReceipt(receiptId, scope(userOf(req)));
    if (!receipt) return void res.status(404).json({ error: "No receipt with that id in your account." });
  }
  const spend: Spend & { receiptId?: string } = {
    id: randomUUID(),
    date: typeof b.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(b.date) ? b.date : new Date().toISOString().slice(0, 10),
    shop,
    total: Math.round(total * 100) / 100,
    category: str(b.category, 40) || "other",
    paidBy: str(b.paidBy, 120) || "club",
    repaid: false,
    ...(receiptId ? { receiptId } : {}),
  };
  await addSpend(spend, userOf(req).id);
  res.json(spend);
});

// Send a receipt photo ("data:image/jpeg;base64,..."); ILMU vision reads the shop, date and
// total off it, and the photo is kept in the database to attach to a spend later.
async function receiptHandler(req: Request, res: Response) {
  const image = typeof req.body?.image === "string" ? req.body.image : "";
  if (!/^data:image\/(png|jpe?g|webp);base64,/.test(image)) {
    return void res.status(400).json({ error: "Send the photo as a data:image/jpeg;base64,... string." });
  }
  if (!image.includes(",")) return void res.status(400).json({ error: "That data URL has no image data in it." });

  const config = ilmuConfigFromEnv();
  let shop = "", date = "", total: number | null = null;
  if (config) {
    try {
      const answer = await ilmuVision(
        config,
        `This is a photo of a shop receipt. Return ONLY valid JSON: {"shop": string, "date": string, "total": number}. "shop" is the shop's name, "date" is the receipt date as YYYY-MM-DD (today is ${new Date().toISOString().slice(0, 10)}), "total" is the final amount paid as a number. If the date isn't readable, use today's date. No explanations, no markdown fences.`,
        image,
      );
      const parsed = toJson(answer) as { shop?: unknown; date?: unknown; total?: unknown } | null;
      if (parsed && typeof parsed.shop === "string" && parsed.shop.trim()) {
        shop = parsed.shop.trim().slice(0, 120);
        date = typeof parsed.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(parsed.date) ? parsed.date : "";
        total = typeof parsed.total === "number" && Number.isFinite(parsed.total) && parsed.total > 0 ? Math.round(parsed.total * 100) / 100 : null;
      }
    } catch (err) {
      console.warn(`receipt: ILMU vision failed: ${err instanceof Error ? err.message : err}`);
    }
  } else {
    console.warn("receipt: no ILMU_API_KEY, saving the photo without shop/date/total");
  }
  if (!shop || total === null) {
    return void res.status(422).json({ error: "Couldn't read the shop and total from that photo. Enter them by hand." });
  }
  const receipt: Receipt = { id: randomUUID(), shop, date: date || new Date().toISOString().slice(0, 10), total };
  await addReceipt(receipt, image, userOf(req).id);
  res.status(201).json({ receiptId: receipt.id, shop: receipt.shop, date: receipt.date, total: receipt.total });
}

// The saved photo of a spend, for checking the numbers against it. Only the
// account that read it (or the admin) may see it.
app.get("/api/spends/:id/receipt", async (req, res) => {
  const spend = await findSpend(req.params.id, scope(userOf(req)));
  const spendWithReceipt = spend as (Spend & { receiptId?: string }) | null;
  if (!spendWithReceipt || !spendWithReceipt.receiptId) return void res.status(404).json({ error: "No receipt attached to that spend." });
  const found = await getReceipt(spendWithReceipt.receiptId, scope(userOf(req)));
  if (!found) return void res.status(404).json({ error: "No receipt with that id." });
  res.json(found); // { receipt: {id, shop, date, total}, image }
});

// Mark a member-paid receipt as paid back.
app.patch("/api/spends/:id", async (req, res) => {
  if (typeof req.body?.repaid !== "boolean") return void res.status(400).json({ error: "Send { repaid: true } or { repaid: false }." });
  const spend = await setRepaid(req.params.id, req.body.repaid, scope(userOf(req)));
  if (!spend) return void res.status(404).json({ error: "No spend with that id." });
  res.json(spend);
});

// Sponsors, donations, grants and other money that isn't member fees.
app.get("/api/money-in", async (req, res) => {
  res.json(await getMoneyIn(scope(userOf(req))));
});

app.post("/api/money-in", async (req, res) => {
  const b = req.body ?? {};
  const amount = Number(b.amount);
  const from = str(b.from, 100);
  const source = ["sponsor", "donation", "grant", "other"].includes(b.source) ? b.source : "other";
  if (!from || !Number.isFinite(amount) || amount <= 0) return void res.status(400).json({ error: "Money in needs who it's from and an amount above 0." });
  const item: MoneyIn = {
    id: randomUUID(),
    date: typeof b.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(b.date) ? b.date : new Date().toISOString().slice(0, 10),
    source,
    from,
    amount: Math.round(amount * 100) / 100,
    ...(str(b.note, 140) ? { note: str(b.note, 140) } : {}),
  };
  await addMoneyIn(item, userOf(req).id);
  res.json(item);
});

app.get("/api/budget", async (req, res) => {
  res.json(await budget(scope(userOf(req))));
});

// Read-only group view for one kutipan's club: totals and spending, no member names, no login.
app.get("/api/public", async (req, res) => {
  const k = typeof req.query.collection === "string" ? await getKutipan(req.query.collection) : null;
  if (!k) return void res.status(404).json({ error: "No such kutipan." });
  const b = await budget(k.ownerId);
  const spends = await getSpends(k.ownerId);
  res.json({ club: k.club, ...b, spends: spends.map(({ date, shop, total, category }) => ({ date, shop, total, category })) });
});

/* ---------------- first admin ---------------- */

// The first admin comes from ADMIN_EMAIL + ADMIN_PASSWORD (Railway variables), once.
async function bootstrapAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) return;
  if (await findUserByEmail(email)) return;
  if (!validEmail(email) || !validPassword(password)) {
    console.error("ADMIN_EMAIL or ADMIN_PASSWORD is not valid (password needs 8+ characters); no admin created.");
    return;
  }
  await createUser({ id: randomUUID(), email, name: process.env.ADMIN_NAME?.trim() || "Admin", role: "admin", passwordHash: await hashPassword(password) });
  console.log(`Created the admin account ${email}`);
}

// In production, serve the built screens from dist/.
const dist = join(process.cwd(), "dist");
if (existsSync(dist)) {
  app.use(express.static(dist));
  app.get("*", (_req, res) => res.sendFile(join(dist, "index.html")));
}

const port = Number(process.env.PORT) || 3000;

ready()
  .then(bootstrapAdmin)
  .then(() =>
    app.listen(port, () => {
      console.log(`Kutip server on http://localhost:${port} (db: ${usingDb() ? "postgres" : "memory"})`);
    }),
  )
  .catch((err) => {
    console.error("Could not reach the database:", err);
    process.exit(1);
  });
