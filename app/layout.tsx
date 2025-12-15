import "./globals.css";
import type { ReactNode } from "react";
import { Inter } from "next/font/google";

const inter = Inter({ subsets: ["latin"] });

export const metadata = {
	title: "Fantasy Süper Lig (Lite)",
	description: "Build your squad and score points each gameweek."
};

export default function RootLayout({ children }: { children: ReactNode }) {
	return (
		<html lang="en">
			<body className={inter.className}>
				<div className="container">{children}</div>
			</body>
		</html>
	);
}


