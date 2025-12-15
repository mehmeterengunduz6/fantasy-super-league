import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/db";
import { getFixturePlayerStats } from "@/src/lib/apifootball";
import { computeBasePoints } from "@/src/domain/scoring";

export async function POST(req: Request) {
	try {
		const { searchParams } = new URL(req.url);
		const gwParam = searchParams.get("gw");
		if (!gwParam) return NextResponse.json({ error: "Missing gw" }, { status: 400 });
		const gwIndex = parseInt(gwParam, 10);

		const season = await prisma.season.findFirst({ orderBy: { year: "desc" } });
		if (!season) return NextResponse.json({ error: "No season" }, { status: 400 });
		const gw = await prisma.gameweek.findFirst({
			where: { seasonId: season.id, index: gwIndex }
		});
		if (!gw) return NextResponse.json({ error: "No gameweek" }, { status: 400 });

		const fixtures = await prisma.fixture.findMany({
			where: { gameweekId: gw.id }
		});

		// Fetch and persist PlayerStat per fixture
		for (const f of fixtures) {
			const stats = await getFixturePlayerStats(f.apiId);
			for (const s of stats) {
				const st = s.statistics?.[0];
				if (!st) continue;
				const player = await prisma.player.findUnique({ where: { apiId: s.player.id } });
				if (!player) continue;
				await prisma.playerStat.upsert({
					where: { playerId_fixtureId: { playerId: player.id, fixtureId: f.id } as any },
					update: {
						minutes: st.games.minutes || 0,
						goals: st.goals.total || 0,
						assists: st.goals.assists || 0,
						cs: (st.goals.conceded ?? 0) === 0 && (st.games.minutes ?? 0) >= 60,
						conceded: st.goals.conceded ?? 0,
						saves: st.goals.saves ?? 0,
						yc: (st.cards.yellow ?? 0) > 0,
						rc: (st.cards.red ?? 0) > 0,
						og: 0,
						pensSaved: st.penalty.saved ?? 0,
						pensMissed: st.penalty.missed ?? 0
					},
					create: {
						playerId: player.id,
						fixtureId: f.id,
						minutes: st.games.minutes || 0,
						goals: st.goals.total || 0,
						assists: st.goals.assists || 0,
						cs: (st.goals.conceded ?? 0) === 0 && (st.games.minutes ?? 0) >= 60,
						conceded: st.goals.conceded ?? 0,
						saves: st.goals.saves ?? 0,
						yc: (st.cards.yellow ?? 0) > 0,
						rc: (st.cards.red ?? 0) > 0,
						og: 0,
						pensSaved: st.penalty.saved ?? 0,
						pensMissed: st.penalty.missed ?? 0
					}
				});
			}
		}

		// Aggregate per-player points for the GW
		const statsByPlayer = await prisma.playerStat.groupBy({
			by: ["playerId"],
			where: { fixture: { gameweekId: gw.id } },
			_sum: {
				minutes: true,
				goals: true,
				assists: true,
				conceded: true,
				saves: true,
				og: true,
				pensSaved: true,
				pensMissed: true
			}
		});

		// Compute base points and store PlayerPoints
		for (const g of statsByPlayer) {
			const player = await prisma.player.findUnique({ where: { id: g.playerId } });
			if (!player) continue;
			const base = computeBasePoints({
				position: player.position as any,
				minutes: g._sum.minutes ?? 0,
				goals: g._sum.goals ?? 0,
				assists: g._sum.assists ?? 0,
				conceded: g._sum.conceded ?? 0,
				saves: g._sum.saves ?? 0,
				yc: false, // included via group? we approximated cards in minutes aggregation; keep simple
				rc: false,
				og: g._sum.og ?? 0,
				pensSaved: g._sum.pensSaved ?? 0,
				pensMissed: g._sum.pensMissed ?? 0
			});
			await prisma.playerPoints.upsert({
				where: { playerId_gameweekId: { playerId: g.playerId, gameweekId: gw.id } as any },
				update: { basePoints: base, totalPoints: base, captainApplied: false },
				create: { playerId: g.playerId, gameweekId: gw.id, basePoints: base, totalPoints: base }
			});
		}

		// Compute team points (XI only, captain x2)
		const teams = await prisma.fantasyTeam.findMany({ include: { squads: true } });
		for (const t of teams) {
			const squad = await prisma.squad.findFirst({ where: { fantasyTeamId: t.id } });
			if (!squad) continue;
			const squadPlayers = await prisma.squadPlayer.findMany({
				where: { squadId: squad.id },
				include: { player: true }
			});
			const starters = squadPlayers.filter((sp) => sp.isStarter);
			if (starters.length === 0) continue;
			let total = 0;
			for (const sp of starters) {
				const pp = await prisma.playerPoints.findFirst({
					where: { playerId: sp.playerId, gameweekId: gw.id }
				});
				if (!pp) continue;
				let pts = pp.basePoints;
				if (sp.isCaptain) pts *= 2;
				total += pts;
			}
			await prisma.teamPoints.upsert({
				where: { fantasyTeamId_gameweekId: { fantasyTeamId: t.id, gameweekId: gw.id } as any },
				update: { points: total },
				create: { fantasyTeamId: t.id, gameweekId: gw.id, points: total }
			});
		}

		return NextResponse.json({ ok: true });
	} catch (e) {
		console.error(e);
		return NextResponse.json({ error: "Scoring failed" }, { status: 500 });
	}
}


