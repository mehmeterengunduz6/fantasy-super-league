import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/db";
import { ApiMeta, getFixturesByRound } from "@/src/lib/apifootball";
import { ensureGameweek, extractRoundIndex, upsertSeason } from "@/src/lib/gameweeks";

export async function POST(req: Request) {
	try {
		const { searchParams } = new URL(req.url);
		const gwParam = searchParams.get("gw");
		if (!gwParam) {
			return NextResponse.json({ error: "Missing gw" }, { status: 400 });
		}
		const gwIndex = parseInt(gwParam, 10);
		const season = await upsertSeason(ApiMeta.SEASON, ApiMeta.LEAGUE_ID);
		const roundName = `Regular Season - ${gwIndex}`;
		const fixtures = await getFixturesByRound(roundName);
		if (fixtures.length === 0) return NextResponse.json({ ok: true, count: 0 });
		const kickoff = fixtures
			.map((f) => new Date(f.fixture.date))
			.sort((a, b) => a.getTime() - b.getTime())[0];
		await ensureGameweek(season.id, gwIndex, kickoff);
		const gw = await prisma.gameweek.findFirst({ where: { seasonId: season.id, index: gwIndex } });

		let count = 0;
		for (const f of fixtures) {
			const homeClub = await prisma.club.findUnique({ where: { apiId: f.teams.home.id } });
			const awayClub = await prisma.club.findUnique({ where: { apiId: f.teams.away.id } });
			const idx = extractRoundIndex(f.league.round) ?? gwIndex;
			const targetGw =
				idx === gwIndex
					? gw
					: await prisma.gameweek.findFirst({ where: { seasonId: season.id, index: idx } });
			await prisma.fixture.upsert({
				where: { apiId: f.fixture.id },
				update: {
					seasonId: season.id,
					gameweekId: targetGw?.id,
					homeClubId: homeClub?.id || "",
					awayClubId: awayClub?.id || "",
					kickOffAt: new Date(f.fixture.date),
					status: f.fixture.status.long
				},
				create: {
					apiId: f.fixture.id,
					seasonId: season.id,
					gameweekId: targetGw?.id || null,
					homeClubId: homeClub?.id || "",
					awayClubId: awayClub?.id || "",
					kickOffAt: new Date(f.fixture.date),
					status: f.fixture.status.long
				}
			});
			count++;
		}
		return NextResponse.json({ ok: true, count });
	} catch (e) {
		console.error(e);
		return NextResponse.json({ error: "Failed to sync fixtures" }, { status: 500 });
	}
}


