import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { prisma } from "@/src/lib/db";
import { verifyPassword } from "@/src/lib/hash";
import { z } from "zod";

const credentialsSchema = z.object({
	email: z.string().email(),
	password: z.string().min(6)
});

export const { handlers, auth, signIn, signOut } = NextAuth({
	providers: [
		Credentials({
			name: "Credentials",
			credentials: {
				email: { label: "Email", type: "email" },
				password: { label: "Password", type: "password" }
			},
			async authorize(raw) {
				const parsed = credentialsSchema.safeParse(raw);
				if (!parsed.success) {
					console.warn("Auth validation failed:", parsed.error);
					return null;
				}
				const { email, password } = parsed.data;
				const user = await prisma.user.findUnique({ where: { email } });
				if (!user) {
					console.warn("User not found:", email);
					return null;
				}
				const ok = await verifyPassword(password, user.passwordHash);
				if (!ok) {
					console.warn("Password mismatch for:", email);
					return null;
				}
				return { id: user.id, email: user.email };
			}
		})
	],
	session: { strategy: "jwt" },
	secret: process.env.NEXTAUTH_SECRET
});


