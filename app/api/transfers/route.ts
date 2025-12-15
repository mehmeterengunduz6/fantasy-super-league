import { NextResponse } from "next/server";
import { auth } from "@/src/lib/auth";
import { prisma } from "@/src/lib/db";
import { SQUAD_QUOTAS } from "@/src/domain/validation";
import { ensureBeforeDeadline } from "@/src/lib/deadline";

export async function POST(req: Request) {
	const session = await auth();
	if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	const deadline = await ensureBeforeDeadline();
	if (!deadline.ok) return NextResponse.json({ error: deadline.error }, { status: 400 });
	const userId = session.user.id as string;

	const { moves } = await req.json();
	if (!Array.isArray(moves) || moves.length === 0) {
		return NextResponse.json({ error: "No moves" }, { status: 400 });
	}

	const team = await prisma.fantasyTeam.findFirst({ where: { userId } });
	if (!team) return NextResponse.json({ error: "No team" }, { status: 400 });
	const seasonRec = await prisma.season.findFirst({ orderBy: { year: "desc" } });
	if (!seasonRec) return NextResponse.json({ error: "No season" }, { status: 400 });

	const squad = await prisma.squad.findFirst({
		where: { fantasyTeamId: team.id, seasonId: seasonRec.id }
	});
	if (!squad) return NextResponse.json({ error: "No squad" }, { status: 400 });

	const squadPlayers = await prisma.squadPlayer.findMany({
		where: { squadId: squad.id },
		include: { player: { include: { prices: { take: 1, orderBy: { gameweekId: "asc" } } } } }
	});
	const currentIds = new Set(squadPlayers.map((sp) => sp.playerId));

	// Validate moves
	const outIds = new Set<string>();
	const inIds = new Set<string>();
	for (const m of moves) {
		if (!currentIds.has(m.outPlayerId)) {
			return NextResponse.json({ error: "Out player not in squad" }, { status: 400 });
		}
		outIds.add(m.outPlayerId);
		inIds.add(m.inPlayerId);
	}
	// Build new squad list
	const remaining = squadPlayers.filter((sp) => !outIds.has(sp.playerId));
	const incomingPlayers = await prisma.player.findMany({
		where: { id: { in: Array.from(inIds) } },
		include: { prices: { take: 1, orderBy: { gameweekId: "asc" } } }
	});
	if (remaining.length + incomingPlayers.length !== 15) {
		return NextResponse.json({ error: "Squad size mismatch" }, { status: 400 });
	}
	// Enforce quotas
	const counts = { GK: 0, DEF: 0, MID: 0, FWD: 0 } as Record<"GK" | "DEF" | "MID" | "FWD", number>;
	for (const sp of remaining) counts[sp.player.position as any]++;
	for (const p of incomingPlayers) counts[p.position as any]++;
	for (const [pos, quota] of Object.entries(SQUAD_QUOTAS) as [keyof typeof SQUAD_QUOTAS, number][]) {
		if (counts[pos] !== quota) {
			return NextResponse.json({ error: `Invalid ${pos} count` }, { status: 400 });
		}
	}

	// Budget check: bank + sum(out prices) - sum(in prices) >= 0
	const priceOf = (priceArr: any[]) => Number(priceArr?.[0]?.price ?? 0);
	const outSum = squadPlayers
		.filter((sp) => outIds.has(sp.playerId))
		.reduce((acc, sp) => acc + priceOf(sp.player.prices), 0);
	const inSum = incomingPlayers.reduce((acc, p) => acc + priceOf(p.prices as any), 0);
	const newBank = Number(team.bank) + outSum - inSum;
	if (newBank < -1e-9) return NextResponse.json({ error: "Insufficient funds" }, { status: 400 });

	// Apply transfers
	for (const m of moves) {
		const sp = squadPlayers.find((x) => x.playerId === m.outPlayerId);
		if (!sp) continue;
		await prisma.squadPlayer.update({
			where: { id: sp.id },
			data: { playerId: m.inPlayerId }
		});
	}
	await prisma.fantasyTeam.update({ where: { id: team.id }, data: { bank: newBank as any } });

	return NextResponse.json({ ok: true, bank: newBank });
}


