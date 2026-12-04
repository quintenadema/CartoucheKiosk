import { useEffect, useRef } from "react";

// Scrolling sponsor bar shared by /outdoor (dark) and /indoor (light).

const SPONSOR_CAROUSEL_SPEED_MULTIPLIER = 2;

export function SponsorStrip({ sponsors, onFeaturedSponsor, paused = false, theme = "dark" }) {
	const light = theme === "light";
	const railRef = useRef(null);
	const lastTriggeredRef = useRef(new Map());
	const duration = Math.max(sponsors.length * 8, 48) / SPONSOR_CAROUSEL_SPEED_MULTIPLIER;

	useEffect(() => {
		if (paused || sponsors.length === 0 || !onFeaturedSponsor) return undefined;

		const checkCenteredSponsor = () => {
			const rail = railRef.current;
			if (!rail) return;

			const featuredCards = rail.querySelectorAll("[data-featured-sponsor]");
			let centeredCard = null;
			let closestDistance = Number.POSITIVE_INFINITY;

			for (const card of featuredCards) {
				const rect = card.getBoundingClientRect();
				const distance = Math.abs(rect.left + rect.width / 2 - window.innerWidth / 2);
				if (distance < closestDistance) {
					closestDistance = distance;
					centeredCard = card;
				}
			}

			if (!centeredCard || closestDistance > 12) return;

			const sponsorId = centeredCard.dataset.featuredSponsor;
			const sponsor = sponsors.find((item) => item.id === sponsorId);
			if (!sponsor?.featured || !sponsor.featuredImageUrl) return;

			const now = Date.now();
			const cooldown = Math.max(duration * 800, 30_000);
			if (now - (lastTriggeredRef.current.get(sponsor.id) ?? 0) < cooldown) return;

			lastTriggeredRef.current.set(sponsor.id, now);
			onFeaturedSponsor(sponsor);
		};

		const detectionInterval = window.setInterval(checkCenteredSponsor, 100);
		return () => window.clearInterval(detectionInterval);
	}, [duration, onFeaturedSponsor, paused, sponsors]);

	if (sponsors.length === 0) {
		return (
			<aside className={`grid h-full grid-cols-[190px_minmax(0,1fr)] overflow-hidden rounded-[24px] border ${light ? "border-[#dfe5dd] bg-white" : "border-white/[0.09] bg-white/[0.035]"}`}>
				<div className={`flex items-center border-r px-7 ${light ? "border-[#dfe5dd]" : "border-white/[0.08]"}`}>
					<div>
						<p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-[#e1b943]">Onze</p>
						<p className={`mt-1 text-[24px] font-semibold leading-none ${light ? "text-[#132317]" : "text-white"}`}>Sponsors</p>
					</div>
				</div>
				<div className={`flex items-center justify-center text-[11px] font-semibold uppercase tracking-[0.3em] ${light ? "text-[#132317]/25" : "text-white/25"}`}>
					Sponsorcarrousel
				</div>
			</aside>
		);
	}

	return (
		<>
		<aside
			aria-label="Sponsoren van HC Cartouche"
			className={`grid h-full grid-cols-[190px_minmax(0,1fr)] overflow-hidden rounded-[24px] border ${light ? "border-[#dfe5dd] bg-[#e9efea]" : "border-white/[0.09] bg-[linear-gradient(110deg,rgba(255,255,255,0.07),rgba(255,255,255,0.025))] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"}`}
		>
			<div className={`relative z-10 flex items-center border-r px-7 ${light ? "border-[#dfe5dd] bg-white" : "border-white/[0.08] bg-[#0c281a]/80"}`}>
				<div>
					<p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-[#e1b943]">Onze</p>
					<p className={`mt-1 text-[24px] font-semibold leading-none ${light ? "text-[#132317]" : "text-white"}`}>Sponsors</p>
				</div>
			</div>

			<div
				ref={railRef}
				className="relative flex min-w-0 items-center overflow-hidden px-4"
				style={{
					maskImage: "linear-gradient(to right, transparent 0, black 4%, black 96%, transparent 100%)",
					WebkitMaskImage: "linear-gradient(to right, transparent 0, black 4%, black 96%, transparent 100%)",
				}}
			>
				<div
					className={`flex w-max will-change-transform ${paused ? "sponsor-track-paused" : ""}`}
					style={{ animation: `outdoor-sponsors-left ${duration}s linear infinite` }}
				>
					{[0, 1].map((copy) => (
						<div key={copy} className="flex shrink-0 gap-4 pr-4" aria-hidden={copy === 1}>
							{sponsors.map((sponsor) => (
								<div
									key={`${copy}-${sponsor.id}`}
									data-featured-sponsor={sponsor.featured && sponsor.featuredImageUrl ? sponsor.id : undefined}
									className={`flex h-[116px] w-[220px] shrink-0 items-center justify-center rounded-[17px] border border-[#dfe5dd] bg-white p-2 ${light ? "shadow-[0_6px_18px_rgba(19,35,23,0.1)]" : "shadow-[0_12px_30px_rgba(0,0,0,0.2)]"}`}
								>
									<img
										src={sponsor.image}
										alt={sponsor.name}
										className="h-full w-full object-contain"
										decoding="async"
									/>
								</div>
							))}
						</div>
					))}
				</div>
			</div>
		</aside>
		<style jsx global>{`
			@keyframes outdoor-sponsors-left {
				from { transform: translateX(0); }
				to { transform: translateX(-50%); }
			}

			.sponsor-track-paused {
				animation-play-state: paused !important;
			}
		`}</style>
		</>
	);
}
