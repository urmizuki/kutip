/* Dev-only switch between the sample data and the stress-test datasets. Never in the build. */
const STATES = [
  { id: "", label: "Demo" },
  { id: "worst", label: "Worst case" },
  { id: "empty", label: "Empty" },
  { id: "one", label: "One" },
];

export default function DataToggle() {
  const current = new URLSearchParams(location.search).get("data") ?? "";
  function go(id: string) {
    const q = new URLSearchParams(location.search);
    if (id) q.set("data", id); else q.delete("data");
    location.search = q.toString();
  }
  return (
    <div role="group" aria-label="Test data"
      style={{ position: "fixed", left: "50%", bottom: 8, transform: "translateX(-50%)", zIndex: 90, display: "flex", gap: 2, padding: 3,
        borderRadius: 999, background: "#d4d4d4", font: "12px system-ui", boxShadow: "0 2px 8px rgb(0 0 0 / .3)" }}>
      {STATES.map((s) => (
        <button key={s.id} type="button" onClick={() => go(s.id)} aria-pressed={current === s.id}
          style={{ padding: "4px 10px", borderRadius: 999, border: 0, cursor: "pointer", color: "#111",
            background: current === s.id ? "#fff" : "transparent", fontWeight: current === s.id ? 600 : 400 }}>
          {s.label}
        </button>
      ))}
    </div>
  );
}
