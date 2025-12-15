type HttpMethod = "GET";

const API_BASE = `https://${process.env.APIFOOTBALL_HOST ?? "v3.football.api-sports.io"}`;
const LEAGUE_ID = parseInt(process.env.LEAGUE_ID || "203", 10);
const SEASON = parseInt(process.env.SEASON_YEAR || "2025", 10);

async function apiFetch<T>(path: string, params?: Record<string, string | number>): Promise<T> {
	const url = new URL(API_BASE + path);
	if (params) {
		for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
	}
	console.log(`Fetching: ${url.toString()}`);
	const res = await fetch(url, {
		method: "GET",
		headers: {
			"x-rapidapi-key": process.env.APIFOOTBALL_API_KEY || "",
			"x-rapidapi-host": process.env.APIFOOTBALL_HOST || "v3.football.api-sports.io"
		},
		cache: "no-store"
	});
	if (!res.ok) {
		const text = await res.text().catch(() => "");
		console.error(`API Error ${res.status}: ${text}`);
		throw new Error(`API-Football error ${res.status}: ${text}`);
	}
	const json = (await res.json()) as { response: T; errors?: any };
	if (Array.isArray(json.errors) && json.errors.length > 0) {
		console.error("API Errors:", json.errors);
	} else if (json.errors && Object.keys(json.errors).length > 0) {
		console.error("API Errors:", json.errors);
	}
	return json.response;
}

export type ApiTeam = {
	team: { id: number; name: string; code: string | null; logo: string | null };
};

export async function getTeams(): Promise<ApiTeam[]> {
	return apiFetch<ApiTeam[]>("/teams", { league: LEAGUE_ID, season: SEASON });
}

export type ApiPlayer = {
	player: { id: number; name: string };
	statistics: Array<{ team: { id: number }; games: { position: "G" | "D" | "M" | "F" } }>;
};

export async function getPlayersByTeam(teamId: number): Promise<ApiPlayer[]> {
	return apiFetch<ApiPlayer[]>("/players", {
		league: LEAGUE_ID,
		season: SEASON,
		team: teamId,
		page: 1
	});
}

export type ApiFixture = {
	fixture: { id: number; date: string; status: { long: string; short: string } };
	league: { round: string };
	teams: { home: { id: number }; away: { id: number } };
};

export async function getFixturesByRound(round: string): Promise<ApiFixture[]> {
	return apiFetch<ApiFixture[]>("/fixtures", {
		league: LEAGUE_ID,
		season: SEASON,
		round
	});
}

export async function getFixturesByDate(dateISO: string): Promise<ApiFixture[]> {
	return apiFetch<ApiFixture[]>("/fixtures", {
		league: LEAGUE_ID,
		season: SEASON,
		date: dateISO.slice(0, 10)
	});
}

export type ApiLineup = {
	team: { id: number };
	startXI: Array<{ player: { id: number; name: string } }>;
	substitutes: Array<{ player: { id: number; name: string } }>;
};

export async function getLineups(fixtureId: number): Promise<ApiLineup[]> {
	return apiFetch<ApiLineup[]>("/fixtures/lineups", { fixture: fixtureId });
}

export type ApiPlayerStat = {
	player: { id: number; name: string };
	statistics: Array<{
		games: { minutes: number; position: "G" | "D" | "M" | "F" | null };
		goals: { total: number; assists: number; conceded: number | null; saves: number | null };
		cards: { yellow: number; red: number };
		penalty: { saved: number; missed: number; scored: number };
		team: { id: number };
	}>;
};

export async function getFixturePlayerStats(fixtureId: number): Promise<ApiPlayerStat[]> {
	return apiFetch<ApiPlayerStat[]>("/fixtures/players", { fixture: fixtureId });
}

export const ApiMeta = { LEAGUE_ID, SEASON };


