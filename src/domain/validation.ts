import { Position } from "@prisma/client";

export type SquadSelection = Array<{ playerId: string; position: Position; price: number }>;

export const SQUAD_QUOTAS: Record<Position, number> = {
	GK: 2,
	DEF: 5,
	MID: 5,
	FWD: 3
};

export const INITIAL_BUDGET = 100.0;

export function validateSquad(selection: SquadSelection) {
	if (selection.length !== 15) {
		return { ok: false, error: "Squad must have 15 players" } as const;
	}
	const counts: Record<Position, number> = { GK: 0, DEF: 0, MID: 0, FWD: 0 };
	let total = 0;
	for (const s of selection) {
		counts[s.position]++;
		total += s.price;
	}
	for (const pos of Object.keys(SQUAD_QUOTAS) as Position[]) {
		if (counts[pos] !== SQUAD_QUOTAS[pos]) {
			return { ok: false, error: `Invalid ${pos} count (${counts[pos]}/${SQUAD_QUOTAS[pos]})` } as const;
		}
	}
	if (total > INITIAL_BUDGET + 1e-9) {
		return { ok: false, error: "Budget exceeded" } as const;
	}
	return { ok: true } as const;
}


