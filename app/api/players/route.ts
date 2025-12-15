import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/db";
import { Prisma } from "@prisma/client";

export async function GET(req: Request) {
	const { searchParams } = new URL(req.url);
	const club = searchParams.get("club");
	const position = searchParams.get("position");
	const q = searchParams.get("q");
	const gw = searchParams.get("gw");

	const where: Prisma.PlayerWhereInput = {};
	if (club) {
		const clubRec = await prisma.club.findFirst({
			where: { OR: [{ id: club }, { apiId: parseInt(club, 10) || -1 }] }
		});
		if (clubRec) where.clubId = clubRec.id;
	}
	if (position) where.position = position as any;
	if (q) where.name = { contains: q, mode: "insensitive" };

	const players = await prisma.player.findMany({
		where,
		include: {
			club: true,
			prices: gw
				? {
						where: { gameweekId: gw },
						orderBy: { gameweekId: "desc" },
						take: 1
				  }
				: { orderBy: { gameweekId: "asc" }, take: 1 }
		},
		take: 200
	});

	return NextResponse.json(
		players.map((p) => ({
			id: p.id,
			name: p.name,
			position: p.position,
			clubId: p.clubId,
			clubHex: p.club?.hex ?? null,
			price: p.prices[0]?.price ?? null
		}))
	);
}


