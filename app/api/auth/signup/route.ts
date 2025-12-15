import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/db";
import { hashPassword } from "@/src/lib/hash";

export async function POST(req: Request) {
	try {
		const { email, password } = await req.json();
		if (!email || !password || typeof email !== "string" || typeof password !== "string") {
			return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
		}
		if (password.length < 6) {
			return NextResponse.json({ error: "Password must be at least 6 characters" }, { status: 400 });
		}
		const existing = await prisma.user.findUnique({ where: { email } });
		if (existing) {
			return NextResponse.json({ error: "Email already in use" }, { status: 409 });
		}
		const passwordHash = await hashPassword(password);
		const user = await prisma.user.create({ data: { email, passwordHash } });
		return NextResponse.json({ id: user.id, email: user.email });
	} catch (e) {
		console.error(e);
		return NextResponse.json({ error: "Internal error" }, { status: 500 });
	}
}


