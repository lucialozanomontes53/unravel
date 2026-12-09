// Estado central basado en signals. Se persiste en localStorage con `effect`
// y, si hay sesión en Supabase, se sincroniza con la nube.
import { Injectable, computed, effect, inject, signal } from '@angular/core';
import {
  DEFAULT_REACTIONS, DEFAULT_TRIGGERS, EmotionEntry, JournalEntry, newId,
} from './models';
import { I18nKey } from './i18n';
import { abandonmentSummary, chainsCut, contextInsights, detectChains } from './patterns';
import { SupabaseService } from './supabase.service';

const KEY = 'unravel.v1';
const LEGACY_KEY = 'calma.v1';

// Valores en español de la primera vista previa → claves de traducción
const LEGACY: Record<string, I18nKey> = {
  'Ver sus redes': 'trigger.social', 'No me contesta': 'trigger.noReply', 'Un recuerdo': 'trigger.memory',
  'Verle con otra persona': 'trigger.withOther', 'Un mensaje suyo': 'trigger.message', 'Estar sola por la noche': 'trigger.aloneNight',
  'Le contesto mal': 'reaction.replyBadly', 'Le escribo o insisto': 'reaction.insist', 'Reviso sus redes': 'reaction.checkSocial',
  'Me aíslo': 'reaction.isolate', 'Lloro': 'reaction.cry', 'Hablo con alguien': 'reaction.talk',
  'Espero y respiro': 'reaction.breathe', 'Escribo en el diario': 'reaction.journal',
  'Miedo a que se vaya': 'signal.fearLeaving', 'Necesidad de comprobar': 'signal.needCheck',
  'Siento que no soy suficiente': 'signal.notEnough', 'Siento que me ignora': 'signal.ignored',
  'Necesito que me lo confirme': 'signal.needConfirm',
};
const migrate = (v: string): string => LEGACY[v.trim()] ?? v;

/** Versiones antiguas guardaban un solo disparador/reacción (trigger/reaction): se pasan a listas */
type LegacyEntry = Partial<EmotionEntry> & { trigger?: string | null; reaction?: string | null };
export const normalizeEntry = (e: LegacyEntry): EmotionEntry => {
  const { trigger, reaction, ...rest } = e;
  return {
    ...(rest as EmotionEntry),
    triggers: (e.triggers ?? (trigger ? [trigger] : [])).map(migrate),
    reactions: (e.reactions ?? (reaction ? [reaction] : [])).map(migrate),
    abandonment: (e.abandonment ?? []).map(migrate),
    tags: e.tags ?? [],
  };
};

interface Persisted {
  entries: EmotionEntry[];
  journal: JournalEntry[];
  customTriggers: string[];
  customReactions: string[];
  customTags: string[];
  pauseEndsAt: string | null;
}

const load = (): Persisted => {
  const empty: Persisted = {
    entries: [], journal: [], customTriggers: [], customReactions: [], customTags: [], pauseEndsAt: null,
  };
  try {
    const raw = localStorage.getItem(KEY) ?? localStorage.getItem(LEGACY_KEY);
    if (!raw) return empty;
    const data = { ...empty, ...(JSON.parse(raw) as Partial<Persisted>) };
    data.entries = data.entries.map((e) => normalizeEntry(e));
    return data;
  } catch {
    return empty;
  }
};

const byDateDesc = <T extends { createdAt: string }>(list: T[]): T[] =>
  [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

const uniq = (list: readonly string[]): string[] => [...new Set(list.map((s) => s.trim()).filter(Boolean))];

@Injectable({ providedIn: 'root' })
export class Store {
  private readonly cloud = inject(SupabaseService);
  private readonly initial = load();

  // --- Estado base ---
  readonly entries = signal<EmotionEntry[]>(this.initial.entries);
  readonly journal = signal<JournalEntry[]>(this.initial.journal);
  readonly customTriggers = signal<string[]>(this.initial.customTriggers);
  readonly customReactions = signal<string[]>(this.initial.customReactions);
  readonly customTags = signal<string[]>(this.initial.customTags);
  readonly pauseEndsAt = signal<string | null>(this.initial.pauseEndsAt);

  // --- Derivados ---
  readonly sortedEntries = computed(() => byDateDesc(this.entries()));
  readonly sortedJournal = computed(() => byDateDesc(this.journal()));
  readonly triggers = computed(() =>
    uniq([...DEFAULT_TRIGGERS, ...this.customTriggers(), ...this.entries().flatMap((e) => e.triggers)]),
  );
  readonly reactions = computed(() =>
    uniq([...DEFAULT_REACTIONS, ...this.customReactions(), ...this.entries().flatMap((e) => e.reactions)]),
  );
  readonly tags = computed(() => uniq([...this.customTags(), ...this.entries().flatMap((e) => e.tags)]));
  readonly chains = computed(() => detectChains(this.entries()));
  readonly abandonment = computed(() => abandonmentSummary(this.entries()));
  readonly context = computed(() => contextInsights(this.entries()));
  readonly cut = computed(() => chainsCut(this.entries()));

  constructor() {
    // Persistencia local automática
    effect(() => {
      const data: Persisted = {
        entries: this.entries(),
        journal: this.journal(),
        customTriggers: this.customTriggers(),
        customReactions: this.customReactions(),
        customTags: this.customTags(),
        pauseEndsAt: this.pauseEndsAt(),
      };
      localStorage.setItem(KEY, JSON.stringify(data));
    });

    // Al iniciar sesión: fusiona nube + local y sube lo que falte
    effect(() => {
      if (this.cloud.signedIn()) void this.syncFromCloud();
    });
  }

  private async syncFromCloud(): Promise<void> {
    const remote = await this.cloud.fetchAll();
    if (!remote) return;
    const remoteIds = new Set(remote.entries.map((e) => e.id));
    const remoteJ = new Set(remote.journal.map((j) => j.id));
    const localOnly = this.entries().filter((e) => !remoteIds.has(e.id));
    const localOnlyJ = this.journal().filter((j) => !remoteJ.has(j.id));
    this.entries.set([...remote.entries, ...localOnly]);
    this.journal.set([...remote.journal, ...localOnlyJ]);
    await this.cloud.upsertEntries(localOnly);
    await this.cloud.upsertJournal(localOnlyJ);
  }

  // --- Acciones ---
  addEntry(data: Omit<EmotionEntry, 'id' | 'createdAt'>): EmotionEntry {
    const entry: EmotionEntry = { ...data, id: newId(), createdAt: new Date().toISOString() };
    this.entries.update((l) => [...l, entry]);
    void this.cloud.upsertEntries([entry]);
    return entry;
  }

  removeEntry(id: string): void {
    this.entries.update((l) => l.filter((e) => e.id !== id));
    void this.cloud.deleteEntry(id);
  }

  addJournal(data: Omit<JournalEntry, 'id' | 'createdAt'>): void {
    const j: JournalEntry = { ...data, id: newId(), createdAt: new Date().toISOString() };
    this.journal.update((l) => [...l, j]);
    void this.cloud.upsertJournal([j]);
  }

  removeJournal(id: string): void {
    this.journal.update((l) => l.filter((j) => j.id !== id));
    void this.cloud.deleteJournal(id);
  }

  addCustom(kind: 'trigger' | 'reaction' | 'tag', value: string): void {
    const v = value.trim();
    if (!v) return;
    const target = kind === 'trigger' ? this.customTriggers : kind === 'reaction' ? this.customReactions : this.customTags;
    target.update((l) => uniq([...l, v]));
  }

  /**
   * Restaura una copia descargada desde Ajustes (p. ej. tras reinstalar la app en el iPhone,
   * que crea un usuario anónimo nuevo). Las entradas reciben ids nuevos porque los antiguos
   * pertenecen al usuario anterior en Supabase. Se omiten las que ya existen (misma fecha).
   * Devuelve cuántos registros y entradas del diario se han añadido.
   */
  importBackup(raw: unknown): number {
    if (!raw || typeof raw !== 'object' || (raw as { app?: unknown }).app !== 'unravel') {
      throw new Error('invalid backup');
    }
    const b = raw as Partial<Persisted>;
    const seenE = new Set(this.entries().map((e) => e.createdAt));
    const seenJ = new Set(this.journal().map((j) => j.createdAt));
    const entries = (b.entries ?? [])
      .filter((e) => e?.createdAt && !seenE.has(e.createdAt))
      .map((e) => ({ ...normalizeEntry(e), id: newId() }));
    const journal = (b.journal ?? [])
      .filter((j) => j?.createdAt && !seenJ.has(j.createdAt))
      .map((j) => ({ ...j, id: newId() }));
    this.entries.update((l) => [...l, ...entries]);
    this.journal.update((l) => [...l, ...journal]);
    this.customTriggers.update((l) => uniq([...l, ...(b.customTriggers ?? [])]));
    this.customReactions.update((l) => uniq([...l, ...(b.customReactions ?? [])]));
    this.customTags.update((l) => uniq([...l, ...(b.customTags ?? [])]));
    void this.cloud.upsertEntries(entries);
    void this.cloud.upsertJournal(journal);
    return entries.length + journal.length;
  }

  startPause(minutes = 20): void {
    this.pauseEndsAt.set(new Date(Date.now() + minutes * 60_000).toISOString());
  }

  endPause(): void {
    this.pauseEndsAt.set(null);
  }
}
