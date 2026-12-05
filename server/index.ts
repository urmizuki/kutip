import express from "express";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { parseList, parseListAI } from "../logic/parseList";
import { compareLists } from "../logic/compareLists";
import { ilmuConfigFromEnv, ilmuChat } from "./ilmu";
import { addPaste, addSpend, getPastes, getSpends, getBudgetSettings, setBudgetSettings, ready, setRepaid, usingDb } from "./store";
import { budget } from "./budget";
import type { Paste, Row, Spend } from "../logic/types";

const app = express();
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, db: usingDb() ? "postgres" : "memory" });
});

// The ILMU model reads the whole pasted list (one call); the rules-based
// parseList inside parseListAI is the fallback when ILMU is unavailable.
// The key stays in the environment, never in the browser.
app.post("/api/read", async (req, res) => {
  const text = typeof req.body?.text === "string" ? req.body.text : "";
  if (!text.trim()) {
    res.status(400).json({ error: "Paste the list text first." });
    return;
  }
  const config = ilmuConfigFromEnv();
  const rows = config
    ? await parseListAI(text, (prompt) => ilmuChat(config, prompt))
    : parseList(text);
  res.json(rows satisfies Row[]);
});

// Save a pasted WhatsApp list and compare it with the previous paste of the
// same kutipan (collection). The screen can send rows it already read via
// /api/read; otherwise the server parses the text itself.
app.post("/api/pastes", async (req, res) => {
  const collection = typeof req.body?.collectionId === "string" && req.body.collectionId ? req.body.collectionId : "default";
  const text = typeof req.body?.text === "string" ? req.body.text : "";
  const sent = req.body?.rows;

  let rows: Row[];
  if (Array.isArray(sent)) {
    rows = sent.filter(
      (r: unknown): r is Row =>
        typeof r === "object" && r !== null &&
        typeof (r as Row).name === "string" && (r as Row).name.trim().length > 0 &&
        typeof (r as Row).paid === "boolean",
    );
    if (rows.length === 0 && text.trim()) rows = parseList(text);
  } else if (text.trim()) {
    const config = ilmuConfigFromEnv();
    rows = config ? await parseListAI(text, (prompt) => ilmuChat(config, prompt)) : parseList(text);
  } else {
    res.status(400).json({ error: "Send { text } or { rows }." });
    return;
  }

  const previous = (await getPastes(collection)).at(-1);
  const paste: Paste = {
    id: randomUUID(),
    pastedAt: new Date().toISOString(),
    rows,
    warnings: previous ? compareLists(previous.rows, rows) : [],
  };
  await addPaste(collection, paste);
  res.json(paste);
});

app.get("/api/pastes", async (req, res) => {
  const collection = typeof req.query.collection === "string" && req.query.collection ? req.query.collection : "default";
  res.json(await getPastes(collection));
});

// Add a shop receipt. Accepts the Spend shape without id and repaid
// (repaid starts false); date defaults to today when left out.
app.post("/api/spends", async (req, res) => {
  const b = req.body ?? {};
  const total = Number(b.total);
  if (typeof b.shop !== "string" || !b.shop.trim() || !Number.isFinite(total) || total <= 0) {
    res.status(400).json({ error: "A spend needs a shop name and a total above 0." });
    return;
  }
  const spend: Spend = {
    id: randomUUID(),
    date: typeof b.date === "string" && b.date ? b.date : new Date().toISOString().slice(0, 10),
    shop: b.shop.trim(),
    total,
    category: typeof b.category === "string" && b.category ? b.category : "other",
    paidBy: typeof b.paidBy === "string" && b.paidBy ? b.paidBy : "club",
    repaid: false,
  };
  await addSpend(spend);
  res.json(spend);
});

// Mark a member-paid receipt as paid back.
app.patch("/api/spends/:id", async (req, res) => {
  if (typeof req.body?.repaid !== "boolean") {
    res.status(400).json({ error: "Send { repaid: true } or { repaid: false }." });
    return;
  }
  const spend = await setRepaid(req.params.id, req.body.repaid);
  if (!spend) {
    res.status(404).json({ error: "No spend with that id." });
    return;
  }
  res.json(spend);
});

app.get("/api/spends", async (_req, res) => {
  res.json(await getSpends());
});

app.get("/api/budget", async (req, res) => {
  const collection = typeof req.query.collection === "string" && req.query.collection ? req.query.collection : "default";
  res.json(await budget(collection));
});

// Read-only group view: totals and spending, no member names (CONTRACT.md).
app.get("/api/public", async (req, res) => {
  const collection = typeof req.query.collection === "string" && req.query.collection ? req.query.collection : "default";
  const b = await budget(collection);
  const spends = await getSpends();
  res.json({
    ...b,
    spends: spends.map(({ date, shop, total, category }) => ({ date, shop, total, category })),
  });
});

// Settings the money page saves: collection target and sponsor money.
app.put("/api/budget/settings", async (req, res) => {
  const { target, fromSponsors } = req.body ?? {};
  const t = Number.isFinite(Number(target)) ? Math.max(0, Number(target)) : (await getBudgetSettings()).target;
  const s = Number.isFinite(Number(fromSponsors)) ? Math.max(0, Number(fromSponsors)) : (await getBudgetSettings()).fromSponsors;
  await setBudgetSettings(t, s);
  res.json(await budget());
});

// In production, serve the built screens from dist/.
const dist = join(process.cwd(), "dist");
if (existsSync(dist)) {
  app.use(express.static(dist));
  app.get("*", (_req, res) => res.sendFile(join(dist, "index.html")));
}

const port = Number(process.env.PORT) || 3000;

ready()
  .then(() =>
    app.listen(port, () => {
      console.log(`Kutip server on http://localhost:${port} (db: ${usingDb() ? "postgres" : "memory"})`);
    }),
  )
  .catch((err) => {
    console.error("Could not reach the database:", err);
    process.exit(1);
  });
