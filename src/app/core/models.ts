import { I18nKey } from './i18n';

// Modelos de dominio de la app (tipado estricto, sin dependencias)

export type EmotionId =
  | 'enfado' | 'tristeza' | 'ansiedad' | 'miedo' | 'celos'
  | 'culpa' | 'verguenza' | 'soledad' | 'calma' | 'alegria';

export interface EmotionDef {
  id: EmotionId;
  /** Color suave para puntos y barras */
  color: string;
  /** true si es una emoción agradable (no cuenta como "cadena difícil") */
  positive: boolean;
}

export const EMOTIONS: readonly EmotionDef[] = [
  { id: 'enfado', color: '#d9826b', positive: false },
  { id: 'tristeza', color: '#7d9cc4', positive: false },
  { id: 'ansiedad', color: '#c9a55c', positive: false },
  { id: 'miedo', color: '#9b87b8', positive: false },
  { id: 'celos', color: '#8fb07a', positive: false },
  { id: 'culpa', color: '#b98aa0', positive: false },
  { id: 'verguenza', color: '#c79b8b', positive: false },
  { id: 'soledad', color: '#8aa5a8', positive: false },
  { id: 'calma', color: '#9cc3b0', positive: true },
  { id: 'alegria', color: '#e3bf6f', positive: true },
];

export const emotionKey = (id: EmotionId): I18nKey => `emotion.${id}`;

export const emotionById = (id: EmotionId): EmotionDef =>
  EMOTIONS.find((e) => e.id === id) ?? EMOTIONS[0];

// Los valores predefinidos se guardan como claves de traducción (p. ej. 'trigger.social'),
// así se muestran en el idioma elegido. Los que añade la usuaria se guardan como texto.
export const DEFAULT_TRIGGERS: readonly I18nKey[] = [
  'trigger.social', 'trigger.noReply', 'trigger.memory', 'trigger.withOther', 'trigger.message', 'trigger.aloneNight',
];

/** Reacciones sugeridas. Las de HEALTHY_REACTIONS cuentan como "cadena cortada" */
export const DEFAULT_REACTIONS: readonly I18nKey[] = [
  'reaction.replyBadly', 'reaction.insist', 'reaction.checkSocial', 'reaction.isolate',
  'reaction.cry', 'reaction.talk', 'reaction.breathe', 'reaction.journal',
];

export const HEALTHY_REACTIONS: ReadonlySet<string> = new Set<I18nKey>([
  'reaction.talk', 'reaction.breathe', 'reaction.journal',
]);

/** Señales de abandono que se pueden marcar en un registro */
export const ABANDONMENT_SIGNALS: readonly I18nKey[] = [
  'signal.fearLeaving', 'signal.needCheck', 'signal.notEnough', 'signal.ignored', 'signal.needConfirm',
];

export interface EmotionEntry {
  id: string;
  createdAt: string; // ISO
  emotion: EmotionId;
  intensity: number; // 1-10
  tags: string[];
  /** Disparadores (puede haber varios) */
  triggers: string[];
  thought: string | null;
  /** Reacciones (puede haber varias) */
  reactions: string[];
  abandonment: string[];
  sleepHours: number | null;
  note: string | null;
  /** true si se usó la pausa antes de reaccionar */
  paused: boolean;
}

export interface JournalEntry {
  id: string;
  createdAt: string;
  emotion: EmotionId | null;
  prompt: string;
  text: string;
}

export const newId = (): string => crypto.randomUUID();
