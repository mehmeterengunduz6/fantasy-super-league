import { NextResponse } from "next/server";
import { auth } from "@/src/lib/auth";
import { prisma } from "@/src/lib/db";

export async function GET(req: Request) {
	const session = await auth();
	if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	const userId = session.user.id as string;
	const { searchParams } = new URL(req.url);
	const gwParam = searchParams.get("gw");

	const team = await prisma.fantasyTeam.findFirst({ where: { userId } });
	if (!team) return NextResponse.json({ error: "No team" }, { status: 400 });

	let gwId: string | undefined;
	if (gwParam) {
		const season = await prisma.season.findFirst({ orderBy: { year: "desc" } });
		const gw = await prisma.gameweek.findFirst({
			where: { seasonId: season?.id, index: parseInt(gwParam, 10) }
		});
		gwId = gw?.id;
	}

	const teamPoints = await prisma.teamPoints.findMany({
		where: { fantasyTeamId: team.id, ...(gwId ? { gameweekId: gwId } : {}) },
		include: { gameweek: true },
		orderBy: [{ gameweek: { index: "asc" } }]
	});

	const seasonTotal = teamPoints.reduce((acc, tp) => acc + tp.points, 0);
	return NextResponse.json({
		seasonTotal,
		gameweeks: teamPoints.map((tp) => ({
			gw: tp.gameweek.index,
			points: tp.points
		}))
	});
}


