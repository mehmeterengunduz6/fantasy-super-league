export const ALLOWED_FORMATIONS: Array<{ DEF: number; MID: number; FWD: number }> = [
	{ DEF: 3, MID: 4, FWD: 3 },
	{ DEF: 3, MID: 5, FWD: 2 },
	{ DEF: 4, MID: 3, FWD: 3 },
	{ DEF: 4, MID: 4, FWD: 2 },
	{ DEF: 4, MID: 5, FWD: 1 },
	{ DEF: 5, MID: 3, FWD: 2 }
];

export function validateFormation(positions: string[]): boolean {
	let GK = 0,
		DEF = 0,
		MID = 0,
		FWD = 0;
	for (const p of positions) {
		if (p === "GK") GK++;
		else if (p === "DEF") DEF++;
		else if (p === "MID") MID++;
		else if (p === "FWD") FWD++;
	}
	if (GK !== 1 || DEF + MID + FWD !== 10) return false;
	return ALLOWED_FORMATIONS.some((f) => f.DEF === DEF && f.MID === MID && f.FWD === FWD);
}


