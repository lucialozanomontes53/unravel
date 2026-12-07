// Sincronización opcional con Supabase. Si no hay anon key, la app funciona solo en local.
import { Injectable, computed, signal } from '@angular/core';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { environment } from '../../environments/environment';
import { I18nKey } from './i18n';
import { EmotionEntry, JournalEntry } from './models';

interface EntryRow {
  id: string;
  created_at: string;
  emotion: EmotionEntry['emotion'];
  intensity: number;
  tags: string[];
  trigger: string | null;
  triggers: string[] | null;
  thought: string | null;
  reaction: string | null;
  reactions: string[] | null;
  abandonment: string[];
  sleep_hours: number | null;
  note: string | null;
  paused: boolean;
}

interface JournalRow {
  id: string;
  created_at: string;
  emotion: JournalEntry['emotion'];
  prompt: string;
  body: string;
}

const toEntryRow = (e: EmotionEntry): EntryRow => ({
  id: e.id, created_at: e.createdAt, emotion: e.emotion, intensity: e.intensity, tags: e.tags,
  // trigger/reaction (columnas antiguas) guardan el primero para compatibilidad
  trigger: e.triggers[0] ?? null, triggers: e.triggers, thought: e.thought,
  reaction: e.reactions[0] ?? null, reactions: e.reactions, abandonment: e.abandonment,
  sleep_hours: e.sleepHours, note: e.note, paused: e.paused,
});
const fromEntryRow = (r: EntryRow): EmotionEntry => ({
  id: r.id, createdAt: r.created_at, emotion: r.emotion, intensity: r.intensity, tags: r.tags ?? [],
  triggers: r.triggers ?? (r.trigger ? [r.trigger] : []), thought: r.thought,
  reactions: r.reactions ?? (r.reaction ? [r.reaction] : []), abandonment: r.abandonment ?? [],
  sleepHours: r.sleep_hours, note: r.note, paused: r.paused,
});
const toJournalRow = (j: JournalEntry): JournalRow => ({
  id: j.id, created_at: j.createdAt, emotion: j.emotion, prompt: j.prompt, body: j.text,
});
const fromJournalRow = (r: JournalRow): JournalEntry => ({
  id: r.id, createdAt: r.created_at, emotion: r.emotion, prompt: r.prompt, text: r.body,
});

/**
 * En Vercel se habla con Supabase a través de /sb del propio dominio (vercel.json lo reenvía):
 * algunas redes y Safari con Relay privado no conectan bien con supabase.co directamente.
 */
const baseUrl = (): string =>
  location.hostname.endsWith('.vercel.app') ? `${location.origin}/sb` : environment.supabaseUrl;

@Injectable({ providedIn: 'root' })
export class SupabaseService {
  // El SDK se carga bajo demanda para que la app arranque rápido
  private client: SupabaseClient | null = null;

  readonly enabled = !!environment.supabaseAnonKey;
  readonly user = signal<User | null>(null);
  readonly signedIn = computed(() => this.user() !== null);
  readonly error = signal<I18nKey | null>(null);
  /** Motivo técnico del último fallo de conexión (se muestra pequeño en Ajustes) */
  readonly detail = signal<string | null>(null);

  /** Se resuelve cuando el SDK está cargado y hay sesión (o null si no hay clave) */
  private ready: Promise<SupabaseClient | null>;

  constructor() {
    this.ready = this.enabled ? this.connect().catch((e: unknown) => this.fail(e)) : Promise.resolve(null);
  }

  /** Reintenta la conexión (botón en Ajustes) */
  async retry(): Promise<void> {
    this.error.set(null);
    this.detail.set(null);
    this.ready = this.connect().catch((e: unknown) => this.fail(e));
    await this.ready;
  }

  private fail(e: unknown): null {
    console.warn('Unravel: sin conexión con Supabase', e);
    this.error.set('account.cloudOff');
    this.detail.set(e instanceof Error ? e.message : String(e));
    return null;
  }

  /**
   * Sin pantalla de login: si no hay sesión guardada, la app crea un usuario anónimo
   * en silencio. Las políticas RLS hacen que solo ese usuario (este dispositivo) lea sus datos.
   */
  private async connect(): Promise<SupabaseClient | null> {
    const { createClient } = await import('@supabase/supabase-js');
    const client = createClient(baseUrl(), environment.supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
        // Misma clave de sesión con y sin proxy
        storageKey: 'sb-syhzkrwzppijnefdxfxi-auth-token',
      },
    });
    this.client = client;
    client.auth.onAuthStateChange((_e, session) => this.user.set(session?.user ?? null));

    const { data } = await client.auth.getSession();
    if (data.session) {
      this.user.set(data.session.user);
      return client;
    }
    const { data: anon, error } = await client.auth.signInAnonymously();
    if (error) {
      console.warn('Unravel: no se pudo crear el usuario anónimo, sigo en modo local', error);
      this.error.set('account.cloudOff');
      this.detail.set(`${error.code ?? error.name}: ${error.message}`);
      return client;
    }
    this.detail.set(null);
    this.user.set(anon.user);
    return client;
  }

  async fetchAll(): Promise<{ entries: EmotionEntry[]; journal: JournalEntry[] } | null> {
    if (!this.client || !this.signedIn()) return null;
    const [e, j] = await Promise.all([
      this.client.from('emotion_entries').select('*'),
      this.client.from('journal_entries').select('*'),
    ]);
    if (e.error || j.error) {
      this.error.set('account.syncError');
      return null;
    }
    return {
      entries: (e.data as EntryRow[]).map(fromEntryRow),
      journal: (j.data as JournalRow[]).map(fromJournalRow),
    };
  }

  async upsertEntries(list: EmotionEntry[]): Promise<void> {
    if (!this.client || !this.signedIn() || !list.length) return;
    await this.client.from('emotion_entries').upsert(list.map(toEntryRow));
  }

  async upsertJournal(list: JournalEntry[]): Promise<void> {
    if (!this.client || !this.signedIn() || !list.length) return;
    await this.client.from('journal_entries').upsert(list.map(toJournalRow));
  }

  async deleteEntry(id: string): Promise<void> {
    if (!this.client || !this.signedIn()) return;
    await this.client.from('emotion_entries').delete().eq('id', id);
  }

  async deleteJournal(id: string): Promise<void> {
    if (!this.client || !this.signedIn()) return;
    await this.client.from('journal_entries').delete().eq('id', id);
  }
}
