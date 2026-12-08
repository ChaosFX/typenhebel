// Übungstage (SPEC Phase 6): Kalender wie ein Tagebuch, Tage in Folge und optionales Tagesziel.
// Alles folgt aus den gespeicherten Abschnitten (Datum und Dauer), nichts wird eigens gespeichert.
import { dayKey } from './rhythm';

/** Wählbare Tagesziele in Minuten; 0 = kein Tagesziel */
export const DAILY_GOALS = [0, 5, 10, 15, 20, 30] as const;
export type DailyGoal = (typeof DAILY_GOALS)[number];
export const DEFAULT_GOAL: DailyGoal = 15;

export const isDailyGoal = (x: unknown): x is DailyGoal => DAILY_GOALS.includes(x as DailyGoal);

export interface CalendarSession {
  date: number;
  stats: { durationMs: number };
}

export interface PracticeDay {
  /** JJJJ-MM-TT (Ortszeit) */
  day: string;
  /** Übungszeit (Dauer der Abschnitte ohne Pausen) */
  ms: number;
  sessions: number;
}

/** Übungszeit und Abschnitte je Kalendertag */
export function practiceDays(sessions: readonly CalendarSession[]): Map<string, PracticeDay> {
  const out = new Map<string, PracticeDay>();
  for (const s of sessions) {
    const day = dayKey(s.date);
    const d = out.get(day) ?? { day, ms: 0, sessions: 0 };
    d.ms += Math.max(0, s.stats.durationMs);
    d.sessions++;
    out.set(day, d);
  }
  return out;
}

/** Tag `n` Tage nach `day` (negativ: davor); rechnet über Ortszeit, Sommerzeit spielt keine Rolle */
export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  return dayKey(new Date(y, m - 1, d + n, 12).getTime());
}

export interface Streak {
  /** Tage in Folge bis heute; zählt auch, wenn heute noch nicht geübt wurde, aber gestern */
  current: number;
  /** Heute schon geübt */
  today: boolean;
  /** Längste Folge überhaupt */
  longest: number;
}

/** Tage in Folge: Jeder Tag mit mindestens einem abgeschlossenen Abschnitt zählt */
export function streakOf(days: ReadonlySet<string> | ReadonlyMap<string, unknown>, today: string): Streak {
  const has = (d: string): boolean => days.has(d);
  const todayDone = has(today);
  let current = 0;
  for (let d = todayDone ? today : addDays(today, -1); has(d); d = addDays(d, -1)) current++;
  let longest = 0;
  for (const d of days.keys()) {
    if (has(addDays(d, -1))) continue; // nur am Anfang einer Folge loszählen
    let n = 0;
    for (let x = d; has(x); x = addDays(x, 1)) n++;
    longest = Math.max(longest, n);
  }
  return { current, today: todayDone, longest };
}

/** Tagesziel an diesem Tag erreicht (ohne Ziel: nie) */
export const goalMet = (ms: number, goal: DailyGoal): boolean => goal > 0 && ms >= goal * 60_000;

/** Ganze Minuten für die Anzeige; angefangene Minuten zählen erst, wenn sie voll sind */
export const minutes = (ms: number): number => Math.floor(ms / 60_000);

/** Tagesziel mit diesem Abschnitt erreicht: vorher darunter, jetzt darüber */
export function goalReachedNow(
  sessions: readonly CalendarSession[],
  latest: CalendarSession,
  goal: DailyGoal,
): boolean {
  const day = dayKey(latest.date);
  let before = 0;
  for (const s of sessions) if (s !== latest && dayKey(s.date) === day) before += Math.max(0, s.stats.durationMs);
  return !goalMet(before, goal) && goalMet(before + latest.stats.durationMs, goal);
}

/** Ein Monat als Wochenzeilen (Montag zuerst); null füllt Tage vor dem 1. und nach dem Monatsende */
export function monthGrid(year: number, month: number): (string | null)[][] {
  const first = new Date(year, month, 1);
  const len = new Date(year, month + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7;
  const cells: (string | null)[] = Array<null>(lead).fill(null);
  for (let d = 1; d <= len; d++) cells.push(dayKey(new Date(year, month, d, 12).getTime()));
  while (cells.length % 7) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

/** Die letzten `n` Monate bis einschließlich dem von `today`, ältester zuerst: [Jahr, Monat 0–11] */
export function recentMonths(today: string, n: number): [number, number][] {
  const [y, m] = today.split('-').map(Number) as [number, number];
  const out: [number, number][] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(y, m - 1 - i, 1);
    out.push([d.getFullYear(), d.getMonth()]);
  }
  return out;
}
