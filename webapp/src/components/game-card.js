import { format, isSameDay, isToday } from "date-fns";
import { CircleOff } from "lucide-react";
import { useEffect, useRef, useState } from "react";

// Shared by /outdoor and /indoor so both screens render games identically.

export const LIVE_WINDOW_MS = 110 * 60 * 1000;
const DEMO_FORCE_LIVE = false;

export function normalizeText(value) {
	return String(value ?? "")
		.toLowerCase()
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.replace(/[^a-z0-9]+/g, " ")
		.trim();
}

export function formatDateLabel(value) {
	const date = new Date(value);
	const formatted = isToday(date)
		? format(date, "HH:mm")
		: format(date, "EEE d MMM • HH:mm");

	return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function getMatchState(match, now = new Date()) {
	const start = new Date(match.datetime);
	const end = match.end_datetime
		? new Date(match.end_datetime)
		: new Date(start.getTime() + LIVE_WINDOW_MS);

	if (match.status === "final" || now > end) {
		return "finished";
	}

	if (now >= start && now <= end) {
		return "live";
	}

	return "upcoming";
}

export function materializeTodaysTrainings(sessions, now = new Date()) {
	const isoDay = now.getDay() === 0 ? 7 : now.getDay();
	const dateKey = format(now, "yyyy-MM-dd");

	return sessions
		.filter((session) => {
			const validFrom = String(session.validFrom ?? "").slice(0, 10);
			const validUntil = String(session.validUntil ?? "").slice(0, 10);
			return session.active !== false && session.dayOfWeek === isoDay &&
				(!validFrom || validFrom <= dateKey) && (!validUntil || validUntil >= dateKey);
		})
		.map((session) => {
			const [startHour, startMinute] = session.startTime.split(":").map(Number);
			const [endHour, endMinute] = session.endTime.split(":").map(Number);
			const start = new Date(now);
			const end = new Date(now);
			start.setHours(startHour, startMinute, 0, 0);
			end.setHours(endHour, endMinute, 0, 0);

			return {
				id: `training-${session.id}-${dateKey}`,
				type: "training",
				datetime: start.toISOString(),
				end_datetime: end.toISOString(),
				field: session.fieldName,
				field_area: session.fieldArea,
				competition: session.fieldArea === "Volledig" ? "Training" : `Training · helft ${session.fieldArea}`,
				home_team: {
					name: session.title,
					club_name: session.title,
					logo: "/cartouche.png",
				},
				away_team: null,
				notes: session.notes,
			};
		});
}

export function matchesField(fieldConfig, rawFieldName) {
	const normalized = normalizeText(rawFieldName);

	if (!normalized) {
		return false;
	}
	if (normalized.startsWith("miniveld")) {
		return fieldConfig.aliases.some((alias) => normalized === normalizeText(alias));
	}

	return fieldConfig.aliases.some((alias) => normalized.includes(normalizeText(alias)));
}

export function pickFieldMatches(matches, fieldConfig) {
	const now = new Date();
	// Only today's agenda: games on later days stay hidden until their own day.
	const sortedMatches = matches
		.filter((match) => matchesField(fieldConfig, match.field))
		.filter((match) => isSameDay(new Date(match.datetime), now) || getMatchState(match, now) === "live")
		.sort((left, right) => new Date(left.datetime) - new Date(right.datetime));

	const currentMatches = [];
	const upcomingMatches = [];

	for (const match of sortedMatches) {
		const state = getMatchState(match, now);

		if (state === "live") {
			currentMatches.push(match);
			continue;
		}

		if (state === "upcoming") {
			if (DEMO_FORCE_LIVE && currentMatches.length === 0) {
				currentMatches.push(match);
				continue;
			}
			upcomingMatches.push(match);
		}
	}

	return {
		currentMatches,
		upcomingMatches,
		allMatches: sortedMatches,
	};
}

export function KioskStage({
	children,
	width = 1920,
	height = 1080,
	backgroundClassName = "bg-[linear-gradient(180deg,#071a12_0%,#0b291b_34%,#102f1f_100%)]",
}) {
	const [scale, setScale] = useState(1);

	useEffect(() => {
		const updateScale = () => {
			setScale(
				Math.min(
					window.innerWidth / width,
					window.innerHeight / height
				)
			);
		};

		updateScale();
		window.addEventListener("resize", updateScale);

		return () => window.removeEventListener("resize", updateScale);
	}, [width, height]);

	return (
		<div className={`h-screen w-screen overflow-hidden ${backgroundClassName}`}>
			<div className="flex h-full w-full items-center justify-center">
				<div
					className="shrink-0 overflow-hidden"
					style={{
						width,
						height,
						transform: `scale(${scale})`,
						transformOrigin: "center center",
					}}
				>
					{children}
				</div>
			</div>
		</div>
	);
}

// Bigger cards for screens with room to spare (/indoor): trainings are one
// line, games fit about four per column on the 1600x900 stage.
const LARGE_TRAINING = { row: "px-5 py-4 gap-4 rounded-xl", logo: "h-10 w-10", name: "text-[32px] leading-10", meta: "text-[21px]", badge: "text-[16px] px-4 py-1 gap-2", dot: "h-2.5 w-2.5" };

export function GameCard({ label, match, compact = false, secondary = false, theme = "dark", dayDone = false, large = false }) {
	const verticalPadding = compact || secondary ? "py-1.5" : "py-2";
	const containerClassName = `rounded-lg bg-white px-3 ${verticalPadding} text-[#132317] shadow-md`;

	if (!match) {
		return (
			<div className={`flex h-full min-h-[88px] flex-col items-center justify-center rounded-lg border px-4 py-5 text-center ${theme === "light" ? "border-[#dfe5dd] bg-white text-[#132317]" : "border-white/10 bg-white/[0.07] text-white"}`}>
				<div className={`flex h-9 w-9 items-center justify-center rounded-full ${theme === "light" ? "bg-[#e4ece6] text-[#315c40]" : "bg-white/10 text-white/75"}`}>
					<CircleOff className="h-5 w-5" />
				</div>
				<p className={`${compact ? "text-[15px]" : "text-[18px]"} mt-3 font-semibold leading-none`}>{dayDone ? "Klaar voor vandaag" : "Geen planning"}</p>
				<p className={`${compact ? "text-[10px]" : "text-[12px]"} mt-2 ${theme === "light" ? "text-[#5d7063]" : "text-white/60"}`}>{dayDone ? "Vandaag staat er niets meer op de agenda." : "Dit veld is vrij voor vandaag!"}</p>
			</div>
		);
	}

	const timeText = isToday(new Date(match.datetime))
		? format(new Date(match.datetime), "HH:mm")
		: formatDateLabel(match.datetime);
	const isTraining = match.type === "training";
	const isLiveMatch = getMatchState(match) === "live" || (DEMO_FORCE_LIVE && !secondary);
	const metaClassName = compact ? "text-[9px]" : secondary ? "text-[9px]" : "text-[10px]";
	const teamClassName = compact ? "text-[13px] leading-5" : secondary ? "text-[18px] leading-6" : "text-[22px] leading-7";
	const scoreClassName = compact ? "min-w-[38px] text-[13px]" : secondary ? "min-w-[42px] text-[14px]" : "min-w-[46px] text-[16px]";
	const logoClassName = compact ? "h-5 w-5" : secondary ? "h-5 w-5" : "h-6 w-6";
	const labelClassName = compact ? "text-[9px]" : secondary ? "text-[9px]" : "text-[10px]";
	const timeClassName = compact ? "text-[12px]" : secondary ? "text-[14px]" : "text-[16px]";
	const bodySpacingClassName = compact || secondary ? "min-w-0 flex-1 space-y-1" : "min-w-0 flex-1 space-y-1.5";
	const endTimeText = match.end_datetime ? format(new Date(match.end_datetime), "HH:mm") : null;

	if (isTraining) {
		const fieldAreaText = match.field_area === "Volledig" ? "Hele veld" : `Helft ${match.field_area}`;
		const trainingTimeText = isLiveMatch
			? endTimeText ? `tot ${endTimeText}` : timeText
			: endTimeText ? `${timeText} tot ${endTimeText}` : timeText;

		const size = LARGE_TRAINING;
		if (large) {
			return (
				<div className={`${size.row} flex min-w-0 items-center bg-white text-[#132317] shadow-md`}>
					<img src="/cartouche.png" alt="Cartouche" className={`${size.logo} shrink-0 object-contain`} />
					<span className={`${size.name} min-w-0 flex-1 truncate font-semibold`}>{match.home_team.name}</span>
					<span className={`${size.meta} max-w-[48%] shrink-0 truncate font-bold tabular-nums text-[#5d7063]`}>{trainingTimeText} · {fieldAreaText}</span>
					<span className={`${size.badge} inline-flex shrink-0 items-center rounded-full font-bold uppercase tracking-wider ${isLiveMatch ? "bg-[#0c7444] text-white" : "bg-[#e4ece6] text-[#315c40]"}`}>
						{isLiveMatch ? <span className={`${size.dot} animate-pulse rounded-full bg-white`} /> : null}
						{isLiveMatch ? "Bezig" : label}
					</span>
				</div>
			);
		}

		return (
			<div className="rounded-lg bg-white px-3 py-1.5 text-[#132317] shadow-md">
				<div className="flex min-w-0 items-center gap-2.5">
					<img src="/cartouche.png" alt="Cartouche" className="h-5 w-5 object-contain" />
					<span className={`${compact ? "text-[12px]" : "text-[16px]"} min-w-0 flex-1 truncate font-semibold leading-5`}>{match.home_team.name}</span>
					<span className={`${compact ? "text-[10px]" : "text-[12px]"} max-w-[44%] shrink-0 truncate font-bold text-[#5d7063]`}>{trainingTimeText} · {fieldAreaText}</span>
					<span className={`${compact ? "text-[9px]" : "text-[11px]"} inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 font-bold uppercase tracking-wider ${isLiveMatch ? "bg-[#0c7444] text-white" : "bg-[#e4ece6] text-[#315c40]"}`}>
						{isLiveMatch ? <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" /> : null}
						{isLiveMatch ? "Bezig" : label}
					</span>
				</div>
			</div>
		);
	}

	if (large) {
		return <LargeGameCard label={label} match={match} timeText={timeText} isLiveMatch={isLiveMatch} />;
	}

	return (
		<div className={containerClassName}>
			<div className={`${compact ? "mb-1" : "mb-1.5"} flex items-center justify-between gap-3`}>
				<div className="flex items-center gap-2">
					{isLiveMatch ? (
						<span className={`${labelClassName} inline-flex items-center gap-1 rounded-full bg-red-600 px-2 py-0.5 font-bold uppercase tracking-wider text-white`}>
							<span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
							Live
						</span>
					) : (
						<span className={`${labelClassName} font-semibold uppercase tracking-[0.22em] text-[#56715f]`}>
							{label}
						</span>
					)}
					{!isLiveMatch && (
						<span className={`${timeClassName} font-semibold`}>
							{timeText}
						</span>
					)}
				</div>
				<div className={`text-right text-[#6e7f74] ${metaClassName}`}>
					{match.competition}
				</div>
			</div>

			<div className={bodySpacingClassName}>
					<div className="flex items-center gap-2">
						{match.home_team.logo ? (
							<img
								src={match.home_team.logo}
								alt={match.home_team.club_name}
								className={`${logoClassName} object-contain`}
							/>
						) : null}
						<span className={`min-w-0 flex-1 truncate font-medium ${teamClassName}`}>
							{match.home_team.name}
						</span>
						{isLiveMatch && (
							<span className={`shrink-0 text-right font-semibold text-[#132317] ${scoreClassName}`}>
								{match.home_score ?? "-"}
							</span>
						)}
					</div>
					<div className="flex items-center gap-2">
						{match.away_team.logo ? (
							<img
								src={match.away_team.logo}
								alt={match.away_team.club_name}
								className={`${logoClassName} object-contain`}
							/>
						) : null}
						<span className={`min-w-0 flex-1 truncate font-medium ${teamClassName}`}>
							{match.away_team.name}
						</span>
						{isLiveMatch && (
							<span className={`shrink-0 text-right font-semibold text-[#132317] ${scoreClassName}`}>
								{match.away_score ?? "-"}
							</span>
						)}
					</div>
				</div>
		</div>
	);
}

function LargeTeamRow({ team, score, showScore }) {
	if (!team) return null;

	return (
		<div className="flex items-center gap-3">
			{team.logo ? <img src={team.logo} alt={team.club_name} className="h-8 w-8 shrink-0 object-contain" /> : null}
			<span className="min-w-0 flex-1 truncate text-[27px] font-semibold leading-8">{team.name}</span>
			{showScore ? <span className="min-w-[48px] shrink-0 text-right text-[30px] font-bold tabular-nums leading-8">{score ?? "-"}</span> : null}
		</div>
	);
}

function LargeGameCard({ label, match, timeText, isLiveMatch }) {
	return (
		<div className="rounded-xl bg-white px-5 py-3 text-[#132317] shadow-md">
			<div className="mb-1.5 flex items-center justify-between gap-4">
				<div className="flex items-center gap-3">
					{isLiveMatch ? (
						<span className="inline-flex items-center gap-2 rounded-full bg-red-600 px-3.5 py-1 text-[14px] font-bold uppercase tracking-wider text-white">
							<span className="h-2 w-2 animate-pulse rounded-full bg-white" />
							Live
						</span>
					) : (
						<>
							<span className="text-[21px] font-bold tabular-nums">{timeText}</span>
							<span className="rounded-full bg-[#e4ece6] px-3 py-0.5 text-[13px] font-bold uppercase tracking-wider text-[#315c40]">{label}</span>
						</>
					)}
				</div>
				<div className="min-w-0 truncate text-right text-[16px] font-medium text-[#6e7f74]">{match.competition}</div>
			</div>
			<div className="space-y-1.5">
				<LargeTeamRow team={match.home_team} score={match.home_score} showScore={isLiveMatch} />
				<LargeTeamRow team={match.away_team} score={match.away_score} showScore={isLiveMatch} />
			</div>
		</div>
	);
}

function PitchLines({ rotation }) {
	if (rotation === "horizontal") {
		return (
			<>
				<div className="absolute left-1/4 top-0 h-full w-[2px] -translate-x-1/2 bg-white/[0.65]" />
				<div className="absolute left-1/2 top-0 h-full w-[2px] -translate-x-1/2 bg-white/[0.65]" />
				<div className="absolute left-3/4 top-0 h-full w-[2px] -translate-x-1/2 bg-white/[0.65]" />
				<div className="absolute left-1/2 top-1/2 h-[18%] w-[13.5%] -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white/70" />
				<div className="absolute left-0 top-1/2 h-[28%] w-[14%] -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white/70" />
				<div className="absolute left-full top-1/2 h-[28%] w-[14%] -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white/70" />
			</>
		);
	}

	return (
		<>
			<div className="absolute left-0 top-1/4 h-[2px] w-full -translate-y-1/2 bg-white/[0.65]" />
			<div className="absolute left-0 top-1/2 h-[2px] w-full -translate-y-1/2 bg-white/[0.65]" />
			<div className="absolute left-0 top-3/4 h-[2px] w-full -translate-y-1/2 bg-white/[0.65]" />
			<div className="absolute left-1/2 top-1/2 h-[13.5%] w-[18%] -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white/70" />
			<div className="absolute left-1/2 top-0 h-[16%] w-[35%] -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white/70" />
			<div className="absolute left-1/2 top-full h-[16%] w-[35%] -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white/70" />
		</>
	);
}

export function FieldCard({ fieldConfig, matches, showHeader = true, maxCards = 8, theme = "dark", large = false }) {
	const { currentMatches, upcomingMatches, allMatches } = pickFieldMatches(matches, fieldConfig);
	const compact = fieldConfig.rotation === "horizontal";
	const listRef = useRef(null);
	const [visibleCardCount, setVisibleCardCount] = useState(2);
	const cards = (currentMatches.length > 0
		? [
			...currentMatches.map((match) => ({ match, label: "Nu bezig" })),
			...upcomingMatches.map((match) => ({
				match,
				label: isSameDay(new Date(currentMatches[0].datetime), new Date(match.datetime)) ? "Hierna" : "Later",
			})),
		]
		: upcomingMatches.map((match, index) => ({
			match,
			label: index === 0
				? "Volgende"
				: new Date(upcomingMatches[0].datetime).getTime() === new Date(match.datetime).getTime()
					? "Volgende"
					: isSameDay(new Date(upcomingMatches[0].datetime), new Date(match.datetime))
						? "Daarna"
						: "Later",
		}))).slice(0, maxCards);
	const cardLayoutKey = cards.map((card) => `${card.match.id}:${card.label}`).join("|");

	useEffect(() => {
		const list = listRef.current;
		if (!list || cards.length === 0) return undefined;

		const calculateVisibleCards = () => {
			const availableHeight = list.clientHeight;
			const gap = Number.parseFloat(window.getComputedStyle(list).rowGap) || 0;
			let usedHeight = 0;
			let count = 0;

			for (const child of list.children) {
				const nextHeight = usedHeight + (count > 0 ? gap : 0) + child.offsetHeight;
				if (nextHeight > availableHeight + 0.5) break;
				usedHeight = nextHeight;
				count += 1;
			}

			const nextCount = Math.max(1, count);
			setVisibleCardCount((current) => current === nextCount ? current : nextCount);
		};

		const frame = window.requestAnimationFrame(calculateVisibleCards);
		const observer = new ResizeObserver(calculateVisibleCards);
		observer.observe(list);

		return () => {
			window.cancelAnimationFrame(frame);
			observer.disconnect();
		};
	}, [cardLayoutKey, cards.length]);

	return (
		<section className={`relative h-full min-h-0 overflow-hidden rounded-[20px] border ${theme === "light" ? "border-[#dfe5dd] bg-[#e9efea]" : "border-white/10 bg-[#0d5d38] shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_18px_50px_rgba(0,0,0,0.26)]"}`}>
			{/* <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.18),_transparent_38%),linear-gradient(180deg,_rgba(255,255,255,0.08),_transparent_32%)]" /> */}
			{/* <PitchLines rotation={fieldConfig.rotation} /> */}

			<div className={`relative z-10 flex h-full flex-col px-3 py-2 ${theme === "light" ? "text-[#132317]" : "text-white"}`}>
				{showHeader ? (
					<div className="flex items-center justify-between">
						<div className={`${compact ? "text-[18px]" : "text-[22px]"} font-semibold leading-none`}>
							{fieldConfig.name}
						</div>
						<div className={`${compact ? "text-[18px]" : "text-[22px]"} font-semibold leading-none`}>
							{fieldConfig.number}
						</div>
					</div>
				) : null}
				{/* <div className="flex items-start justify-between gap-2">
					<div>
						<div className={`${compact ? "text-[18px]" : "text-[22px]"} font-semibold leading-none`}>
							{fieldConfig.name}
						</div>
						<div className="mt-1 text-[9px] uppercase tracking-[0.28em] text-white/[0.68]">
							{fieldConfig.spotLabel}
						</div>
					</div>

					<div className="rounded-full border border-white/[0.15] bg-black/[0.18] px-2 py-0.5 text-[9px] uppercase tracking-[0.22em] text-white/[0.72]">
						{statusLabel}
					</div>
				</div> */}

				<div ref={listRef} className={`${showHeader ? "mt-2" : ""} flex min-h-0 flex-1 flex-col ${large ? "gap-3" : "gap-2"} overflow-hidden`}>
					{cards.length > 0 ? cards.map((card, index) => (
						<div key={card.match.id} aria-hidden={index >= visibleCardCount} className={`shrink-0 ${index < visibleCardCount ? "" : "invisible"}`}>
							<GameCard
								label={card.label}
								match={card.match}
								compact={compact}
								secondary={index > 0}
								theme={theme}
								large={large}
							/>
						</div>
					)) : <GameCard label="Volgende" match={null} compact={compact} theme={theme} dayDone={allMatches.length > 0} />}
				</div>
			</div>
		</section>
	);
}
