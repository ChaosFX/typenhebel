// Meilensteine und Freischaltungen (SPEC Phase 6)
import { describe, expect, test } from 'vitest';
import {
  isUnlocked,
  kindProgress,
  milestoneState,
  MILESTONES,
  newMilestones,
  remaining,
  strokesOf,
  type MilestoneBook,
  type MilestoneSession,
} from '../src/core';

const DAY = 86_400_000;
const T0 = new Date(2026, 10, 2, 10).getTime();
let seq = 0;
function sess(o: Partial<Omit<MilestoneSession, 'stats'>> & { stats?: Partial<MilestoneSession['stats']> } = {}) {
  const { stats, ...rest } = o;
  return {
    id: `s${++seq}`,
    date: T0 + seq * 60_000,
    bookId: 'zweig',
    bookTitle: 'Die Welt von Gestern',
    section: 0,
    ...rest,
    stats: { wpm: 40, raw: 42, accuracy: 0.9, errors: 3, durationMs: 60_000, total: 210, chars: 200, ...stats },
  };
}
const ids = (xs: { milestone: { id: string } }[]) => xs.map((r) => r.milestone.id);

describe('Meilensteine', () => {
  test('erster Abschnitt, Anschläge und Übungstage, jeweils mit dem Tag des Erreichens', () => {
    const a = sess({ date: T0, stats: { total: 6000 } });
    const b = sess({ date: T0 + DAY, stats: { total: 5000 } });
    const st = milestoneState([b, a], []);
    expect(ids(st.reached)).toEqual(['sessions-1', 'strokes-10000']);
    expect(st.reached[0]).toMatchObject({ date: a.date, sessionId: a.id });
    expect(st.reached[1]).toMatchObject({ date: b.date, sessionId: b.id });
    expect(st.counters).toMatchObject({ sessions: 2, strokes: 11000, days: 2 });
  });

  test('alte Sessions ohne Anschlagzahl: aus Brutto-Tempo und Dauer geschätzt', () => {
    expect(strokesOf(sess({ stats: { total: undefined, raw: 40, durationMs: 90_000 } }))).toBe(300);
  });

  test('fehlerfrei und Tempo zählen nur ab 100 Zeichen; Tempo nur ab 95 % Genauigkeit', () => {
    const st = milestoneState(
      [
        sess({ stats: { errors: 0, accuracy: 1, wpm: 90, chars: 60 } }),
        sess({ stats: { errors: 2, accuracy: 0.94, wpm: 70 } }),
        sess({ stats: { errors: 0, accuracy: 1, wpm: 49.6 } }),
      ],
      [],
    );
    expect(st.counters.perfect).toBe(1);
    expect(st.counters.wpm).toBe(50);
    expect(ids(st.reached)).toEqual(['sessions-1', 'perfect-1', 'wpm-30', 'wpm-40', 'wpm-50']);
  });

  test('Kapitel und Bücher: alle Abschnitte getippt, egal in welcher Reihenfolge; unbekannte Bücher zählen nicht', () => {
    const book: MilestoneBook = { id: 'zweig', sectionCount: 5, chapters: [{ sectionStart: 0 }, { sectionStart: 2 }] };
    const order = [2, 0, 3, 0, 1, 4];
    const st = milestoneState(
      [...order.map((section) => sess({ section })), sess({ bookId: 'fremd', section: 0 })],
      [book],
    );
    expect(st.counters.chapters).toBe(2);
    expect(st.counters.books).toBe(1);
    const chap = st.reached.find((r) => r.milestone.id === 'chapters-1')!;
    const bookDone = st.reached.find((r) => r.milestone.id === 'books-1')!;
    // Kapitel 1 (Abschnitte 0–1) ist mit dem fünften Abschnitt fertig, das Buch mit dem sechsten
    expect(chap.date).toBeLessThan(bookDone.date);
    // Buch ohne Kapitel: nur das Buch zählt
    const plain = milestoneState(
      [sess({ bookId: 'p' }), sess({ bookId: 'p', section: 1 })],
      [{ id: 'p', sectionCount: 2 }],
    );
    expect(plain.counters).toMatchObject({ chapters: 0, books: 1 });
  });

  test('neue Meilensteine nach einem Abschnitt und Freischaltung der Erika bei 50.000 Anschlägen', () => {
    const prior = [sess({ stats: { total: 49_900 } })];
    const before = milestoneState(prior, []);
    expect(isUnlocked(before, 'erika')).toBe(false);
    const after = milestoneState([...prior, sess({ stats: { total: 200 } })], []);
    const fresh = newMilestones(before, after);
    expect(fresh.map((x) => x.id)).toEqual(['strokes-50000']);
    expect(fresh[0]!.unlock).toBe('erika');
    expect(isUnlocked(after, 'erika')).toBe(true);
  });

  test('mehrere Meilensteine einer Art auf einmal: nur der höchste, Freischaltungen bleiben', () => {
    const before = milestoneState([sess({ stats: { total: 9000, accuracy: 0.97, wpm: 32 } })], []);
    const after = milestoneState(
      [
        sess({ stats: { total: 9000, accuracy: 0.97, wpm: 32 } }),
        sess({ stats: { total: 300_000, errors: 0, accuracy: 1, wpm: 61 } }),
      ],
      [],
    );
    expect(newMilestones(before, after).map((x) => x.id)).toEqual([
      'strokes-50000',
      'strokes-250000',
      'perfect-1',
      'wpm-60',
    ]);
  });

  test('Stand je Art: zuletzt erreicht und als Nächstes', () => {
    const st = milestoneState([sess({ stats: { total: 12_000, accuracy: 0.97 } })], []);
    const p = kindProgress(st);
    const strokes = p.find((x) => x.kind === 'strokes')!;
    expect(strokes.last?.milestone.id).toBe('strokes-10000');
    expect(strokes.next?.id).toBe('strokes-50000');
    expect(remaining(strokes)).toBe('noch 38.000');
    const wpm = p.find((x) => x.kind === 'wpm')!;
    expect(wpm.last?.milestone.id).toBe('wpm-40');
    expect(wpm.next?.id).toBe('wpm-50');
    expect(remaining(wpm)).toBe('bisher 40 WPM');
    expect(p.find((x) => x.kind === 'books')!.last).toBeNull();
  });

  test('Kennungen sind eindeutig und je Art aufsteigend', () => {
    expect(new Set(MILESTONES.map((x) => x.id)).size).toBe(MILESTONES.length);
    for (let i = 1; i < MILESTONES.length; i++) {
      const [a, b] = [MILESTONES[i - 1]!, MILESTONES[i]!];
      if (a.kind === b.kind) expect(b.threshold).toBeGreaterThan(a.threshold);
    }
  });
});
