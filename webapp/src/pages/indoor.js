import Head from "next/head";
import Image from "next/image";
import { format, setDefaultOptions } from "date-fns";
import { nl } from "date-fns/locale";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import { setHourlyDatabaseRefresh } from "@/lib/database-refresh";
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
	const fieldMatches = [
		...fieldGames,
		...materializeTodaysTrainings(trainingSessions, currentTime ?? new Date()),
	];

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
							/>
							<FieldCard
								fieldConfig={FIELD_A}
								matches={fieldMatches}
								showHeader={false}
								maxCards={MAX_CARDS_PER_FIELD}
								theme="light"
							/>
						</div>

						<SponsorStrip sponsors={sponsors} theme="light" />
					</main>
				</div>
			</KioskStage>
		</>
	);
}
