// Bestwerte (SPEC Phase 6)
import { describe, expect, test } from 'vitest';
import { bestsOf, formatBest, newBests, type BestSession } from '../src/core';

let seq = 0;
function sess(
  stats: Partial<BestSession['stats']> = {},
  bookId = 'zweig',
  date = 1_700_000_000_000 + seq * 60_000,
): BestSession {
  const id = `s${++seq}`;
  return {
    id,
    date,
    bookId,
    bookTitle: bookId === 'zweig' ? 'Die Welt von Gestern' : 'Moby Dick',
    stats: { wpm: 40, accuracy: 0.95, consistency: 70, bestStreak: 50, chars: 300, ...stats },
  };
}

describe('Bestwerte über alle Abschnitte', () => {
  test('höchster Wert je Kennzahl, mit Buch und Datum; Gleichstand behält den früheren', () => {
    const a = sess({ wpm: 50, accuracy: 0.97 });
    const b = sess({ wpm: 45, consistency: 82 }, 'moby');
    const c = sess({ wpm: 50, bestStreak: 210 });
    const bests = bestsOf([a, b, c]);
    expect(bests.wpm).toMatchObject({ value: 50, sessionId: a.id, bookTitle: 'Die Welt von Gestern' });
    expect(bests.accuracy?.value).toBe(0.97);
    expect(bests.consistency).toMatchObject({ value: 82, bookId: 'moby' });
    expect(bests.streak).toMatchObject({ value: 210, sessionId: c.id });
  });

  test('je Buch; kurze Abschnitte zählen nicht, alte ohne Zeichenzahl schon', () => {
    const short = sess({ wpm: 90, chars: 40 });
    const old = sess({ wpm: 55, chars: undefined, bestStreak: undefined, consistency: null });
    const moby = sess({ wpm: 70 }, 'moby');
    expect(bestsOf([short, old, moby], 'zweig').wpm?.value).toBe(55);
    expect(bestsOf([short, old, moby], 'zweig').consistency).toBeUndefined();
    expect(bestsOf([short, old, moby]).wpm?.value).toBe(70);
    expect(bestsOf([])).toEqual({});
  });
});

describe('Neue Bestwerte nach einem Abschnitt', () => {
  const prior = [sess({ wpm: 40 }), sess({ wpm: 44, accuracy: 0.98 }), sess({ wpm: 42 })];

  test('Steigerung insgesamt wird gemeldet, nicht doppelt als Buch-Bestwert', () => {
    const r = newBests(prior, sess({ wpm: 47, accuracy: 0.96 }));
    expect(r).toEqual([{ metric: 'wpm', scope: 'all', value: 47, prev: 44 }]);
  });

  test('Buch-Bestwert, wenn ein anderes Buch insgesamt vorn liegt', () => {
    const others = [...prior, sess({ wpm: 60 }, 'moby'), sess({ wpm: 58 }, 'moby'), sess({ wpm: 59 }, 'moby')];
    const r = newBests(others, sess({ wpm: 50 }));
    expect(r).toEqual([{ metric: 'wpm', scope: 'book', value: 50, prev: 44 }]);
  });

  test('Gleichstand und unsichtbare Steigerung zählen nicht', () => {
    expect(newBests(prior, sess({ wpm: 44.3 }))).toEqual([]);
    expect(newBests(prior, sess({ accuracy: 0.9804 }))).toEqual([]);
    expect(newBests(prior, sess({ accuracy: 0.981 })).map((b) => b.metric)).toEqual(['accuracy']);
  });

  test('erst ab drei zählenden Abschnitten im Bereich; kurzer Abschnitt meldet nichts', () => {
    expect(newBests(prior.slice(0, 2), sess({ wpm: 80 }))).toEqual([]);
    expect(newBests([...prior.slice(0, 2), sess({ wpm: 99, chars: 20 })], sess({ wpm: 80 }))).toEqual([]);
    expect(newBests(prior, sess({ wpm: 80, chars: 50 }))).toEqual([]);
    // im neuen Buch noch zu wenig Abschnitte, insgesamt genug
    expect(newBests(prior, sess({ wpm: 80 }, 'moby'))).toEqual([{ metric: 'wpm', scope: 'all', value: 80, prev: 44 }]);
  });

  test('mehrere Kennzahlen zugleich, in fester Reihenfolge', () => {
    const r = newBests(prior, sess({ wpm: 45, accuracy: 0.99, consistency: 75, bestStreak: 120 }));
    expect(r.map((b) => b.metric)).toEqual(['wpm', 'accuracy', 'consistency', 'streak']);
  });
});

test('Anzeige der Werte', () => {
  expect(formatBest('wpm', 63.6)).toBe('64 WPM');
  expect(formatBest('accuracy', 0.9944)).toBe('99,4 %');
  expect(formatBest('consistency', 86.7)).toBe('87 %');
  expect(formatBest('streak', 212)).toBe('212 Zeichen');
});
