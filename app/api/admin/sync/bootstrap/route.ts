import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/db";
import { ApiMeta, getTeams, getPlayersByTeam, getFixturesByRound } from "@/src/lib/apifootball";
import { extractRoundIndex, ensureGameweek, upsertSeason } from "@/src/lib/gameweeks";
import { getColor } from "@/src/lib/colors";

export async function POST() {
	try {
		const season = await upsertSeason(ApiMeta.SEASON, ApiMeta.LEAGUE_ID);

		// Teams -> Clubs
		const teams = await getTeams();
		console.log(`Fetched ${teams.length} teams`);
		for (const t of teams) {
			const team = t.team;
			console.log(`Processing team: ${team.name}`);
			const colors = getColor(team.name);
			await prisma.club.upsert({
				where: { apiId: team.id },
				update: {
					name: team.name,
					shortName: team.code ?? team.name.slice(0, 3).toUpperCase(),
					logoUrl: team.logo ?? undefined,
					hex: colors.hex,
					secondary: colors.secondary
				},
				create: {
					apiId: team.id,
					name: team.name,
					shortName: team.code ?? team.name.slice(0, 3).toUpperCase(),
					logoUrl: team.logo ?? undefined,
					hex: colors.hex,
					secondary: colors.secondary
				}
			});
		}

		// Players
		for (const t of teams) {
			const teamId = t.team.id;
			const players = await getPlayersByTeam(teamId);
			console.log(`Fetched ${players.length} players for team ${teamId}`);
			for (const p of players) {
				const stat = p.statistics[0];
				if (!stat) continue;
				const pos = stat.games.position;
				if (!pos) continue;
				console.log(`Player ${p.player.name} pos: ${pos}`);
				const club = await prisma.club.findUnique({ where: { apiId: stat.team.id } });
				if (!club) continue;
				let position = "FWD";
				if (pos === "Goalkeeper" || pos === "G") position = "GK";
				else if (pos === "Defender" || pos === "D") position = "DEF";
				else if (pos === "Midfielder" || pos === "M") position = "MID";
				else if (pos === "Attacker" || pos === "F") position = "FWD";

				await prisma.player.upsert({
					where: { apiId: p.player.id },
					update: {
						name: p.player.name,
						position: position as any,
						clubId: club.id
					},
					create: {
						apiId: p.player.id,
						name: p.player.name,
						position: position as any,
						clubId: club.id
					}
				});
			}
			// Sleep 6s to avoid rate limit (10 req/min = 1 req every 6s)
			await new Promise((r) => setTimeout(r, 6500));
		}

		// Fixtures by round (iterate some initial rounds)
		for (let roundIdx = 1; roundIdx <= 6; roundIdx++) {
			const roundName = `Regular Season - ${roundIdx}`;
			const fixtures = await getFixturesByRound(roundName);
			if (fixtures.length === 0) continue;
			// Determine GW kickoff (min date)
			const kickoff = fixtures
				.map((f) => new Date(f.fixture.date))
				.sort((a, b) => a.getTime() - b.getTime())[0];
			await ensureGameweek(season.id, roundIdx, kickoff);

			for (const f of fixtures) {
				const homeClub = await prisma.club.findUnique({ where: { apiId: f.teams.home.id } });
				const awayClub = await prisma.club.findUnique({ where: { apiId: f.teams.away.id } });
				const idx = extractRoundIndex(f.league.round) ?? roundIdx;
				const gw = await prisma.gameweek.findFirst({
					where: { seasonId: season.id, index: idx }
				});
				await prisma.fixture.upsert({
					where: { apiId: f.fixture.id },
					update: {
						seasonId: season.id,
						gameweekId: gw?.id,
						homeClubId: homeClub?.id || "",
						awayClubId: awayClub?.id || "",
						kickOffAt: new Date(f.fixture.date),
						status: f.fixture.status.long
					},
					create: {
						apiId: f.fixture.id,
						seasonId: season.id,
						gameweekId: gw?.id || null,
						homeClubId: homeClub?.id || "",
						awayClubId: awayClub?.id || "",
						kickOffAt: new Date(f.fixture.date),
						status: f.fixture.status.long
					}
				});
			}
		}

		return NextResponse.json({ ok: true });
	} catch (e) {
		console.error(e);
		return NextResponse.json({ error: "Bootstrap failed" }, { status: 500 });
	}
}


