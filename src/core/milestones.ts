// Meilensteine und Freischaltungen (SPEC Phase 6): aus den gespeicherten Abschnitten in zeitlicher Reihenfolge
// ermittelt, mit dem Tag, an dem sie erreicht wurden. Nichts davon wird eigens gespeichert; Export und Import
// nehmen die Meilensteine über die Abschnitte mit.
import { BEST_DEFAULTS, eligible, shown } from './bests';
import { dayKey } from './rhythm';

export type MilestoneKind = 'sessions' | 'strokes' | 'perfect' | 'days' | 'wpm' | 'chapters' | 'books';

/** Was ein Meilenstein freischalten kann */
export type UnlockId = 'erika';

export interface Unlock {
  id: UnlockId;
  title: string;
  /** Wo man die Freischaltung findet */
  where: string;
}

export const UNLOCKS: Record<UnlockId, Unlock> = {
  erika: { id: 'erika', title: 'Schreibmaschine Erika 5', where: 'in den Einstellungen unter „Maschine“' },
};

export interface Milestone {
  id: string;
  kind: MilestoneKind;
  threshold: number;
  title: string;
  unlock?: UnlockId;
}

/** Mindestgenauigkeit für Tempo-Meilensteine: Genauigkeit geht vor (SPEC §1) */
export const WPM_MIN_ACCURACY = 0.95;

export const KIND_NAMES: Record<MilestoneKind, string> = {
  sessions: 'Abschnitte',
  strokes: 'Anschläge',
  perfect: 'Fehlerfreie Abschnitte',
  days: 'Übungstage',
  wpm: 'Tempo',
  chapters: 'Kapitel',
  books: 'Bücher',
};

const num = (n: number): string => n.toLocaleString('de-DE');

function m(kind: MilestoneKind, threshold: number, title: string, unlock?: UnlockId): Milestone {
  return { id: `${kind}-${threshold}`, kind, threshold, title, ...(unlock ? { unlock } : {}) };
}

/** Alle Meilensteine, je Art aufsteigend */
export const MILESTONES: readonly Milestone[] = [
  m('sessions', 1, 'Erster Abschnitt'),
  ...[10, 50, 100, 250, 500, 1000].map((n) => m('sessions', n, `${num(n)} Abschnitte`)),
  m('strokes', 10_000, '10.000 Anschläge'),
  m('strokes', 50_000, '50.000 Anschläge', 'erika'),
  ...[100_000, 250_000, 500_000].map((n) => m('strokes', n, `${num(n)} Anschläge`)),
  m('strokes', 1_000_000, 'Eine Million Anschläge'),
  m('perfect', 1, 'Erster fehlerfreier Abschnitt'),
  ...[10, 50, 100].map((n) => m('perfect', n, `${num(n)} fehlerfreie Abschnitte`)),
  ...[7, 30, 100, 365].map((n) => m('days', n, `${num(n)} Übungstage`)),
  ...[30, 40, 50, 60, 70, 80].map((n) => m('wpm', n, `${n} WPM bei 95 % Genauigkeit`)),
  m('chapters', 1, 'Erstes Kapitel durchgetippt'),
  ...[10, 50].map((n) => m('chapters', n, `${n} Kapitel durchgetippt`)),
  m('books', 1, 'Erstes Buch durchgetippt'),
  m('books', 3, 'Drei Bücher durchgetippt'),
];

export interface MilestoneSession {
  id: string;
  date: number;
  bookId: string;
  bookTitle: string;
  section: number;
  stats: {
    wpm: number;
    raw: number;
    accuracy: number;
    errors: number;
    durationMs: number;
    total?: number;
    chars?: number;
  };
}

/** Buch mit Aufbau, damit sich durchgetippte Kapitel und Bücher erkennen lassen */
export interface MilestoneBook {
  id: string;
  sectionCount: number;
  chapters?: { sectionStart: number }[];
}

export interface Reached {
  milestone: Milestone;
  date: number;
  sessionId: string;
}

export interface MilestoneState {
  reached: Reached[];
  /** Stand je Art: Anzahl bzw. bestes Tempo */
  counters: Record<MilestoneKind, number>;
}

/** Anschläge eines Abschnitts; alte Sessions ohne Zählung aus Brutto-Tempo und Dauer geschätzt */
export const strokesOf = (s: MilestoneSession): number =>
  s.stats.total ?? Math.round((s.stats.raw * 5 * s.stats.durationMs) / 60_000);

/**
 * Meilensteine aus den Abschnitten. `books` liefert den Aufbau der Bücher; Demotext und Training zählen nicht
 * für Kapitel und Bücher (sie werden hier gar nicht erst übergeben).
 */
export function milestoneState(sessions: readonly MilestoneSession[], books: readonly MilestoneBook[]): MilestoneState {
  const counters: Record<MilestoneKind, number> = {
    sessions: 0,
    strokes: 0,
    perfect: 0,
    days: 0,
    wpm: 0,
    chapters: 0,
    books: 0,
  };
  const reached: Reached[] = [];
  const open = [...MILESTONES];
  const days = new Set<string>();
  const byId = new Map(books.map((b) => [b.id, b]));
  /** je Buch: getippte Abschnitte, fertige Kapitel, Buch fertig */
  const doneSecs = new Map<string, Set<number>>();
  const doneChaps = new Map<string, Set<number>>();
  const doneBooks = new Set<string>();

  const sorted = [...sessions].sort((a, b) => a.date - b.date);
  for (const s of sorted) {
    counters.sessions++;
    counters.strokes += strokesOf(s);
    if (eligible(s, BEST_DEFAULTS)) {
      if (s.stats.errors === 0) counters.perfect++;
      if (s.stats.accuracy >= WPM_MIN_ACCURACY) counters.wpm = Math.max(counters.wpm, shown('wpm', s.stats.wpm));
    }
    days.add(dayKey(s.date));
    counters.days = days.size;

    const book = byId.get(s.bookId);
    if (book && s.section >= 0 && s.section < book.sectionCount) {
      const secs = doneSecs.get(book.id) ?? new Set<number>();
      doneSecs.set(book.id, secs);
      secs.add(s.section);
      const chs = book.chapters ?? [];
      if (chs.length > 1) {
        let k = 0;
        while (k + 1 < chs.length && chs[k + 1]!.sectionStart <= s.section) k++;
        const start = chs[k]!.sectionStart;
        const end = chs[k + 1]?.sectionStart ?? book.sectionCount;
        const cs = doneChaps.get(book.id) ?? new Set<number>();
        doneChaps.set(book.id, cs);
        let all = true;
        for (let i = start; i < end && all; i++) all = secs.has(i);
        if (all && !cs.has(k)) {
          cs.add(k);
          counters.chapters++;
        }
      }
      if (!doneBooks.has(book.id) && secs.size === book.sectionCount) {
        doneBooks.add(book.id);
        counters.books++;
      }
    }

    for (let i = 0; i < open.length;) {
      const ms = open[i]!;
      if (counters[ms.kind] >= ms.threshold) {
        reached.push({ milestone: ms, date: s.date, sessionId: s.id });
        open.splice(i, 1);
      } else i++;
    }
  }
  return { reached, counters };
}

/**
 * Meilensteine aus `after`, die in `before` noch fehlten. Je Art nur der höchste (ein Sprung von 30 auf 80 WPM
 * nennt nur „80 WPM“), außer die übersprungenen bringen eine Freischaltung.
 */
export function newMilestones(before: MilestoneState, after: MilestoneState): Milestone[] {
  const had = new Set(before.reached.map((r) => r.milestone.id));
  const fresh = after.reached.filter((r) => !had.has(r.milestone.id)).map((r) => r.milestone);
  return fresh.filter((x) => x.unlock || !fresh.some((y) => y.kind === x.kind && y.threshold > x.threshold));
}

export const isUnlocked = (st: MilestoneState, id: UnlockId): boolean =>
  st.reached.some((r) => r.milestone.unlock === id);

/** Meilenstein, der eine Freischaltung bringt */
export const unlockMilestone = (id: UnlockId): Milestone => MILESTONES.find((x) => x.unlock === id)!;

export interface KindProgress {
  kind: MilestoneKind;
  /** höchster erreichter Meilenstein dieser Art */
  last: Reached | null;
  /** nächster Meilenstein dieser Art, null wenn alle erreicht */
  next: Milestone | null;
  current: number;
}

/** Je Art: zuletzt erreicht und als Nächstes, in fester Reihenfolge */
export function kindProgress(st: MilestoneState): KindProgress[] {
  const kinds = Object.keys(KIND_NAMES) as MilestoneKind[];
  const got = new Set(st.reached.map((r) => r.milestone.id));
  return kinds.map((kind) => {
    const mine = st.reached.filter((r) => r.milestone.kind === kind);
    return {
      kind,
      last: mine.at(-1) ?? null,
      next: MILESTONES.find((x) => x.kind === kind && !got.has(x.id)) ?? null,
      current: st.counters[kind],
    };
  });
}

/** „noch 12.345 Anschläge“ bzw. „bisher 47 WPM“ */
export function remaining(p: KindProgress): string {
  if (!p.next) return '';
  if (p.kind === 'wpm') return `bisher ${p.current} WPM`;
  const left = p.next.threshold - p.current;
  return `noch ${num(left)}`;
}
