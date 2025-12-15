import { prisma } from "@/src/lib/db";

export async function upsertSeason(year: number, leagueId: number) {
	let season = await prisma.season.findFirst({ where: { year, leagueId } });
	if (!season) {
		season = await prisma.season.create({ data: { year, leagueId } });
	}
	return season;
}

export function extractRoundIndex(round: string): number | null {
	// API-Football example: "Regular Season - 7"
	const m = round.match(/(\d+)\s*$/);
	return m ? parseInt(m[1], 10) : null;
}

export async function ensureGameweek(
	seasonId: string,
	index: number,
	startAt: Date,
	deadlineOffsetMinutes = 90
) {
	const name = `GW${index}`;
	const deadlineAt = new Date(startAt.getTime() - deadlineOffsetMinutes * 60 * 1000);
	const existing = await prisma.gameweek.findFirst({ where: { seasonId, index } });
	if (existing) return existing;
	return prisma.gameweek.create({
		data: { seasonId, index, name, startAt, deadlineAt }
	});
}


