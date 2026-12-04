import express from "express";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { parseList } from "../logic/parseList";
import { compareLists } from "../logic/compareLists";
import { store } from "./store";
import { budget } from "./budget";
import type { Paste, Spend } from "../logic/types";

const app = express();
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

// Save a pasted WhatsApp list and compare it with the previous paste.
app.post("/api/pastes", (req, res) => {
  const text = typeof req.body?.text === "string" ? req.body.text : "";
  const rows = parseList(text);
  const previous = store.pastes.at(-1);
  const paste: Paste = {
    id: randomUUID(),
    pastedAt: new Date().toISOString(),
    rows,
    warnings: previous ? compareLists(previous.rows, rows) : [],
  };
  store.pastes.push(paste);
  res.json(paste);
});

app.get("/api/pastes", (_req, res) => {
  res.json(store.pastes);
});

// Add a shop receipt. Accepts the Spend shape without id and repaid
// (repaid starts false); date defaults to today when left out.
app.post("/api/spends", (req, res) => {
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
  store.spends.push(spend);
  res.json(spend);
});

// Mark a member-paid receipt as paid back.
app.patch("/api/spends/:id", (req, res) => {
  const spend = store.spends.find((s) => s.id === req.params.id);
  if (!spend) {
    res.status(404).json({ error: "No spend with that id." });
    return;
  }
  if (typeof req.body?.repaid === "boolean") spend.repaid = req.body.repaid;
  res.json(spend);
});

app.get("/api/budget", (_req, res) => {
  res.json(budget());
});

// Read-only group view: totals and spending, no member names (CONTRACT.md).
app.get("/api/public", (_req, res) => {
  const b = budget();
  res.json({
    ...b,
    spends: store.spends.map(({ date, shop, total, category }) => ({ date, shop, total, category })),
  });
});

// Settings the money page saves: collection target and sponsor money.
app.put("/api/budget/settings", (req, res) => {
  const { target, fromSponsors } = req.body ?? {};
  if (Number.isFinite(Number(target))) store.target = Math.max(0, Number(target));
  if (Number.isFinite(Number(fromSponsors))) store.fromSponsors = Math.max(0, Number(fromSponsors));
  res.json(budget());
});

// In production, serve the built screens from dist/.
const dist = join(process.cwd(), "dist");
if (existsSync(dist)) {
  app.use(express.static(dist));
  app.get("*", (_req, res) => res.sendFile(join(dist, "index.html")));
}

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => {
  console.log(`Kutip server on http://localhost:${port}`);
});
