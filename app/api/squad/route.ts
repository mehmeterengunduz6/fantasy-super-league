import { NextResponse } from "next/server";
import { auth } from "@/src/lib/auth";
import { prisma } from "@/src/lib/db";
import { validateSquad } from "@/src/domain/validation";
import { ensureBeforeDeadline } from "@/src/lib/deadline";

export async function POST(req: Request) {
	const session = await auth();
	if (!session?.user?.id) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}
	const deadline = await ensureBeforeDeadline();
	if (!deadline.ok) return NextResponse.json({ error: deadline.error }, { status: 400 });
	const userId = session.user.id as string;
	const body = await req.json();
	const season = await prisma.season.findFirst({ orderBy: { year: "desc" } });
	if (!season) return NextResponse.json({ error: "No season" }, { status: 400 });

	const selection: Array<{ playerId: string }> = body.selection ?? [];
	if (!Array.isArray(selection) || selection.length !== 15) {
		return NextResponse.json({ error: "Expected 15 players" }, { status: 400 });
	}
	const players = await prisma.player.findMany({
		where: { id: { in: selection.map((s: any) => s.playerId) } },
		include: {
			prices: {
				where: { gameweek: { seasonId: season.id, index: 1 } },
				take: 1
			}
		}
	});
	if (players.length !== 15) {
		return NextResponse.json({ error: "Invalid players" }, { status: 400 });
	}
	const validated = validateSquad(
		players.map((p) => ({
			playerId: p.id,
			position: p.position as any,
			price: Number(p.prices[0]?.price ?? 0)
		}))
	);
	if (!validated.ok) return NextResponse.json({ error: validated.error }, { status: 400 });

	let team = await prisma.fantasyTeam.findFirst({ where: { userId } });
	if (!team) {
		team = await prisma.fantasyTeam.create({
			data: { userId, name: "My Team" }
		});
	}

	let squad = await prisma.squad.findFirst({ where: { fantasyTeamId: team.id, seasonId: season.id } });
	if (!squad) {
		squad = await prisma.squad.create({
			data: { fantasyTeamId: team.id, seasonId: season.id }
		});
	} else {
		await prisma.squadPlayer.deleteMany({ where: { squadId: squad.id } });
	}

	// Insert players with slots 1..15
	for (let i = 0; i < players.length; i++) {
		await prisma.squadPlayer.create({
			data: {
				squadId: squad.id,
				playerId: players[i].id,
				slot: i + 1
			}
		});
	}

	// Update bank: initial budget - total price
	const total = players.reduce((acc, p) => acc + Number(p.prices[0]?.price ?? 0), 0);
	await prisma.fantasyTeam.update({
		where: { id: team.id },
		data: { bank: (100.0 - total) as any }
	});

	return NextResponse.json({ ok: true, fantasyTeamId: team.id, squadId: squad.id, remainingBank: 100.0 - total });
}


