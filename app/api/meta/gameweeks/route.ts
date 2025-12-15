import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/db";

export async function GET() {
	const gws = await prisma.gameweek.findMany({
		orderBy: { index: "asc" },
		select: { id: true, index: true, name: true, startAt: true, deadlineAt: true, status: true }
	});
	return NextResponse.json(gws);
}


