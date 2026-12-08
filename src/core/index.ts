export { IDLE_CAP, matches } from './match';
export { prepare, segment, wc, type Prepared, type Section } from './text';
export {
  Session,
  series,
  type BackspaceEvent,
  type CharState,
  type KeyEvent,
  type LogEvent,
  type SessionStats,
} from './session';
export {
  addProfiles,
  analyze,
  charClass,
  emptyProfile,
  hint,
  mergeProfile,
  type Analysis,
  type Profile,
} from './analysis';
export {
  assembleChapters,
  chapterOf,
  chapterRange,
  type Book,
  type BookSource,
  type Chapter,
  type RawChapter,
} from './book';
export { findRare, isTypable, replaceRare, replacementFor, type RareChar } from './rare';
export { cleanParagraph, normalize } from './text';
export {
  coverStyle,
  coverSvg,
  DEFAULT_LAYOUTS,
  isCoverChoice,
  LAYOUT_NAMES,
  LAYOUTS,
  PALETTES,
  randomCover,
  type CoverChoice,
  type Layout,
} from './cover';
export {
  adjacent,
  areNeighbors,
  describeStrokes,
  FINGER_NAMES,
  fingerLabel,
  HAND_NAMES,
  KEYS,
  keyOf,
  neighbors,
  SPACE,
  strokesFor,
  type Finger,
  type Hand,
  type Key,
  type Row,
  type Stroke,
} from './keyboard';
export { classifyErrors, countErrorKinds, ERROR_KIND_NAMES, type ClassifiedError, type ErrorKind } from './errors';
export { median, smoothRate, wilson } from './stats';
export {
  analyzeFingers,
  fingerAdvice,
  type FingerAnalysis,
  type FingerOptions,
  type GroupStat,
  type KeyStat,
} from './fingers';
export {
  analyzeRhythm,
  dailyTrend,
  rhythmAdvice,
  scanLog,
  type DayPoint,
  type Rhythm,
  type RhythmOptions,
  type RhythmSession,
  type RhythmSink,
  type SlowGroup,
} from './rhythm';
export {
  buildTraining,
  DEFAULT_TARGETS,
  pickSentences,
  seeded,
  sentencesOf,
  trainingTargets,
  wordDrill,
  wordsOf,
  type Target,
  type TrainingSection,
} from './training';
export {
  DIGEST_VERSION,
  digestOf,
  emptyDigest,
  isDigest,
  sumDigests,
  type Digest,
  type Third,
  type Timing,
} from './digest';
export {
  changeParts,
  compareDigests,
  compareWeeks,
  describeChange,
  weekWindows,
  type Change,
  type ChangeDim,
  type ChangeMetric,
  type Overall,
  type ProgressOptions,
  type ProgressReport,
} from './progress';
export {
  BEST_DEFAULTS,
  BEST_METRICS,
  BEST_NAMES,
  bestsOf,
  eligible,
  formatBest,
  metricValue,
  newBests,
  shown,
  type BestEntry,
  type BestMetric,
  type BestOptions,
  type Bests,
  type BestSession,
  type NewBest,
} from './bests';
