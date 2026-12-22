export type ThemeId =
  | 'indigo-light'
  | 'slate-dark'
  | 'olive-light'
  | 'sunset'
  | 'emerald'
  | 'christmas'
  | 'halloween'
  | 'ocean'
  | 'neon'
  | 'retro';

export type BgStyle = 'solid' | 'gradient' | 'dots' | 'grid';

export type AmbientEffect = 'none' | 'snow' | 'sparkles' | 'embers';

export type QuestionType =
  | 'multiple_choice'
  | 'true_false'
  | 'open_text'
  | 'multi_select'
  | 'closest_to'
  | 'fill_blank'
  | 'ordering'
  | 'geo'
  | 'space_zoom'
  | 'matching'
  /** Opinion vote: options like multiple choice, but no correct answer and no points. */
  | 'poll'
  /** Section intro: `text` is the title, `explanation` the optional body. No answers. */
  | 'title_slide'
  /** Shows the current leaderboard under the title in `text`. No answers. */
  | 'standings_slide';

/** Progressive image reveal mode shown during the question timer. */
export type ImageRevealMode = 'blur' | 'tiles' | 'zoom';

export type ImageRevealIntensity = 'light' | 'medium' | 'intense';

export type QuestionSoundEffect =
  | 'heartbeat'
  | 'drumroll'
  | 'fanfare'
  | 'doublePoints'
  | 'countdown'
  | 'go'
  | 'whoosh'
  | 'timesUp'
  | 'streak'
  | 'joker'
  | 'extend'
  | 'slide'
  | 'podiumStep'
  | 'award'
  | 'pop'
  | 'lock'
  | 'correct'
  | 'wrong';

/** GeoGuessr-style correct location as real-world coordinates. */
export interface GeoPoint {
  lat: number;
  lng: number;
}

/** Scoring rule for Space Zoom questions: everyone scored by speed, or first correct wins immediately. */
export type SpaceZoomMode = 'speed' | 'first_correct';

export type AuthRole = 'super_admin' | 'user';

export interface AuthUser {
  id: number;
  email: string | null;
  username: string;
  playDisplayName?: string | null;
  playAvatar?: string | null;
}

export interface UserAccount {
  id: number;
  email: string;
  username: string;
  is_banned: number;
  created_at: string;
  last_password_change: string | null;
  quiz_count: number;
}

export interface Quiz {
  id: number;
  title: string;
  description: string;
  cover_image?: string | null;
  theme?: ThemeId | null;
  bg_style?: BgStyle | null;
  bg_image?: string | null;
  ambient_effect?: AmbientEffect | null;
  created_at: string;
  question_count: number;
  owner_id?: number | null;
  owner_kind?: 'admin' | 'user';
  owner_email?: string | null;
  owner_username?: string | null;
}

export interface Question {
  id: number;
  quiz_id: number;
  text: string;
  options: string[];
  correct_index: number;
  correct_indices?: number[];
  base_score: number;
  time_sec: number;
  order_index: number;
  image_url?: string;
  image_reveal?: ImageRevealMode | null;
  image_reveal_sec?: number | null;
  image_reveal_tiles?: number | null;
  image_reveal_intensity?: ImageRevealIntensity | null;
  sound_effect?: QuestionSoundEffect | null;
  space_zoom_mode?: SpaceZoomMode | null;
  explanation?: string;
  range_min?: number;
  range_max?: number;
  question_type: QuestionType;
  correct_answer?: string;
  media_url?: string;
  media_type?: 'audio' | 'video';
  blanks?: string[][] | null;
  geo?: GeoPoint | null;
  matches?: string[] | null;
  tags?: string[] | null;
}

export interface Session {
  id: number;
  quiz_id: number;
  pin: string;
  status: 'waiting' | 'active' | 'finished';
  current_question_index: number;
  created_at: string;
  started_at: string | null;
  finished_at: string | null;
  quiz_title?: string;
  player_count?: number;
  hosted_by_user_id?: number | null;
  host_email?: string | null;
  host_username?: string | null;
  presentation_mode?: number;
  choose_quiz_maker?: number;
}

export interface Player {
  id: number;
  session_id: number;
  username: string;
  total_score: number;
  joined_at: string;
}

export interface TeamScoreEntry {
  teamIndex: number;
  name: string;
  color: string;
  totalScore: number;
  memberCount: number;
}

export interface LeaderboardEntry {
  rank: number;
  playerId: number;
  username: string;
  totalScore: number;
  chosenIndex: number | null;
  chosenIndices?: number[] | null;
  chosenText?: string | null;
  chosenNumber?: number | null;
  /** ordering: the items in the order this player arranged them. */
  chosenOrder?: string[] | null;
  /** fill_blank: this player's entry per blank. */
  chosenBlanks?: string[] | null;
  /** geo: where this player dropped their pin (lat/lng). */
  chosenPoint?: { lat: number; lng: number } | null;
  /** matching: this player's submitted left-to-right links (right null if unlinked). */
  chosenPairs?: Array<{ left: string; right: string | null }> | null;
  distance?: number | null;
  isCorrect: boolean;
  questionScore: number;
  avatar?: string;
  teamIndex?: number | null;
}

export interface QuestionPayload {
  questionIndex: number;
  totalQuestions: number;
  questionId: number;
  text: string;
  options: string[];
  timeSec: number;
  /** Remaining seconds — only present on reconnect; absent means use timeSec */
  timeRemaining?: number;
  /** True on the final question when double points (2×) are active. */
  isDoublePoints?: boolean;
  /** True in pure-knowledge mode (no timer, waits for all answers, no speed bonus). */
  untimed?: boolean;
  /** Seconds the question is shown alone before choices + timer appear (0/absent = off). */
  readSec?: number;
  /** Remaining reading seconds — only present on reconnect; absent means use readSec */
  readRemaining?: number;
  imageUrl?: string;
  imageReveal?: ImageRevealMode;
  imageRevealSec?: number;
  imageRevealTiles?: number;
  imageRevealIntensity?: ImageRevealIntensity;
  soundEffect?: QuestionSoundEffect;
  explanation?: string;
  questionType: QuestionType;
  /** space_zoom: target city coordinates [lat, lng] to zoom into from space. */
  geo?: GeoPoint;
  /** space_zoom: scoring mode ('speed' default, or 'first_correct'). */
  spaceZoomMode?: SpaceZoomMode;
  correctAnswer?: string;
  rangeMin?: number;
  rangeMax?: number;
  mediaUrl?: string;
  mediaType?: 'audio' | 'video';
  /** fill_blank: number of blanks the player must fill. */
  blankCount?: number;
  /** matching: the shuffled right column shown during the live question. */
  rightOptions?: string[];
}

/** A non-question slide: stays on screen until the host advances. */
export interface SlidePayload {
  slideId: number;
  slideType: QuestionType;
  title: string;
  body?: string;
  imageUrl?: string;
  /** standings_slide only: the live leaderboard. */
  leaderboard?: LeaderboardEntry[];
  isLast: boolean;
}

export interface QuestionResults {
  questionId: number;
  questionText: string;
  correctIndex: number;
  correctIndices?: number[];
  correctAnswer: string | null;
  /** fill_blank: one representative correct answer per blank. */
  correctBlanks?: string[];
  /** ordering: the items in their correct order. */
  correctOrder?: string[];
  /** matching: the correct left-to-right pairing, in options order. */
  correctPairs?: Array<{ left: string; right: string }>;
  /** geo: the correct point + the map image it applies to. */
  geo?: GeoPoint;
  imageUrl?: string;
  questionType: QuestionType;
  options: string[];
  /** Per-option vote counts (option-based question types only) */
  answerDistribution?: number[];
  explanation?: string;
  rangeMin?: number;
  rangeMax?: number;
  closestRanking?: LeaderboardEntry[];
  leaderboard: LeaderboardEntry[];
  teamLeaderboard?: TeamScoreEntry[];
  showLeaderboard?: boolean;
  isLastQuestion: boolean;
  autoAdvanceSec: number;
  /** Fun between-round callouts computed on the server. */
  callouts?: ResultCallouts;
}

export interface ResultCallouts {
  fastest?: { username: string; avatar?: string; timeSec: number };
  biggestClimb?: { username: string; avatar?: string; delta: number };
  hotStreak?: { username: string; avatar?: string; streak: number };
}

export interface SuperlativeAward {
  id: 'speed' | 'streak' | 'sharp' | 'map';
  title: string;
  username: string;
  avatar?: string;
  stat: string;
}

/** Host-only answer for the live question (presentation mode). */
export type AnswerKey = Pick<
  QuestionResults,
  | 'questionId'
  | 'questionType'
  | 'options'
  | 'correctAnswer'
  | 'correctIndex'
  | 'correctIndices'
  | 'correctBlanks'
  | 'correctOrder'
  | 'correctPairs'
  | 'geo'
  | 'imageUrl'
  | 'rangeMin'
  | 'rangeMax'
  | 'explanation'
>;

/** Lobby/host view of a connected player. */
export interface PlayerInfo {
  id: number;
  username: string;
  totalScore: number;
  avatar?: string;
  teamIndex?: number | null;
}

/** Host-only preview of the upcoming question between rounds. */
export interface NextPreview {
  hasNext: boolean;
  index: number;
  total: number;
  text: string | null;
  mediaType: 'audio' | 'video' | null;
  isSlide: boolean;
}

/** One row of the end-of-game leaderboard. */
export interface FinalLeaderboardEntry {
  rank: number;
  username: string;
  totalScore: number;
  avatar?: string;
  teamIndex?: number | null;
}

export interface GameEndedPayload {
  leaderboard: FinalLeaderboardEntry[];
  teamLeaderboard?: TeamScoreEntry[];
  awards?: SuperlativeAward[];
}

export interface PlayHistoryEntry {
  session_id: number;
  pin: string;
  quiz_title: string;
  status: Session['status'];
  total_score: number;
  player_count: number;
  rank: number;
  started_at: string | null;
  finished_at: string | null;
  created_at: string;
}

export interface ImportQuestion {
  text: string;
  options: string[];
  correctIndex: number;
  correctIndices?: number[];
  baseScore: number;
  timeSec?: number;
  imageUrl?: string;
  imageReveal?: ImageRevealMode;
  imageRevealSec?: number;
  imageRevealTiles?: number;
  imageRevealIntensity?: ImageRevealIntensity;
  soundEffect?: QuestionSoundEffect;
  explanation?: string;
  rangeMin?: number;
  rangeMax?: number;
  questionType?: QuestionType;
  correctAnswer?: string;
  mediaUrl?: string;
  mediaType?: 'audio' | 'video';
  blanks?: string[][];
  geo?: GeoPoint;
  /** space_zoom: scoring mode ('speed' default, or 'first_correct'). */
  spaceZoomMode?: SpaceZoomMode;
  /** matching: correct right-hand item per `options[i]` (left item), 2-6 pairs. */
  matches?: string[];
  tags?: string[];
}

export interface ImportPayload {
  title: string;
  description?: string;
  coverImage?: string;
  /** The language the quiz is authored in (locale code, e.g. "fr"). Defaults to French. */
  language?: string;
  theme?: ThemeId | null;
  bgStyle?: BgStyle | null;
  bgImage?: string | null;
  ambientEffect?: AmbientEffect | null;
  questions: ImportQuestion[];
}

/** One question's translated display text for a given locale. */
export interface QuizTranslationQuestion {
  text: string;
  options: string[];
  matches?: string[];
  explanation?: string;
}

export interface QuizTranslationPayload {
  locale: string;
  questions: QuizTranslationQuestion[];
}

/** Lobby intro shown to players on the waiting screen before the game starts. */
export interface QuizIntro {
  title: string;
  subtitle: string;
  coverImage: string | null;
  tags: Array<[string, number]>;
  questionCount: number;
  typeCounts: Array<[QuestionType, number]>;
  totalTimeSec: number;
  theme?: ThemeId | null;
  bgStyle?: BgStyle | null;
  bgImage?: string | null;
  ambientEffect?: AmbientEffect | null;
}

export interface GameSettings {
  baseScore?: number;
  streakBonusEnabled?: boolean;
  streakBonusBase?: number;
  showLeaderboardAfterQuestion?: boolean;
  /** Optional Team Mode: 0/undefined = solo, 2–4 = split players into teams. */
  teamCount?: number;
  /** Optional per-game override for results auto-advance seconds (0 = manual). */
  resultsAutoAdvanceSec?: number;
  /** Pure knowledge mode: no countdown timer, waits for everyone to answer, no speed bonus. */
  untimedMode?: boolean;
  jokersEnabled: { pass: boolean; fiftyFifty: boolean };
}

export interface AppConfig {
  port: number;
  appName: string;
  appSubtitle: string;
  allowedDomain?: string;
  questionTimeSec: number;
  defaultBaseScore: number;
  speedBonusMax: number;
  speedBonusMin: number;
  maxPlayersPerSession: number;
  showLeaderboardAfterQuestion: boolean;
  streakBonusEnabled: boolean;
  streakMinimum: number;
  streakBonusBase: number;
  resultsAutoAdvanceSec: number;
  questionReadSec?: number;
  publicUrl: string;
  defaultTheme?: ThemeId;
}
