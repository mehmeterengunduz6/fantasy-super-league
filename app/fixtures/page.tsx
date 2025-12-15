"use client";

import { useEffect, useState } from "react";

type GW = { id: string; index: number; name: string; startAt: string; deadlineAt: string; status: string };
type Fx = {
  id: string;
  kickOffAt: string;
  status: string;
  home: { id: string; name: string };
  away: { id: string; name: string };
};

export default function FixturesPage() {
  const [gws, setGws] = useState<GW[]>([]);
  const [sel, setSel] = useState<number | null>(null);
  const [fixtures, setFixtures] = useState<Fx[]>([]);

  useEffect(() => {
    fetch("/api/meta/gameweeks").then((r) => r.json()).then((j) => {
      setGws(j);
      const first = j?.[0]?.index ?? 1;
      setSel(first);
    });
  }, []);

  useEffect(() => {
    if (!sel) return;
    fetch(`/api/fixtures?gw=${sel}`).then((r) => r.json()).then(setFixtures);
  }, [sel]);

  return (
    <main>
      <h1>Fixtures</h1>
      <div style={{ margin: "12px 0" }}>
        <label>Gameweek: </label>
        <select value={sel ?? ""} onChange={(e) => setSel(parseInt(e.target.value, 10))}>
          {gws.map((g) => (
            <option key={g.id} value={g.index}>{g.name}</option>
          ))}
        </select>
      </div>
      <ul>
        {fixtures.map((f) => (
          <li key={f.id}>
            {new Date(f.kickOffAt).toLocaleString()} — {f.home.name} vs {f.away.name} ({f.status})
          </li>
        ))}
      </ul>
    </main>
  );
}


