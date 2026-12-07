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
  thought: string | null;
  reaction: string | null;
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
  trigger: e.trigger, thought: e.thought, reaction: e.reaction, abandonment: e.abandonment,
  sleep_hours: e.sleepHours, note: e.note, paused: e.paused,
});
const fromEntryRow = (r: EntryRow): EmotionEntry => ({
  id: r.id, createdAt: r.created_at, emotion: r.emotion, intensity: r.intensity, tags: r.tags ?? [],
  trigger: r.trigger, thought: r.thought, reaction: r.reaction, abandonment: r.abandonment ?? [],
  sleepHours: r.sleep_hours, note: r.note, paused: r.paused,
});
const toJournalRow = (j: JournalEntry): JournalRow => ({
  id: j.id, created_at: j.createdAt, emotion: j.emotion, prompt: j.prompt, body: j.text,
});
const fromJournalRow = (r: JournalRow): JournalEntry => ({
  id: r.id, createdAt: r.created_at, emotion: r.emotion, prompt: r.prompt, text: r.body,
});

@Injectable({ providedIn: 'root' })
export class SupabaseService {
  // El SDK se carga bajo demanda para que la app arranque rápido
  private client: SupabaseClient | null = null;

  readonly enabled = !!environment.supabaseAnonKey;
  readonly user = signal<User | null>(null);
  readonly signedIn = computed(() => this.user() !== null);
  readonly error = signal<I18nKey | null>(null);

  /** Se resuelve cuando el SDK está cargado (o null si no hay clave) */
  private readonly ready: Promise<SupabaseClient | null>;

  constructor() {
    this.ready = this.enabled
      ? import('@supabase/supabase-js').then(({ createClient }) => {
          // PKCE: el enlace del correo vuelve con ?code=… (no con #token), así no choca con el router por hash
          const client = createClient(environment.supabaseUrl, environment.supabaseAnonKey, {
            auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true },
          });
          this.client = client;
          client.auth.getUser().then(({ data }) => this.user.set(data.user));
          client.auth.onAuthStateChange((_e, session) => {
            this.user.set(session?.user ?? null);
            // Limpia ?code=… de la barra de direcciones tras entrar
            if (session && location.search.includes('code=')) {
              history.replaceState(null, '', location.pathname + location.hash);
            }
          });
          return client;
        })
      : Promise.resolve(null);
  }

  /** Inicia sesión con correo y contraseña. Funciona dentro de la app instalada en el iPhone. */
  async signIn(email: string, password: string): Promise<boolean> {
    const client = await this.ready;
    if (!client) return false;
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    this.error.set(error ? 'account.signInError' : null);
    if (data.user) this.user.set(data.user);
    return !error;
  }

  /** Crea la cuenta. Devuelve 'confirm' si Supabase pide confirmar el correo antes de entrar. */
  async signUp(email: string, password: string): Promise<'ok' | 'confirm' | 'error'> {
    const client = await this.ready;
    if (!client) return 'error';
    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: location.origin + location.pathname },
    });
    if (error) {
      this.error.set(error.code === 'weak_password' ? 'account.weakPassword' : 'account.signUpError');
      return 'error';
    }
    this.error.set(null);
    if (data.session) {
      this.user.set(data.user);
      return 'ok';
    }
    return 'confirm';
  }

  async signOut(): Promise<void> {
    await this.client?.auth.signOut();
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
