import { Position } from "@prisma/client";

export type StatInput = {
	position: Position;
	minutes: number;
	goals: number;
	assists: number;
	conceded: number;
	saves: number;
	yc: boolean;
	rc: boolean;
	og: number;
	pensSaved: number;
	pensMissed: number;
};

export function computeBasePoints(s: StatInput): number {
	let pts = 0;
	// Minutes
	if (s.minutes >= 60) pts += 2;
	else if (s.minutes > 0) pts += 1;
	// Goals
	if (s.goals > 0) {
		if (s.position === "GK" || s.position === "DEF") pts += s.goals * 6;
		else if (s.position === "MID") pts += s.goals * 5;
		else pts += s.goals * 4;
	}
	// Assists
	pts += s.assists * 3;
	// Clean sheet (GK/DEF if 60+ and conceded 0)
	if ((s.position === "GK" || s.position === "DEF") && s.minutes >= 60 && s.conceded === 0) {
		pts += 4;
	}
	// Goals conceded (GK/DEF) -1 per 2 conceded
	if (s.position === "GK" || s.position === "DEF") {
		pts -= Math.floor((s.conceded || 0) / 2) * 1;
	}
	// Saves (GK): +1 per 3
	if (s.position === "GK") {
		pts += Math.floor((s.saves || 0) / 3) * 1;
	}
	// Penalties
	pts += s.pensSaved * 5;
	pts -= s.pensMissed * 2;
	// Cards
	if (s.yc) pts -= 1;
	if (s.rc) pts -= 3;
	// Own goals
	pts -= s.og * 2;
	return pts;
}


