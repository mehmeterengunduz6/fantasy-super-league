"use client";

import { useEffect, useState } from "react";

async function post(path: string) {
  const r = await fetch(path, { method: "POST" });
  if (!r.ok) {
    const j = await r.json().catch(() => ({}));
    throw new Error(j.error || "Request failed");
  }
  return r.json();
}

export default function AdminPage() {
  const [gw, setGw] = useState(1);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(fn: () => Promise<any>) {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fn();
      setMsg(JSON.stringify(res));
    } catch (e: any) {
      setMsg(e.message || "Error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main>
      <h1>Admin</h1>
      <div style={{ display: "grid", gap: 8 }}>
        <button disabled={busy} onClick={() => run(() => post("/api/admin/sync/bootstrap"))}>
          Bootstrap (teams, players, first rounds)
        </button>
        <div>
          <label>GW: </label>
          <input type="number" min={1} value={gw} onChange={(e) => setGw(parseInt(e.target.value, 10))} />
        </div>
        <button disabled={busy} onClick={() => run(() => post(`/api/admin/sync/fixtures?gw=${gw}`))}>
          Sync Fixtures for GW
        </button>
        <button disabled={busy} onClick={() => run(() => post("/api/admin/price-seed"))}>
          Seed Prices for GW1
        </button>
        <button disabled={busy} onClick={() => run(() => post(`/api/admin/score?gw=${gw}`))}>
          Score GW
        </button>
      </div>
      {msg && <p style={{ marginTop: 12, color: "#9ad" }}>{msg}</p>}
    </main>
  );
}


