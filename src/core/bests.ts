// Bestwerte (SPEC Phase 6): persönliche Bestwerte insgesamt und je Buch aus den gespeicherten Kennzahlen der
// Abschnitte. Rohdaten sind nicht nötig, deshalb zählen alle Abschnitte seit dem ersten.

export type BestMetric = 'wpm' | 'accuracy' | 'consistency' | 'streak';

export const BEST_METRICS: readonly BestMetric[] = ['wpm', 'accuracy', 'consistency', 'streak'];

export const BEST_NAMES: Record<BestMetric, string> = {
  wpm: 'WPM netto',
  accuracy: 'Genauigkeit',
  consistency: 'Gleichmäßigkeit',
  streak: 'Fehlerfreie Serie',
};

/** Was die Auswertung von einem Abschnitt braucht (passt zu SessionRecord). */
export interface BestSession {
  id: string;
  date: number;
  bookId: string;
  bookTitle: string;
  stats: {
    wpm: number;
    accuracy: number;
    consistency: number | null;
    bestStreak?: number;
    chars?: number;
  };
}

export interface BestEntry {
  metric: BestMetric;
  value: number;
  date: number;
  bookId: string;
  bookTitle: string;
  sessionId: string;
}

export type Bests = Partial<Record<BestMetric, BestEntry>>;

export interface NewBest {
  metric: BestMetric;
  /** all = insgesamt, book = in diesem Buch */
  scope: 'all' | 'book';
  value: number;
  prev: number;
}

export interface BestOptions {
  /** Kürzere Abschnitte zählen nicht: Wenige Zeichen ergeben zufällige Spitzenwerte. */
  minChars: number;
  /** Ein Bestwert wird erst gemeldet, wenn es vorher so viele zählende Abschnitte im selben Bereich gab. */
  minPrior: number;
}

export const BEST_DEFAULTS: BestOptions = { minChars: 100, minPrior: 3 };

/** Zählt der Abschnitt für Bestwerte? Alte Sessions ohne Zeichenzahl zählen mit. */
export const eligible = (s: { stats: { chars?: number } }, o: BestOptions = BEST_DEFAULTS): boolean =>
  s.stats.chars === undefined || s.stats.chars >= o.minChars;

export function metricValue(s: BestSession, m: BestMetric): number | null {
  const st = s.stats;
  const v =
    m === 'wpm' ? st.wpm : m === 'accuracy' ? st.accuracy : m === 'consistency' ? st.consistency : st.bestStreak;
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

/** Bestwerte über die angegebenen Abschnitte, optional nur eines Buchs. Bei Gleichstand gilt der frühere. */
export function bestsOf(sessions: readonly BestSession[], bookId?: string, o: BestOptions = BEST_DEFAULTS): Bests {
  const out: Bests = {};
  for (const s of sessions) {
    if ((bookId !== undefined && s.bookId !== bookId) || !eligible(s, o)) continue;
    for (const m of BEST_METRICS) {
      const v = metricValue(s, m);
      if (v === null) continue;
      const cur = out[m];
      if (!cur || v > cur.value)
        out[m] = { metric: m, value: v, date: s.date, bookId: s.bookId, bookTitle: s.bookTitle, sessionId: s.id };
    }
  }
  return out;
}

/** Zählende Abschnitte (insgesamt bzw. im Buch) */
const countEligible = (sessions: readonly BestSession[], o: BestOptions, bookId?: string): number =>
  sessions.filter((s) => (bookId === undefined || s.bookId === bookId) && eligible(s, o)).length;

/**
 * Welche Bestwerte bricht `rec` gegenüber den früheren Abschnitten `prior`? Nur sichtbare Steigerungen zählen.
 * Ist ein Wert insgesamt neu, wird er nicht zusätzlich als Buch-Bestwert genannt.
 */
export function newBests(prior: readonly BestSession[], rec: BestSession, o: BestOptions = BEST_DEFAULTS): NewBest[] {
  if (!eligible(rec, o)) return [];
  const out: NewBest[] = [];
  const scopes: [NewBest['scope'], string | undefined][] = [
    ['all', undefined],
    ['book', rec.bookId],
  ];
  const seen = new Set<BestMetric>();
  for (const [scope, bookId] of scopes) {
    if (countEligible(prior, o, bookId) < o.minPrior) continue;
    const bests = bestsOf(prior, bookId, o);
    for (const m of BEST_METRICS) {
      const v = metricValue(rec, m);
      const b = bests[m];
      if (v === null || !b || shown(m, v) <= shown(m, b.value) || seen.has(m)) continue;
      seen.add(m);
      out.push({ metric: m, scope, value: v, prev: b.value });
    }
  }
  return out;
}

/** Wert in der angezeigten Genauigkeit (wie in der Ergebniskarte): Ein Bestwert muss sichtbar besser sein. */
export const shown = (m: BestMetric, v: number): number =>
  m === 'accuracy' ? Math.round(v * 1000) / 10 : Math.round(v);

/** Wert für die Anzeige: „64 WPM“, „99,4 %“, „87 %“, „212 Zeichen“ */
export function formatBest(m: BestMetric, v: number): string {
  if (m === 'wpm') return `${shown(m, v)} WPM`;
  if (m === 'accuracy') return `${shown(m, v).toFixed(1).replace('.', ',')} %`;
  if (m === 'consistency') return `${shown(m, v)} %`;
  return `${shown(m, v)} Zeichen`;
}
