import { prisma } from "@/src/lib/db";

export async function getEditableGameweek() {
	const now = new Date();
	// Earliest gameweek whose deadline is in the future
	const gw = await prisma.gameweek.findFirst({
		where: { deadlineAt: { gt: now } },
		orderBy: { deadlineAt: "asc" }
	});
	return gw;
}

export async function ensureBeforeDeadline(): Promise<{ ok: true; gwId: string } | { ok: false; error: string }> {
	const gw = await getEditableGameweek();
	if (!gw) return { ok: false, error: "Deadline passed" };
	const now = new Date();
	if (now >= gw.deadlineAt) return { ok: false, error: "Deadline passed" };
	return { ok: true, gwId: gw.id };
}


