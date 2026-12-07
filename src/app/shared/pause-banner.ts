// Banner discreto de la pausa de 20 minutos + aviso con la Notifications API al terminar.
import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { I18n } from '../core/i18n';
import { Store } from '../core/store';

@Component({
  selector: 'app-pause-banner',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (remaining() !== null) {
      <div class="banner" role="status">
        @if (remaining()! > 0) {
          <span>{{ i18n.t('pause.running', { t: mmss() }) }}</span>
          <button type="button" class="link" (click)="store.endPause()">{{ i18n.t('pause.end') }}</button>
        } @else {
          <span>{{ i18n.t('pause.done') }}</span>
          <button type="button" class="link" (click)="store.endPause()">{{ i18n.t('pause.close') }}</button>
        }
      </div>
    }
  `,
  styles: `
    .banner { display: flex; justify-content: space-between; align-items: center; gap: 1rem;
      background: var(--soft); padding: .7rem 1rem; border-radius: 12px; margin: 0 1rem; font-size: .95rem; }
  `,
})
export class PauseBanner {
  protected readonly store = inject(Store);
  protected readonly i18n = inject(I18n);
  private readonly now = signal(Date.now());
  private notified = false;

  protected readonly remaining = computed(() => {
    const end = this.store.pauseEndsAt();
    return end ? Math.max(0, Math.ceil((new Date(end).getTime() - this.now()) / 1000)) : null;
  });
  protected readonly mmss = computed(() => {
    const s = this.remaining() ?? 0;
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  });

  constructor() {
    const id = setInterval(() => this.now.set(Date.now()), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(id));

    effect(() => {
      const r = this.remaining();
      if (r === null) this.notified = false;
      if (r === 0 && !this.notified) {
        this.notified = true;
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('Unravel', { body: this.i18n.t('pause.done') });
        }
      }
    });
  }
}
