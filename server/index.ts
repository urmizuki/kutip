import express from "express";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { parseList } from "../logic/parseList";
import { compareLists } from "../logic/compareLists";
import { store } from "./store";
import type { Paste } from "../logic/types";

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

// TODO (Aqeel): POST /api/spends, PATCH /api/spends/:id, GET /api/budget, GET /api/public (see CONTRACT.md).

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
