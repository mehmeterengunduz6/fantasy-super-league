import { PrismaClient, Position } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
	// Seed Season and an initial Gameweek shell (admin will update dates)
	const seasonYear = parseInt(process.env.SEASON_YEAR || "2025", 10);
	const leagueId = parseInt(process.env.LEAGUE_ID || "203", 10);

	let season = await prisma.season.findFirst({ where: { year: seasonYear, leagueId } });
	if (!season) {
		season = await prisma.season.create({
			data: {
				year: seasonYear,
				leagueId
			}
		});
	}

	// Minimal sanity: ensure GW1 exists (admin sync will fill details)
	const gw1 = await prisma.gameweek.upsert({
		where: { id: season.id + "_gw1" },
		update: {},
		create: {
			id: season.id + "_gw1",
			seasonId: season.id,
			index: 1,
			name: "GW1",
			startAt: new Date(),
			deadlineAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
		}
	});

	console.log("Seeded season:", season.year, "GW:", gw1.name);
}

main()
	.catch((e) => {
		console.error(e);
		process.exit(1);
	})
	.finally(async () => {
		await prisma.$disconnect();
	});


