import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/db";

export async function GET(req: Request) {
	const { searchParams } = new URL(req.url);
	const gw = searchParams.get("gw");
	if (!gw) return NextResponse.json({ error: "Missing gw" }, { status: 400 });
	const season = await prisma.season.findFirst({ orderBy: { year: "desc" } });
	const gwRec = await prisma.gameweek.findFirst({
		where: { seasonId: season?.id, index: parseInt(gw, 10) }
	});
	if (!gwRec) return NextResponse.json({ fixtures: [] });
	const fixtures = await prisma.fixture.findMany({
		where: { gameweekId: gwRec.id },
		include: { homeClub: true, awayClub: true },
		orderBy: { kickOffAt: "asc" }
	});
	return NextResponse.json(
		fixtures.map((f) => ({
			id: f.id,
			kickOffAt: f.kickOffAt,
			status: f.status,
			home: { id: f.homeClubId, name: f.homeClub.name },
			away: { id: f.awayClubId, name: f.awayClub.name }
		}))
	);
}


