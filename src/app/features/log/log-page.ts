// Registro rápido: emoción + intensidad en segundos, y la cadena completa si apetece.
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { I18n, I18nKey } from '../../core/i18n';
import { ABANDONMENT_SIGNALS, EMOTIONS, EmotionId, HEALTHY_REACTIONS, emotionById, emotionKey, isPositive } from '../../core/models';
import { triggerHistory } from '../../core/patterns';
import { Store } from '../../core/store';
import { ChipPicker } from '../../shared/chip-picker';
import { entryDateTime } from '../../shared/format';

@Component({
  selector: 'app-log-page',
  imports: [ChipPicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './log-page.html',
  styleUrl: './log-page.css',
})
export class LogPage {
  protected readonly store = inject(Store);
  protected readonly i18n = inject(I18n);
  protected readonly emotionKey = emotionKey;
  protected readonly isPositive = isPositive;
  protected readonly abandonmentOptions = ABANDONMENT_SIGNALS;
  protected readonly emotionById = emotionById;
  protected readonly entryDateTime = entryDateTime;

  /** Modo del registro: algo difícil (cadena completa) o algo bonito (emoción + qué pasó) */
  protected readonly mode = signal<'hard' | 'happy'>(
    inject(ActivatedRoute).snapshot.queryParamMap.get('modo') === 'bonito' ? 'happy' : 'hard',
  );
  protected readonly happy = computed(() => this.mode() === 'happy');
  protected readonly emotions = computed(() => EMOTIONS.filter((e) => e.positive === this.happy()));

  // Estado del formulario (signals simples: fáciles de leer y de resetear)
  protected readonly emotion = signal<EmotionId | null>(null);
  protected readonly intensity = signal(5);
  protected readonly showChain = signal(false);
  protected readonly trigger = signal<string[]>([]);
  protected readonly thought = signal('');
  protected readonly reaction = signal<string[]>([]);
  protected readonly abandonment = signal<string[]>([]);
  protected readonly sleep = signal<string>('');
  protected readonly tags = signal<string[]>([]);
  protected readonly note = signal('');
  protected readonly paused = signal(false);
  protected readonly savedMsg = signal<I18nKey | null>(null);

  protected readonly canSave = computed(() => this.emotion() !== null);

  /** Historial del disparador elegido para ofrecer la pausa */
  protected readonly history = computed(() => {
    // Primer disparador elegido que ya tenga historial con reacciones difíciles
    for (const t of this.trigger()) {
      const h = triggerHistory(this.store.entries(), t);
      if (h && h.reactions.length) return h;
    }
    return null;
  });
  protected readonly offerPause = computed(() => {
    const h = this.history();
    const healthyChosen = this.reaction().some((r) => HEALTHY_REACTIONS.has(r));
    return !!h && !this.paused() && !healthyChosen;
  });
  protected readonly pauseText = computed(() => {
    const h = this.history();
    if (!h) return '';
    const r = this.i18n.label(h.reactions[0]?.reaction ?? '').toLowerCase();
    return h.times === 1 ? this.i18n.t('log.pause.once', { r }) : this.i18n.t('log.pause.times', { n: h.times, r });
  });

  protected readonly recent = computed(() => this.store.sortedEntries().slice(0, 5));

  protected setMode(mode: 'hard' | 'happy'): void {
    if (mode === this.mode()) return;
    this.mode.set(mode);
    this.reset();
  }

  protected labels(values: string[]): string {
    return values.map((v) => this.i18n.label(v)).join(', ');
  }

  protected pause(): void {
    this.store.startPause(20);
    this.paused.set(true);
    if ('Notification' in window && Notification.permission === 'default') {
      void Notification.requestPermission();
    }
  }

  protected save(): void {
    const emotion = this.emotion();
    if (!emotion) return;
    const sleep = this.sleep().trim();
    // En un momento bonito no se guarda la cadena difícil aunque se hubiera rellenado antes
    const happy = this.happy();
    this.store.addEntry({
      emotion,
      intensity: this.intensity(),
      tags: this.tags(),
      triggers: happy ? [] : this.trigger(),
      thought: happy ? null : this.thought().trim() || null,
      reactions: happy ? [] : this.reaction(),
      abandonment: happy ? [] : this.abandonment(),
      sleepHours: sleep === '' ? null : Number(sleep),
      note: this.note().trim() || null,
      paused: !happy && this.paused(),
    });
    this.savedMsg.set(emotionById(emotion).positive ? 'log.savedPositive' : 'log.saved');
    setTimeout(() => this.savedMsg.set(null), 3500);
    this.reset();
  }

  private reset(): void {
    this.emotion.set(null);
    this.intensity.set(5);
    this.showChain.set(false);
    this.trigger.set([]);
    this.thought.set('');
    this.reaction.set([]);
    this.abandonment.set([]);
    this.tags.set([]);
    this.note.set('');
    this.paused.set(false);
  }
}
