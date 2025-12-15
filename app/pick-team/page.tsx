"use client";

import { useEffect, useMemo, useState } from "react";

type UiPlayer = {
	id: string;
	name: string;
	position: "GK" | "DEF" | "MID" | "FWD";
	price: number | null;
	clubId?: string;
	clubHex?: string | null;
};

const QUOTAS = { GK: 2, DEF: 5, MID: 5, FWD: 3 };
const TOTAL_SLOTS = 15;
const BUDGET = 100.0;

const POS_NAMES = {
	GK: "Goalkeepers",
	DEF: "Defenders",
	MID: "Midfielders",
	FWD: "Forwards"
};

export default function PickTeamPage() {
	const [players, setPlayers] = useState<UiPlayer[]>([]);
	const [search, setSearch] = useState("");
	const [selected, setSelected] = useState<UiPlayer[]>([]);
	const [saving, setSaving] = useState(false);
	const [message, setMessage] = useState<string | null>(null);
	const [viewPos, setViewPos] = useState<"ALL" | "GK" | "DEF" | "MID" | "FWD">("ALL");

	useEffect(() => {
		fetch("/api/players")
			.then((r) => r.json())
			.then((j) => setPlayers(j));
	}, []);

	// Group selected players by position
	const squad = useMemo(() => {
		const gks = selected.filter((p) => p.position === "GK");
		const defs = selected.filter((p) => p.position === "DEF");
		const mids = selected.filter((p) => p.position === "MID");
		const fwds = selected.filter((p) => p.position === "FWD");
		return { GK: gks, DEF: defs, MID: mids, FWD: fwds };
	}, [selected]);

	const counts = useMemo(() => {
		return {
			GK: squad.GK.length,
			DEF: squad.DEF.length,
			MID: squad.MID.length,
			FWD: squad.FWD.length
		};
	}, [squad]);

	const budgetUsed = useMemo(
		() => selected.reduce((acc, p) => acc + Number(p.price ?? 0), 0),
		[selected]
	);

	function canAdd(p: UiPlayer) {
		if (selected.find((s) => s.id === p.id)) return false;
		if (selected.length >= TOTAL_SLOTS) return false;
		if (counts[p.position] >= QUOTAS[p.position]) return false;
		return true;
	}

	function add(p: UiPlayer) {
		if (!canAdd(p)) return;
		setSelected((s) => [...s, p]);
	}

	function remove(p: UiPlayer) {
		setSelected((s) => s.filter((x) => x.id !== p.id));
	}

	async function saveSquad() {
		if (selected.length !== TOTAL_SLOTS) {
			setMessage("Select exactly 15 players");
			return;
		}
		setSaving(true);
		setMessage(null);

		const res = await fetch("/api/squad", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ selection: selected.map((s) => ({ playerId: s.id })) })
		});
		setSaving(false);
		if (!res.ok) {
			const j = await res.json().catch(() => ({}));
			setMessage(j.error || "Failed to save squad");
			return;
		}
		setMessage("Squad saved successfully!");
	}

	// Filter and Group logic
	const groupedPlayers = useMemo(() => {
		const filtered = players.filter((p) =>
			p.name.toLowerCase().includes(search.toLowerCase().trim())
		);
		const groups = {
			GK: filtered.filter((p) => p.position === "GK"),
			DEF: filtered.filter((p) => p.position === "DEF"),
			MID: filtered.filter((p) => p.position === "MID"),
			FWD: filtered.filter((p) => p.position === "FWD")
		};
		return groups;
	}, [players, search]);

	const visibleGroups =
		viewPos === "ALL" ? (["GK", "DEF", "MID", "FWD"] as const) : ([viewPos] as const);

	// Helper to render a row of slots on the pitch
	const renderRow = (pos: "GK" | "DEF" | "MID" | "FWD", count: number) => {
		const current = squad[pos];
		const slots = Array(count).fill(null);
		return (
			<div style={{ display: "flex", justifyContent: "center", gap: 10, marginBottom: 10 }}>
				{slots.map((_, i) => {
					const player = current[i];
					return (
						<PlayerCard
							key={`${pos}-${i}`}
							player={player}
							position={pos}
							onRemove={() => player && remove(player)}
						/>
					);
				})}
			</div>
		);
	};

	return (
		<main style={{ maxWidth: 1400, margin: "0 auto", color: "#fff" }}>
			{/* Top Bar */}
			<div
				style={{
					background: "#37003c",
					padding: "16px 24px",
					borderRadius: "8px 8px 0 0",
					display: "flex",
					justifyContent: "space-between",
					alignItems: "center",
					flexWrap: "wrap",
					gap: 16
				}}
			>
				<div>
					<h1 style={{ margin: 0, fontSize: 24 }}>Fantasy Squad</h1>
					<span style={{ fontSize: 12, opacity: 0.8 }}>Gameweek 1</span>
				</div>
				<div style={{ display: "flex", gap: 32, alignItems: "center" }}>
					<div style={{ textAlign: "center" }}>
						<div
							style={{
								background: selected.length === 15 ? "#00ff87" : "#eee",
								color: selected.length === 15 ? "#37003c" : "#37003c",
								padding: "2px 8px",
								borderRadius: 4,
								fontWeight: "bold"
							}}
						>
							{selected.length} / 15
						</div>
						<div style={{ fontSize: 11, marginTop: 2 }}>Selected</div>
					</div>
					<div style={{ textAlign: "center" }}>
						<div style={{ fontWeight: "bold", color: "#00ff87" }}>
							£{(BUDGET - budgetUsed).toFixed(1)}m
						</div>
						<div style={{ fontSize: 11, marginTop: 2 }}>Remaining</div>
					</div>
					<button
						disabled={saving}
						onClick={saveSquad}
						style={{
							background: selected.length === 15 ? "#00ff87" : "#555",
							color: "#37003c",
							border: "none",
							padding: "10px 24px",
							borderRadius: 4,
							fontWeight: "bold",
							cursor: selected.length === 15 ? "pointer" : "not-allowed",
							opacity: saving ? 0.7 : 1
						}}
					>
						{saving ? "Saving..." : "Save Team"}
					</button>
				</div>
			</div>

			{message && (
				<div
					style={{
						padding: 12,
						background: message.includes("Success") ? "#00ff87" : "#ff3333",
						color: "#37003c",
						fontWeight: "bold",
						textAlign: "center"
					}}
				>
					{message}
				</div>
			)}

			<div style={{ display: "flex", flexWrap: "wrap", background: "#222" }}>
				{/* LEFT COLUMN: PLAYER LIST */}
				<div
					style={{
						flex: 2,
						minWidth: 350,
						padding: 16,
						borderRight: "1px solid #444",
						background: "#1a1a1a"
					}}
				>
					<div style={{ marginBottom: 16 }}>
						<input
							placeholder="Search by name..."
							value={search}
							onChange={(e) => setSearch(e.target.value)}
							style={{
								width: "100%",
								padding: 12,
								borderRadius: 4,
								border: "1px solid #444",
								background: "#333",
								color: "#fff",
								fontSize: 16
							}}
						/>
					</div>

					{/* Filter Tabs */}
					<div style={{ display: "flex", gap: 4, marginBottom: 16 }}>
						{(["ALL", "GK", "DEF", "MID", "FWD"] as const).map((pos) => (
							<button
								key={pos}
								onClick={() => setViewPos(pos)}
								style={{
									flex: 1,
									padding: "8px 0",
									background: viewPos === pos ? "#37003c" : "#333",
									color: viewPos === pos ? "#fff" : "#aaa",
									border: "none",
									borderRadius: 4,
									cursor: "pointer",
									fontSize: 13,
									fontWeight: "bold"
								}}
							>
								{pos}
							</button>
						))}
					</div>

					{/* Header */}
					<div
						style={{
							display: "grid",
							gridTemplateColumns: "30px 1fr 40px 60px 40px",
							padding: "8px 0",
							borderBottom: "1px solid #444",
							fontSize: 12,
							color: "#aaa"
						}}
					>
						<div></div>
						<div>Player</div>
						<div>Pos</div>
						<div style={{ textAlign: "center" }}>Price</div>
						<div></div>
					</div>

					{/* List Content (Categorized) */}
					<div style={{ maxHeight: "calc(100vh - 250px)", overflowY: "auto" }}>
						{visibleGroups.map((pos) => {
							const group = groupedPlayers[pos];
							if (group.length === 0) return null;
							return (
								<div key={pos}>
									{/* Section Header */}
									<div
										style={{
											padding: "12px 8px",
											background: "#222",
											color: "#fff",
											fontWeight: "bold",
											fontSize: 14,
											borderBottom: "1px solid #333"
										}}
									>
										{POS_NAMES[pos]}
									</div>
									{group.slice(0, 50).map((p) => {
										const disabled = !canAdd(p);
										return (
											<div
												key={p.id}
												style={{
													display: "grid",
													gridTemplateColumns: "30px 1fr 40px 60px 40px",
													padding: "12px 0",
													borderBottom: "1px solid #333",
													alignItems: "center",
													fontSize: 14,
													opacity: disabled ? 0.5 : 1
												}}
											>
												<div>
													<div
														style={{
															width: 16,
															height: 16,
															borderRadius: "50%",
															background: "#555",
															color: "#fff",
															textAlign: "center",
															lineHeight: "16px",
															fontSize: 10
														}}
													>
														i
													</div>
												</div>
												<div style={{ fontWeight: "bold" }}>{p.name}</div>
												<div style={{ fontSize: 11, color: "#aaa" }}>{p.position}</div>
												<div style={{ textAlign: "center" }}>
													£{Number(p.price).toFixed(1)}
												</div>
												<div style={{ textAlign: "center" }}>
													<button
														disabled={disabled}
														onClick={() => add(p)}
														style={{
															background: "transparent",
															color: disabled ? "#555" : "#00ff87",
															border: `1px solid ${
																disabled ? "#555" : "#00ff87"
															}`,
															width: 24,
															height: 24,
															borderRadius: "50%",
															cursor: disabled ? "default" : "pointer",
															display: "flex",
															alignItems: "center",
															justifyContent: "center",
															padding: 0
														}}
													>
														+
													</button>
												</div>
											</div>
										);
									})}
								</div>
							);
						})}
					</div>
				</div>

				{/* RIGHT COLUMN: PITCH */}
				<div
					style={{
						flex: 3,
						minWidth: 400,
						padding: 20,
						background:
							"linear-gradient(to bottom, #2d5016 0%, #2d5016 50%, #4a7c2a 50%, #4a7c2a 100%)",
						position: "relative"
					}}
				>
					{/* Pitch Lines */}
					<div
						style={{
							position: "absolute",
							top: 20,
							bottom: 20,
							left: 20,
							right: 20,
							border: "2px solid rgba(255,255,255,0.2)",
							borderRadius: 16,
							pointerEvents: "none"
						}}
					/>
					<div
						style={{
							position: "absolute",
							top: "50%",
							left: 20,
							right: 20,
							height: 2,
							background: "rgba(255,255,255,0.2)",
							pointerEvents: "none"
						}}
					/>
					<div
						style={{
							position: "absolute",
							top: "50%",
							left: "50%",
							width: 80,
							height: 80,
							borderRadius: "50%",
							border: "2px solid rgba(255,255,255,0.2)",
							transform: "translate(-50%, -50%)",
							pointerEvents: "none"
						}}
					/>

					{/* Squad Layout (Rows) */}
					<div style={{ position: "relative", zIndex: 2, paddingTop: 20 }}>
						{renderRow("GK", 2)}
						{renderRow("DEF", 5)}
						{renderRow("MID", 5)}
						{renderRow("FWD", 3)}
					</div>
				</div>
			</div>
		</main>
	);
}

function PlayerCard({
	player,
	position,
	onRemove
}: {
	player?: UiPlayer;
	position: string;
	onRemove?: () => void;
}) {
	return (
		<div
			style={{
				width: 100,
				height: 120,
				display: "flex",
				flexDirection: "column",
				alignItems: "center",
				position: "relative"
			}}
		>
			<div style={{ position: "relative", cursor: player ? "pointer" : "default" }}>
				{player && (
					<button
						onClick={onRemove}
						style={{
							position: "absolute",
							top: -4,
							left: -8,
							background: "#37003c",
							color: "#fff",
							border: "1px solid #fff",
							borderRadius: "50%",
							width: 20,
							height: 20,
							fontSize: 14,
							display: "flex",
							alignItems: "center",
							justifyContent: "center",
							cursor: "pointer",
							zIndex: 10
						}}
					>
						×
					</button>
				)}

				<div
					style={{
						width: 48,
						height: 56,
						background: player ? (player.clubHex ?? "#e00") : "rgba(255,255,255,0.1)",
						borderRadius: "8px 8px 0 0",
						margin: "0 auto",
						border: "2px solid rgba(255,255,255,0.3)",
						display: "flex",
						alignItems: "center",
						justifyContent: "center"
					}}
				>
					{!player && (
						<span style={{ fontSize: 10, color: "rgba(255,255,255,0.5)", fontWeight: "bold" }}>
							{position}
						</span>
					)}
				</div>
			</div>

			<div
				style={{
					background: player ? "#37003c" : "rgba(0,0,0,0.3)",
					color: "#fff",
					marginTop: 4,
					borderRadius: 4,
					width: "100%",
					textAlign: "center",
					padding: "4px 0"
				}}
			>
				<div
					style={{
						fontSize: 12,
						fontWeight: "bold",
						whiteSpace: "nowrap",
						overflow: "hidden",
						textOverflow: "ellipsis",
						padding: "0 4px"
					}}
				>
					{player ? player.name.split(" ").slice(-1)[0] : "—"}
				</div>
				<div style={{ fontSize: 11, color: "#00ff87" }}>
					{player ? `£${Number(player.price).toFixed(1)}` : `£0.0`}
				</div>
			</div>
		</div>
	);
}
