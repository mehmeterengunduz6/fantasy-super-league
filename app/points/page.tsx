"use client";

import { useEffect, useState } from "react";

type GwPoints = { gw: number; points: number };
type PointsResp = { seasonTotal: number; gameweeks: GwPoints[] };

export default function PointsPage() {
  const [data, setData] = useState<PointsResp | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/points").then(async (r) => {
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        setError(j.error || "Failed to load points");
        return;
      }
      setData(await r.json());
    });
  }, []);

  return (
    <main>
      <h1>My Points</h1>
      {error && <p style={{ color: "#ff6b6b" }}>{error}</p>}
      {!data ? (
        <p>Loading...</p>
      ) : (
        <>
          <h2>Season Total: {data.seasonTotal}</h2>
          <ul>
            {data.gameweeks.map((g) => (
              <li key={g.gw}>GW{g.gw}: {g.points}</li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}


