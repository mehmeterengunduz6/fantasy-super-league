/* eslint-disable @next/next/no-async-client-component */
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SignUpPage() {
	const router = useRouter();
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);

	async function onSubmit(e: React.FormEvent) {
		e.preventDefault();
		setLoading(true);
		setError(null);
		const res = await fetch("/api/auth/signup", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ email, password })
		});
		setLoading(false);
		if (!res.ok) {
			const j = await res.json().catch(() => ({}));
			setError(j.error || "Could not sign up");
			return;
		}
		router.push("/auth/signin");
	}

	return (
		<main>
			<h1>Sign up</h1>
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
						minLength={6}
						required
					/>
				</div>
				<div style={{ marginTop: 12 }}>
					<button disabled={loading} type="submit">
						{loading ? "Creating..." : "Create account"}
					</button>
				</div>
				{error && <p style={{ color: "#ff6b6b" }}>{error}</p>}
			</form>
		</main>
	);
}


