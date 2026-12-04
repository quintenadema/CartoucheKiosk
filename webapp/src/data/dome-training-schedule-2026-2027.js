import { TRAINING_SCHEDULE_SEASON } from "./training-schedule-2026-2027.js";

// Overgenomen uit "Zaal trainingsschema DEF" (tabblad "Met trainers"), alleen
// de Cartouche Dome; De Fluit en Kastelenring staan niet op de schermen.
// Elk domeveld is een volledig veld. Lege tijdsloten zijn weggelaten.
export const DOME_FIELD_A = "Dome Veld A";
export const DOME_FIELD_B = "Dome Veld B";

const A = DOME_FIELD_A;
const B = DOME_FIELD_B;
const WEDNESDAY_YOUTH_TRAINERS = "PS & HD & FvB & AvdB";

// [dag, veld, begin, eind, team, trainers]
const scheduleRows = [
	// Maandag
	[1, A, "15:45", "16:35", "MO12-7", "Feline en Amelie"],
	[1, B, "15:45", "16:35", "MO12-8", "Annejet"],
	[1, A, "16:35", "17:25", "JO12-6", "HD"],
	[1, B, "16:35", "17:25", "JO12-1", "KP & PS"],
	[1, A, "17:25", "18:15", "MO16-2", "HD"],
	[1, B, "17:25", "18:15", "JO16-3", "Anna en Benthe"],
	[1, A, "18:15", "19:05", "MO16-3", "BB"],
	[1, B, "18:15", "19:05", "MO16-5", "Anna en Benthe"],
	[1, A, "19:05", "19:55", "MO16-4", "BB"],
	[1, B, "19:05", "19:55", "MO16-6", "Anna en Benthe"],
	[1, A, "19:55", "20:45", "MO18-3", "Boris HW"],
	[1, B, "19:55", "20:45", "JO18-3", "JB"],
	[1, A, "20:45", "21:35", "MO18-5", "Boris HW"],
	[1, B, "20:45", "21:35", "MO18-2", "JB"],

	// Dinsdag
	[2, A, "16:00", "16:50", "MO12-1", "JK & EtS"],
	[2, B, "16:00", "16:50", "MO12-2", "SvdW & MvdL"],
	[2, A, "16:50", "17:40", "MO16-8", "SvdW & MvdL"],
	[2, B, "16:50", "17:40", "MO14-8", "AvH & ST"],
	[2, A, "17:40", "18:30", "MO18-7", "RdJ"],
	[2, B, "17:40", "18:30", "MO14-3", "LS & AvH"],
	[2, A, "18:30", "19:20", "MO16-1", "SG & RdJ"],
	[2, B, "18:30", "19:20", "MO16-7", "Pamela & BB"],
	[2, A, "19:20", "20:10", "MO18-1", "TN & RdJ"],
	[2, B, "19:20", "20:10", "MO18-6", "Pamela"],
	[2, A, "20:10", "21:30", "Heren 1", "SD & DP"],
	[2, B, "20:10", "21:30", "Dames 1", "MM & RT"],
	[2, B, "21:30", "22:20", "DO25-2", null],

	// Woensdag
	[3, A, "13:00", "14:00", "MO9", WEDNESDAY_YOUTH_TRAINERS],
	[3, B, "13:00", "14:00", "MO9", WEDNESDAY_YOUTH_TRAINERS],
	[3, A, "14:00", "15:00", "JO9", WEDNESDAY_YOUTH_TRAINERS],
	[3, B, "14:00", "15:00", "JO9", WEDNESDAY_YOUTH_TRAINERS],
	[3, A, "15:00", "16:00", "MO10", WEDNESDAY_YOUTH_TRAINERS],
	[3, B, "15:00", "16:00", "MO10", WEDNESDAY_YOUTH_TRAINERS],
	[3, A, "16:00", "17:00", "JO10", WEDNESDAY_YOUTH_TRAINERS],
	[3, B, "16:00", "17:00", "JO10", WEDNESDAY_YOUTH_TRAINERS],
	[3, A, "17:00", "17:50", "MO12-6", "Tirsa en Elise"],
	[3, B, "17:00", "17:50", "MO14-7", "HD"],
	[3, A, "17:50", "18:40", "JO16-5", "FvB & PS"],
	[3, B, "17:50", "18:40", "MO14-4", "Mayra en Frederieke"],
	[3, A, "18:40", "19:30", "JO18-5", "D30-1"],
	[3, B, "18:40", "19:30", "MO16-2", "HD"],
	[3, A, "19:30", "20:20", "D30-1", null],
	[3, B, "19:30", "20:20", "DO25-1", null],
	[3, A, "20:20", "21:10", "Dames 4", null],
	[3, B, "20:20", "21:10", "HO25-4", null],
	[3, A, "21:10", "22:00", "HO25-1", null],
	[3, B, "21:10", "22:00", "HO25-2", null],

	// Donderdag
	[4, A, "15:45", "16:35", "JO12-5", "FvB"],
	[4, B, "15:45", "16:35", "JO12-2", "PB & JM"],
	[4, A, "16:35", "17:25", "JO14-2", "FvB"],
	[4, B, "16:35", "17:25", "JO12-1", "KP"],
	[4, A, "17:25", "18:15", "JO14-1", "PS & TvdS"],
	[4, B, "17:25", "18:15", "JO16-2", "RD"],
	[4, A, "18:15", "19:05", "MO16-1", "SG"],
	[4, B, "18:15", "19:05", "JO16-1", "SvdE & RK"],
	[4, A, "19:05", "19:55", "MO18-1", "TN & RdJ"],
	[4, B, "19:05", "19:55", "JO18-4", "Morritz"],
	[4, A, "19:55", "20:45", "Dames 1", "MM"],
	[4, B, "19:55", "20:45", "MO18-4", "RdJ"],
	[4, A, "20:45", "21:35", "Heren 1", "SD & DP"],
	[4, B, "20:45", "21:35", "H30-1", null],
	[4, A, "21:35", "22:25", "H45-1", null],
	[4, B, "21:35", "22:25", "H30-5", null],

	// Vrijdag
	[5, A, "16:00", "16:50", "MO12-5", "Julia en Kiki"],
	[5, B, "16:00", "16:50", "JO12-4", "Sebas & Benjamin"],
	[5, A, "16:50", "17:40", "MO12-1", "JK & EtS"],
	[5, B, "16:50", "17:40", "JO14-3", "Sebas & Benjamin"],
	[5, A, "17:40", "18:30", "MO12-2", "SvdW & MvdL"],
	[5, B, "17:40", "18:30", "JO14-4", "Faber & Joe"],
	[5, A, "18:30", "19:20", "MO14-5", "HD"],
	[5, B, "18:30", "19:20", "JO14-5", "Faber & Joe"],
	[5, A, "19:20", "20:10", "MO14-2", "TK & KD/FV"],
	[5, B, "19:20", "20:10", "JO14-6", "HD"],
	[5, A, "20:10", "21:00", "D30-2", null],
	[5, B, "20:10", "21:00", "JO16-4", "HD"],
];

export const domeTrainingSchedule = scheduleRows.map(
	([dayOfWeek, fieldName, startTime, endTime, team, trainers], index) => ({
		sourceKey: `dome-26-27-${String(index + 1).padStart(3, "0")}`,
		seasonLabel: TRAINING_SCHEDULE_SEASON.label,
		dayOfWeek,
		fieldName,
		fieldArea: "Volledig",
		title: team,
		startTime,
		endTime,
		validFrom: TRAINING_SCHEDULE_SEASON.validFrom,
		validUntil: TRAINING_SCHEDULE_SEASON.validUntil,
		notes: trainers ? `Trainers: ${trainers}` : null,
		active: true,
	})
);
