// Botón de crisis: reservado. El contenido se decidirá más adelante.
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n } from '../../core/i18n';
import { emotionById, emotionKey, isPositive } from '../../core/models';
import { Store } from '../../core/store';
import { entryDateTime } from '../../shared/format';

@Component({
  selector: 'app-crisis-page',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page">
      <header class="page-head">
        <h1>{{ i18n.t('crisis.title') }}</h1>
        <p class="muted">{{ i18n.t('crisis.subtitle') }}</p>
      </header>
      <div class="card breathe">
        <div class="circle" aria-hidden="true"></div>
        <p>{{ i18n.t('crisis.breathe') }}</p>
      </div>
      @if (moment(); as m) {
        <div class="card remember">
          <span class="muted small">{{ i18n.t('crisis.remember') }}</span>
          <p class="note">«{{ m.note }}»</p>
          <span class="muted small"><span class="dot" [style.background]="emotionById(m.emotion).color"></span>
            {{ i18n.t(emotionKey(m.emotion)) }} · {{ entryDateTime(m.createdAt, i18n.locale()) }}</span>
          @if (moments().length > 1) {
            <button type="button" class="link" (click)="next()">{{ i18n.t('crisis.another') }}</button>
          }
        </div>
      }
      <p class="muted small">{{ i18n.t('crisis.help') }}</p>
      <a routerLink="/registro" class="link">{{ i18n.t('crisis.back') }}</a>
    </section>
  `,
  styles: `
    .breathe { display: grid; justify-items: center; gap: 1.5rem; padding: 2.5rem 1rem; text-align: center; }
    .circle { width: 90px; height: 90px; border-radius: 50%; background: var(--soft); border: 1px solid var(--line);
      animation: breathe 10s ease-in-out infinite; }
    @keyframes breathe { 0%, 100% { transform: scale(.7); } 50% { transform: scale(1.3); } }
    .remember { display: grid; gap: .5rem; }
    .remember .note { margin: 0; font-size: 1.1rem; line-height: 1.45; }
    .remember .link { justify-self: start; }
    @media (prefers-reduced-motion: reduce) { .circle { animation: none; } }
  `,
})
export class CrisisPage {
  protected readonly i18n = inject(I18n);
  private readonly store = inject(Store);
  protected readonly emotionById = emotionById;
  protected readonly emotionKey = emotionKey;
  protected readonly entryDateTime = entryDateTime;

  /** Momentos bonitos con texto, para recordarlos en un momento difícil */
  protected readonly moments = computed(() => this.store.entries().filter((e) => isPositive(e.emotion) && e.note));
  /** Empieza por uno al azar; «Otro» pasa al siguiente */
  private readonly index = signal(Math.floor(Math.random() * 1000));
  protected readonly moment = computed(() => {
    const list = this.moments();
    return list.length ? list[this.index() % list.length] : null;
  });

  protected next(): void {
    this.index.update((i) => i + 1);
  }
}
