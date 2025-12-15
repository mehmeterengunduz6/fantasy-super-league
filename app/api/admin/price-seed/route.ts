import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/db";

function defaultPriceForPosition(pos: "GK" | "DEF" | "MID" | "FWD") {
	switch (pos) {
		case "GK":
			return 4.5;
		case "DEF":
			return 4.5;
		case "MID":
			return 6.0;
		case "FWD":
			return 7.0;
	}
}

export async function POST() {
	try {
		const season = await prisma.season.findFirst({ orderBy: { year: "desc" } });
		if (!season) return NextResponse.json({ error: "No season" }, { status: 400 });
		const gw1 = await prisma.gameweek.findFirst({
			where: { seasonId: season.id, index: 1 }
		});
		if (!gw1) return NextResponse.json({ error: "No GW1" }, { status: 400 });

		const players = await prisma.player.findMany();
		let count = 0;
		for (const p of players) {
			const existing = await prisma.playerPrice.findFirst({
				where: { playerId: p.id, gameweekId: gw1.id }
			});
			if (existing) continue;
			await prisma.playerPrice.create({
				data: {
					playerId: p.id,
					gameweekId: gw1.id,
					price: defaultPriceForPosition(p.position as any) as any
				}
			});
			count++;
		}
		return NextResponse.json({ ok: true, count });
	} catch (e) {
		console.error(e);
		return NextResponse.json({ error: "Seeding failed" }, { status: 500 });
	}
}


