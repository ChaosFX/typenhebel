// Übungstage: Kalender, Tage in Folge, Tagesziel (SPEC Phase 6)
import { describe, expect, test } from 'vitest';
import {
  addDays,
  goalMet,
  goalReachedNow,
  isDailyGoal,
  minutes,
  monthGrid,
  practiceDays,
  recentMonths,
  streakOf,
} from '../src/core';

const at = (day: string, h = 10, min = 0): number => {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d, h, min).getTime();
};
const sess = (day: string, minutes: number, h = 10) => ({ date: at(day, h), stats: { durationMs: minutes * 60_000 } });

describe('practiceDays', () => {
  test('summiert Dauer und Abschnitte je Tag in Ortszeit', () => {
    const days = practiceDays([sess('2026-12-07', 3, 23), sess('2026-12-08', 2, 0), sess('2026-12-08', 4, 18)]);
    expect([...days.keys()]).toEqual(['2026-12-07', '2026-12-08']);
    expect(days.get('2026-12-08')).toEqual({ day: '2026-12-08', ms: 6 * 60_000, sessions: 2 });
  });
  test('negative Dauer zählt nicht', () => {
    expect(practiceDays([{ date: at('2026-12-08'), stats: { durationMs: -5 } }]).get('2026-12-08')!.ms).toBe(0);
  });
});

describe('addDays', () => {
  test('über Monats- und Jahresgrenzen und die Zeitumstellung', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30');
    expect(addDays('2026-10-24', 2)).toBe('2026-10-26');
  });
});

describe('streakOf', () => {
  const set = (...d: string[]) => new Set(d);
  test('ohne Übung: alles 0', () => {
    expect(streakOf(set(), '2026-12-08')).toEqual({ current: 0, today: false, longest: 0 });
  });
  test('zählt bis heute', () => {
    expect(streakOf(set('2026-12-06', '2026-12-07', '2026-12-08'), '2026-12-08')).toEqual({
      current: 3,
      today: true,
      longest: 3,
    });
  });
  test('heute noch offen: Folge bis gestern bleibt bestehen', () => {
    expect(streakOf(set('2026-12-06', '2026-12-07'), '2026-12-08')).toMatchObject({ current: 2, today: false });
  });
  test('vorgestern zuletzt: Folge ist abgerissen, die längste bleibt', () => {
    const s = streakOf(set('2026-11-01', '2026-11-02', '2026-11-03', '2026-12-05', '2026-12-06'), '2026-12-08');
    expect(s).toEqual({ current: 0, today: false, longest: 3 });
  });
  test('über den Jahreswechsel', () => {
    expect(streakOf(set('2026-12-31', '2027-01-01'), '2027-01-01').current).toBe(2);
  });
  test('nimmt auch eine Map', () => {
    expect(streakOf(practiceDays([sess('2026-12-08', 1)]), '2026-12-08').current).toBe(1);
  });
});

describe('Tagesziel', () => {
  test('goalMet und minutes', () => {
    expect(goalMet(15 * 60_000, 15)).toBe(true);
    expect(goalMet(15 * 60_000 - 1, 15)).toBe(false);
    expect(goalMet(99 * 60_000, 0)).toBe(false);
    expect(minutes(59_999)).toBe(0);
    expect(minutes(60_000)).toBe(1);
  });
  test('isDailyGoal', () => {
    expect(isDailyGoal(15)).toBe(true);
    expect(isDailyGoal(0)).toBe(true);
    expect(isDailyGoal(7)).toBe(false);
    expect(isDailyGoal('15')).toBe(false);
  });
  test('goalReachedNow nur beim Abschnitt, der die Schwelle überschreitet', () => {
    const a = sess('2026-12-08', 6, 9);
    const b = sess('2026-12-08', 5, 10);
    const c = sess('2026-12-08', 5, 11);
    const d = sess('2026-12-08', 5, 12);
    const old = sess('2026-12-07', 30);
    expect(goalReachedNow([old, a, b], b, 15)).toBe(false); // 11 Min
    expect(goalReachedNow([old, a, b, c], c, 15)).toBe(true); // 16 Min
    expect(goalReachedNow([old, a, b, c, d], d, 15)).toBe(false); // schon vorher erreicht
    expect(goalReachedNow([old, a, b, c], c, 0)).toBe(false);
  });
  test('goalReachedNow, wenn der Abschnitt noch nicht in der Liste steht', () => {
    expect(goalReachedNow([sess('2026-12-08', 14)], sess('2026-12-08', 1), 15)).toBe(true);
  });
});

describe('Kalender', () => {
  test('monthGrid: Dezember 2026 beginnt an einem Dienstag', () => {
    const w = monthGrid(2026, 11);
    expect(w[0]).toEqual([null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
    expect(w.at(-1)).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', null, null, null]);
    expect(w.flat().filter(Boolean)).toHaveLength(31);
  });
  test('monthGrid: Februar 2027 ohne Lücke am Anfang', () => {
    const w = monthGrid(2027, 1);
    expect(w[0]![0]).toBe('2027-02-01');
    expect(w).toHaveLength(4);
  });
  test('recentMonths über den Jahreswechsel', () => {
    expect(recentMonths('2027-01-15', 3)).toEqual([
      [2026, 10],
      [2026, 11],
      [2027, 0],
    ]);
  });
});
