/** @type {import('next').NextConfig} */
const nextConfig = {
	experimental: {
		typedRoutes: true
	},
	images: {
		remotePatterns: [
			{ protocol: "https", hostname: "**.apifootball.com" },
			{ protocol: "https", hostname: "**.rapidapi.com" },
			{ protocol: "https", hostname: "**" }
		]
	}
};

export default nextConfig;

