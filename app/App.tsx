import { useEffect, useState } from "react";
import MoneyPage from "../money/MoneyPage";

// Placeholder only. TODO (Alif): design the real screens (paste page, warnings, navigation).
export default function App() {
  const [apiOk, setApiOk] = useState<boolean | null>(null);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((d) => setApiOk(Boolean(d.ok)))
      .catch(() => setApiOk(false));
  }, []);

  return (
    <div>
      <h1>Kutip</h1>
      <p>Server: {apiOk === null ? "checking…" : apiOk ? "connected" : "not connected"}</p>
      <MoneyPage />
    </div>
  );
}
