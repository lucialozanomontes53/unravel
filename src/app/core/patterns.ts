// Detector de patrones: funciones puras, fáciles de testear y de usar dentro de `computed`.
import { I18nKey } from './i18n';
import { EmotionEntry, EmotionId, HEALTHY_REACTIONS, emotionById } from './models';

export interface Chain {
  key: string;
  trigger: string;
  emotion: EmotionId;
  reaction: string;
  count: number;
  avgIntensity: number;
  lastAt: string;
  /** Franja horaria más habitual */
  usualTime: TimeBand;
  /** true si la reacción ayuda (cadena "sana") */
  healthy: boolean;
}

export type TimeBand = 'madrugada' | 'mañana' | 'tarde' | 'noche';

export const timeBand = (iso: string): TimeBand => {
  const h = new Date(iso).getHours();
  if (h < 6) return 'madrugada';
  if (h < 13) return 'mañana';
  if (h < 20) return 'tarde';
  return 'noche';
};

const norm = (s: string): string => s.trim().toLowerCase();

const mode = <T>(items: T[]): T => {
  const counts = new Map<T, number>();
  for (const i of items) counts.set(i, (counts.get(i) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
};

const avg = (ns: number[]): number => (ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : 0);

/**
 * Agrupa registros por cadena disparador → emoción → reacción.
 * Un registro con varios disparadores o reacciones cuenta en cada combinación.
 */
export function detectChains(entries: EmotionEntry[], minCount = 2): Chain[] {
  const groups = new Map<string, { trigger: string; reaction: string; list: EmotionEntry[] }>();
  for (const e of entries) {
    for (const t of e.triggers) {
      for (const r of e.reactions) {
        const key = `${norm(t)}|${e.emotion}|${norm(r)}`;
        const g = groups.get(key) ?? { trigger: t.trim(), reaction: r.trim(), list: [] };
        g.list.push(e);
        groups.set(key, g);
      }
    }
  }
  return [...groups.entries()]
    .filter(([, g]) => g.list.length >= minCount)
    .map(([key, g]) => {
      const sorted = [...g.list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return {
        key,
        trigger: g.trigger,
        emotion: sorted[0].emotion,
        reaction: g.reaction,
        count: g.list.length,
        avgIntensity: Math.round(avg(g.list.map((e) => e.intensity)) * 10) / 10,
        lastAt: sorted[0].createdAt,
        usualTime: mode(g.list.map((e) => timeBand(e.createdAt))),
        healthy: HEALTHY_REACTIONS.has(g.reaction),
      };
    })
    .sort((a, b) => Number(a.healthy) - Number(b.healthy) || b.count - a.count);
}

export interface TriggerHistory {
  trigger: string;
  times: number;
  /** Reacciones difíciles más repetidas tras este disparador */
  reactions: { reaction: string; count: number }[];
  emotions: { emotion: EmotionId; count: number }[];
}

/** Qué ha pasado las otras veces con este disparador (para la pausa antes de reaccionar). */
export function triggerHistory(entries: EmotionEntry[], trigger: string): TriggerHistory | null {
  const t = norm(trigger);
  if (!t) return null;
  const list = entries.filter((e) => e.triggers.some((x) => norm(x) === t));
  if (list.length === 0) return null;
  const count = <K extends string>(keys: K[]) => {
    const m = new Map<K, number>();
    keys.forEach((k) => m.set(k, (m.get(k) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  };
  return {
    trigger: trigger.trim(),
    times: list.length,
    reactions: count(
      list.flatMap((e) => e.reactions).filter((r) => !HEALTHY_REACTIONS.has(r)),
    ).map(([reaction, c]) => ({ reaction, count: c })),
    emotions: count(list.map((e) => e.emotion)).map(([emotion, c]) => ({ emotion, count: c })),
  };
}

// Frases que suelen acompañar a estas sensaciones de fondo (se buscan en el pensamiento y la nota)
const ABANDONMENT_PHRASES: readonly RegExp[] = [
  /no soy suficiente/, /no valgo/, /no puedo más/, /no llego a todo/, /todo me sale mal/,
  /soy un desastre/, /estoy sola/, /nadie me/, /no le importo/, /me ignora/,
  /me va a dejar/, /se va a ir/, /me ha olvidado/, /ya no me quiere/, /me reemplaz/, /me sustitu/, /prefiere a otra/,
  // inglés
  /not enough/, /can'?t do this/, /i'?m a mess/, /everything goes wrong/, /i'?m alone/,
  /nobody/, /no one/, /ignor(es|ing) me/, /going to leave/, /will leave me/, /doesn'?t care/,
  /forgot(ten)? me/, /doesn'?t love me/, /replac(e|ed|ing) me/,
];

export function abandonmentScore(e: EmotionEntry): number {
  const text = norm(`${e.thought ?? ''} ${e.note ?? ''}`);
  const phrases = ABANDONMENT_PHRASES.filter((r) => r.test(text)).length;
  return e.abandonment.length + phrases;
}

export interface AbandonmentSummary {
  /** Registros de los últimos `days` días con alguna señal */
  recentCount: number;
  /** Señales más frecuentes en total */
  topSignals: { signal: string; count: number }[];
  /** true si se acumulan (3+ registros en la ventana) */
  alert: boolean;
  totalWithSignals: number;
}

export function abandonmentSummary(entries: EmotionEntry[], now = new Date(), days = 7): AbandonmentSummary {
  const since = now.getTime() - days * 86_400_000;
  const flagged = entries.filter((e) => abandonmentScore(e) > 0);
  const recent = flagged.filter((e) => new Date(e.createdAt).getTime() >= since);
  const m = new Map<string, number>();
  flagged.forEach((e) => e.abandonment.forEach((s) => m.set(s, (m.get(s) ?? 0) + 1)));
  return {
    recentCount: recent.length,
    topSignals: [...m.entries()].sort((a, b) => b[1] - a[1]).map(([signal, count]) => ({ signal, count })),
    alert: recent.length >= 3,
    totalWithSignals: flagged.length,
  };
}

export interface ContextInsight {
  label: I18nKey;
  labelParams?: Record<string, string | number>;
  detail: I18nKey;
  detailParams?: Record<string, string | number>;
  /** Día de la semana (0 = domingo) cuando aplica; la vista lo formatea según el idioma */
  weekday?: number;
}

/** Cómo influyen la hora, el día y el sueño en los registros difíciles. */
export function contextInsights(entries: EmotionEntry[]): ContextInsight[] {
  const hard = entries.filter((e) => !emotionById(e.emotion).positive);
  if (hard.length < 3) return [];
  const out: ContextInsight[] = [];

  const band = mode(hard.map((e) => timeBand(e.createdAt)));
  const bandShare = hard.filter((e) => timeBand(e.createdAt) === band).length / hard.length;
  if (bandShare >= 0.4) {
    out.push({ label: 'ctx.band', labelParams: { band }, detail: 'ctx.bandDetail', detailParams: { pct: Math.round(bandShare * 100) } });
  }

  const day = mode(hard.map((e) => new Date(e.createdAt).getDay()));
  const dayCount = hard.filter((e) => new Date(e.createdAt).getDay() === day).length;
  if (dayCount >= 2 && dayCount / hard.length >= 0.25) {
    out.push({ label: 'ctx.day', weekday: day, detail: 'ctx.dayDetail', detailParams: { n: dayCount } });
  }

  const withSleep = entries.filter((e) => e.sleepHours !== null && !emotionById(e.emotion).positive);
  const low = withSleep.filter((e) => e.sleepHours! < 6).map((e) => e.intensity);
  const ok = withSleep.filter((e) => e.sleepHours! >= 6).map((e) => e.intensity);
  if (low.length >= 2 && ok.length >= 2) {
    const diff = avg(low) - avg(ok);
    if (Math.abs(diff) >= 1) {
      const d = Math.abs(diff).toFixed(1);
      out.push(diff > 0
        ? { label: 'ctx.sleepLow', detail: 'ctx.sleepLowDetail', detailParams: { d } }
        : { label: 'ctx.sleepOk', detail: 'ctx.sleepOkDetail', detailParams: { d } });
    }
  }
  return out;
}

/** Cadenas cortadas: registros con disparador conocido donde se pausó o la reacción fue sana. */
export function chainsCut(entries: EmotionEntry[]): number {
  return entries.filter((e) => e.triggers.length > 0 && (e.paused || e.reactions.some((r) => HEALTHY_REACTIONS.has(r)))).length;
}
