/* eslint-disable @next/next/no-async-client-component */
"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";

export default function SignInPage() {
	const router = useRouter();
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);

	async function onSubmit(e: React.FormEvent) {
		e.preventDefault();
		setLoading(true);
		setError(null);
		const res = await signIn("credentials", { email, password, redirect: false });
		setLoading(false);
		if (!res || res.error) {
			setError("Invalid credentials");
			return;
		}
		router.push("/");
	}

	return (
		<main>
			<h1>Sign in</h1>
			<form onSubmit={onSubmit}>
				<div>
					<label>Email</label>
					<br />
					<input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required />
				</div>
				<div>
					<label>Password</label>
					<br />
					<input
						value={password}
						onChange={(e) => setPassword(e.target.value)}
						type="password"
						required
					/>
				</div>
				<div style={{ marginTop: 12 }}>
					<button disabled={loading} type="submit">
						{loading ? "Signing in..." : "Sign in"}
					</button>
				</div>
				{error && <p style={{ color: "#ff6b6b" }}>{error}</p>}
			</form>
		</main>
	);
}


