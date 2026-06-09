import Link from "next/link";

export default function AuthIndex() {
	return (
		<main>
			<h1 style={{ fontFamily: "Arial, sans-serif", color: "rgba(0, 128, 255, 1)" }}>eren</h1>
			<p>Sign in or create a new account.</p>
			<p>
				<Link href="/auth/signin">Sign in</Link> · <Link href="/auth/signup">Sign up</Link>
			</p>
		</main>
	);
}
