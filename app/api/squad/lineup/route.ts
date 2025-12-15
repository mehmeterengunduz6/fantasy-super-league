import { NextResponse } from "next/server";
import { auth } from "@/src/lib/auth";
import { prisma } from "@/src/lib/db";
import { validateFormation } from "@/src/domain/formation";
import { ensureBeforeDeadline } from "@/src/lib/deadline";

export async function POST(req: Request) {
	const session = await auth();
	if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	const deadline = await ensureBeforeDeadline();
	if (!deadline.ok) return NextResponse.json({ error: deadline.error }, { status: 400 });
	const userId = session.user.id as string;
	const { starters, captainId } = await req.json();
	if (!Array.isArray(starters) || starters.length !== 11) {
		return NextResponse.json({ error: "Starters must be 11" }, { status: 400 });
	}
	if (!captainId) return NextResponse.json({ error: "Captain required" }, { status: 400 });

	const team = await prisma.fantasyTeam.findFirst({ where: { userId } });
	if (!team) return NextResponse.json({ error: "No team" }, { status: 400 });
	const squad = await prisma.squad.findFirst({ where: { fantasyTeamId: team.id } });
	if (!squad) return NextResponse.json({ error: "No squad" }, { status: 400 });

	const squadPlayers = await prisma.squadPlayer.findMany({
		where: { squadId: squad.id },
		include: { player: true }
	});
	const ids = new Set(squadPlayers.map((sp) => sp.playerId));
	for (const id of starters) {
		if (!ids.has(id)) return NextResponse.json({ error: "Invalid starter" }, { status: 400 });
	}
	if (!ids.has(captainId)) return NextResponse.json({ error: "Invalid captain" }, { status: 400 });

	// Formation validation
	const starterPositions = squadPlayers
		.filter((sp) => starters.includes(sp.playerId))
		.map((sp) => sp.player.position);
	if (!validateFormation(starterPositions as any)) {
		return NextResponse.json({ error: "Invalid formation" }, { status: 400 });
	}

	// Reset flags
	await prisma.squadPlayer.updateMany({ where: { squadId: squad.id }, data: { isStarter: false, isCaptain: false } });

	// Apply starters and captain
	await prisma.squadPlayer.updateMany({ where: { squadId: squad.id, playerId: { in: starters } }, data: { isStarter: true } });
	await prisma.squadPlayer.updateMany({ where: { squadId: squad.id, playerId: captainId }, data: { isCaptain: true } });

	return NextResponse.json({ ok: true });
}


