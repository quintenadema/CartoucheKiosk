import Head from "next/head";
import Image from "next/image";
import { format, setDefaultOptions } from "date-fns";
import { nl } from "date-fns/locale";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import { setHourlyDatabaseRefresh } from "@/lib/database-refresh";
import { useRouter } from "next/router";
import { FieldCard, KioskStage, materializeTodaysTrainings } from "@/components/game-card";
import { SponsorStrip } from "@/components/sponsor-strip";
import { DOME_FIELD_A, DOME_FIELD_B } from "@/data/dome-training-schedule-2026-2027";

setDefaultOptions({ locale: nl });

// A smaller stage than /outdoor (1920x1080) scales the shared cards up, so two
// wide dome columns stay readable on the TV.
const STAGE_WIDTH = 1600;
const STAGE_HEIGHT = 900;
const REFRESH_INTERVAL_MS = 120000;
const CLOCK_INTERVAL_MS = 30000;
const MAX_CARDS_PER_FIELD = 12;

// Games use "Veld A"/"Veld B"; dome trainings use "Dome Veld A"/"Dome Veld B".
// Both contain the alias. Outdoor trainings never do.
const FIELD_B = { name: "Veld B", number: "B", rotation: "vertical", aliases: ["veld b"] };
const FIELD_A = { name: "Veld A", number: "A", rotation: "vertical", aliases: ["veld a"] };
const DOME_TRAINING_FIELDS = new Set([DOME_FIELD_A, DOME_FIELD_B]);

// Preview a busy day on the real screen: /indoor?demo=10 shows 10 fake
// trainings per field, /indoor?demoGames=6 moves 6 real upcoming dome games
// per field onto today. Both start with one in progress.
function buildDemoSessions(countPerField, now) {
	const startMinutes = now.getHours() * 60 + now.getMinutes() - 15;
	const teams = ["D025-1", "H025-4", "H025-2", "D30-1", "Dames 4", "H025-1", "MO14-2", "JO16-1", "Heren 3", "MO18-1", "JO12-3", "Dames 7"];
	const isoDay = now.getDay() === 0 ? 7 : now.getDay();
	const pad = (value) => String(value).padStart(2, "0");
	const toTime = (minutes) => `${pad(Math.floor(minutes / 60) % 24)}:${pad(minutes % 60)}`;

	return [DOME_FIELD_B, DOME_FIELD_A].flatMap((fieldName, fieldIndex) =>
		Array.from({ length: countPerField }, (_, index) => {
			// Keep every session inside today so none drop off at midnight.
			const start = Math.min(startMinutes + index * 50, 23 * 60);
			return {
				id: `demo-${fieldIndex}-${index}`,
				title: teams[(index + fieldIndex * 5) % teams.length],
				dayOfWeek: isoDay,
				startTime: toTime(start),
				endTime: toTime(Math.min(start + 50, 23 * 60 + 59)),
				fieldName,
				fieldArea: index % 4 === 3 ? "A" : "Volledig",
			};
		})
	);
}

function buildDemoGames(games, countPerField, now) {
	const firstStart = now.getTime() - 10 * 60 * 1000;

	return [FIELD_B, FIELD_A].flatMap((field) =>
		games.slice(0, countPerField * 2)
			.filter((_, index) => (index % 2 === 0) === (field === FIELD_B))
			.slice(0, countPerField)
			.map((game, index) => {
				const start = new Date(firstStart + index * 40 * 60 * 1000);
				return {
					...game,
					id: `demo-game-${field.number}-${index}`,
					field: field.name,
					status: "scheduled",
					home_score: index === 0 ? 2 : game.home_score,
					away_score: index === 0 ? 1 : game.away_score,
					datetime: start.toISOString(),
					end_datetime: new Date(start.getTime() + 35 * 60 * 1000).toISOString(),
				};
			})
	);
}

// Dome games are short: 40 minutes on Sunday, 35 minutes otherwise. The shared
// card treats a game as live until end_datetime.
function withDomeEndTime(game) {
	if (game.end_datetime) return game;

	const start = new Date(game.datetime);
	const durationMinutes = start.getDay() === 0 ? 40 : 35;
	return {
		...game,
		end_datetime: new Date(start.getTime() + durationMinutes * 60 * 1000).toISOString(),
	};
}

export default function IndoorGames() {
	const router = useRouter();
	const demoCount = Math.min(Number.parseInt(router.query.demo, 10) || 0, 30);
	const demoGameCount = Math.min(Number.parseInt(router.query.demoGames, 10) || 0, 30);
	const [games, setGames] = useState([]);
	const [sponsors, setSponsors] = useState([]);
	const [trainingSessions, setTrainingSessions] = useState([]);
	const [currentTime, setCurrentTime] = useState(null);

	useEffect(() => {
		const syncGames = async () => {
			try {
				const response = await fetch("/api/games");
				if (!response.ok) throw new Error(`Failed to fetch games: ${response.status}`);

				const data = await response.json();
				setGames(Array.isArray(data?.domeGames) ? data.domeGames.map(withDomeEndTime) : []);
			} catch (error) {
				console.error("Failed to fetch indoor games", error);
				setGames([]);
			}
		};

		syncGames();
		const refreshInterval = window.setInterval(syncGames, REFRESH_INTERVAL_MS);
		return () => window.clearInterval(refreshInterval);
	}, []);

	useEffect(() => {
		let isActive = true;

		const syncTrainingSessions = async () => {
			try {
				const response = await fetch("/api/training-sessions");
				if (!response.ok) throw new Error(`Failed to fetch training sessions: ${response.status}`);

				const data = await response.json();
				if (isActive) {
					const sessions = Array.isArray(data?.sessions) ? data.sessions : [];
					setTrainingSessions(sessions.filter((session) => DOME_TRAINING_FIELDS.has(session.fieldName)));
				}
			} catch {
				// Games stay visible when the training schedule is unavailable.
			}
		};

		syncTrainingSessions();
		const stopRefresh = setHourlyDatabaseRefresh(syncTrainingSessions);

		return () => {
			isActive = false;
			stopRefresh();
		};
	}, []);

	useEffect(() => {
		let isActive = true;

		const syncSponsors = async () => {
			try {
				const response = await fetch("/api/sponsors");
				if (!response.ok) throw new Error(`Failed to fetch sponsors: ${response.status}`);

				const data = await response.json();
				if (isActive) setSponsors(Array.isArray(data?.sponsors) ? data.sponsors : []);
			} catch (error) {
				// Keep the last successful sponsors.
				console.error("Failed to fetch indoor sponsors", error);
			}
		};

		syncSponsors();
		const stopRefresh = setHourlyDatabaseRefresh(syncSponsors);

		return () => {
			isActive = false;
			stopRefresh();
		};
	}, []);

	useEffect(() => {
		const tick = () => setCurrentTime(new Date());
		tick();
		const interval = window.setInterval(tick, CLOCK_INTERVAL_MS);
		return () => window.clearInterval(interval);
	}, []);

	// Without field names from the API, alternate games over both columns.
	const hasFieldAssignments = games.some(
		(game) => typeof game.field === "string" && game.field.trim().length > 0
	);
	const fieldGames = hasFieldAssignments
		? games
		: [...games]
			.sort((left, right) => new Date(left.datetime) - new Date(right.datetime))
			.map((game, index) => ({ ...game, field: index % 2 === 0 ? FIELD_B.name : FIELD_A.name }));
	const now = currentTime ?? new Date();
	const isDemo = demoCount > 0 || demoGameCount > 0;
	const fieldMatches = isDemo
		? [
			...buildDemoGames(games, demoGameCount, now),
			...materializeTodaysTrainings(buildDemoSessions(demoCount, now), now),
		]
		: [...fieldGames, ...materializeTodaysTrainings(trainingSessions, now)];

	return (
		<>
			<Head>
				<title>Cartouche Indoor</title>
				<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
			</Head>

			<KioskStage width={STAGE_WIDTH} height={STAGE_HEIGHT} backgroundClassName="bg-[#f4f7f4]">
				<div className="flex h-full flex-col overflow-hidden bg-[#f4f7f4] px-7 py-5 text-[#132317]">
					<header className="grid grid-cols-[1fr_auto_1fr] items-center gap-8">
						<div className="flex items-center gap-3 text-[34px] font-semibold leading-none">
							<ArrowLeft className="h-10 w-10" />
							{FIELD_B.name}
						</div>

						<div className="flex items-center gap-4">
							<Image src="/cartouche-logo.png" alt="Cartouche logo" width={64} height={64} priority />
							<div>
								<h1 className="text-[34px] font-semibold leading-none">Cartouche Game Center</h1>
								<p className="mt-2 text-[17px] font-medium capitalize leading-none text-[#5d7063] tabular-nums">
									{currentTime ? `${format(currentTime, "EEEE d MMMM")} · ${format(currentTime, "HH:mm")}` : ""}
								</p>
							</div>
						</div>

						<div className="flex items-center justify-end gap-3 text-[34px] font-semibold leading-none">
							{FIELD_A.name}
							<ArrowRight className="h-10 w-10" />
						</div>
					</header>

					<main className="mt-5 grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_148px] gap-5 overflow-hidden">
						<div className="grid min-h-0 grid-cols-2 gap-6">
							<FieldCard
								fieldConfig={FIELD_B}
								matches={fieldMatches}
								showHeader={false}
								maxCards={MAX_CARDS_PER_FIELD}
								theme="light"
								large
							/>
							<FieldCard
								fieldConfig={FIELD_A}
								matches={fieldMatches}
								showHeader={false}
								maxCards={MAX_CARDS_PER_FIELD}
								theme="light"
								large
							/>
						</div>

						<SponsorStrip sponsors={sponsors} theme="light" />
					</main>
				</div>
			</KioskStage>
		</>
	);
}
