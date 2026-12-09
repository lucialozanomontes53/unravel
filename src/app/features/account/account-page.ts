// Ajustes: idioma, estado de la nube, copia de seguridad e instrucciones de instalación.
// No hay login: la app usa un usuario anónimo invisible (ver SupabaseService).
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { I18n, Lang } from '../../core/i18n';
import { Store } from '../../core/store';
import { SupabaseService } from '../../core/supabase.service';

@Component({
  selector: 'app-account-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page">
      <header class="page-head">
        <h1>{{ i18n.t('account.title') }}</h1>
      </header>

      <div class="card stack">
        <span class="field-label">{{ i18n.t('account.language') }}</span>
        <div class="chips" role="radiogroup" [attr.aria-label]="i18n.t('account.language')">
          @for (l of langs; track l.id) {
            <button type="button" class="chip" role="radio" [class.on]="i18n.lang() === l.id"
                    [attr.aria-checked]="i18n.lang() === l.id" (click)="i18n.lang.set(l.id)">{{ l.label }}</button>
          }
        </div>
      </div>

      <div class="card stack">
        @if (cloud.user()) {
          <p><span class="dot on" aria-hidden="true"></span> {{ i18n.t('account.cloudOn') }}</p>
        } @else if (cloud.enabled && !cloud.error()) {
          <p class="muted">{{ i18n.t('account.connecting') }}</p>
        } @else {
          <p><span class="dot" aria-hidden="true"></span> {{ i18n.t('account.cloudOff') }}</p>
          @if (cloud.enabled) {
            @if (cloud.detail(); as d) { <p class="muted tiny">{{ d }}</p> }
            <button type="button" class="btn" (click)="cloud.retry()">{{ i18n.t('account.retry') }}</button>
          }
        }
      </div>

      <div class="card stack">
        <span class="field-label">{{ i18n.t('account.backup') }}</span>
        <p class="muted small">{{ i18n.t('account.backupHint') }}</p>
        <button type="button" class="btn" (click)="download()">{{ i18n.t('account.download') }}</button>
        <p class="muted small">{{ i18n.t('account.restoreHint') }}</p>
        <label class="btn">
          {{ i18n.t('account.restore') }}
          <input type="file" accept="application/json,.json" class="sr-only" (change)="restore($event)" />
        </label>
        @if (restoreMsg(); as m) { <p class="small" role="status">{{ m }}</p> }
      </div>

      @if (!installed) {
        <h2 class="section">{{ i18n.t('install.title') }}</h2>
        <ol class="card steps">
          <li>{{ i18n.t('install.1') }}</li>
          <li>{{ i18n.t('install.2') }}</li>
          <li>{{ i18n.t('install.3') }}</li>
          <li>{{ i18n.t('install.4') }}</li>
        </ol>
      }
    </section>
  `,
  styles: `
    .stack { display: grid; gap: .8rem; } .stack p { margin: 0; }
    .steps { margin: 0; padding-left: 2.2rem; display: grid; gap: .5rem; }
    .dot { background: var(--line); margin-right: .35rem; } .dot.on { background: var(--ok); }
    .btn { justify-self: start; cursor: pointer; }
    .sr-only { position: absolute; width: 1px; height: 1px; opacity: 0; pointer-events: none; } .tiny { font-size: .75rem; word-break: break-word; }
  `,
})
export class AccountPage {
  protected readonly cloud = inject(SupabaseService);
  protected readonly i18n = inject(I18n);
  private readonly store = inject(Store);
  protected readonly langs: { id: Lang; label: string }[] = [
    { id: 'es', label: 'Español' },
    { id: 'en', label: 'English' },
  ];
  /** true si ya se abre como app instalada (pantalla de inicio) */
  protected readonly installed =
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;

  /** Resultado de la última restauración (se muestra bajo el botón) */
  protected readonly restoreMsg = signal<string | null>(null);

  /** Lee el JSON elegido y añade su contenido a lo que ya hay */
  protected async restore(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try {
      const n = this.store.importBackup(JSON.parse(await file.text()));
      this.restoreMsg.set(this.i18n.t('account.restored', { n }));
    } catch {
      this.restoreMsg.set(this.i18n.t('account.restoreError'));
    }
  }

  /** Descarga un JSON con todo (registros, diario y opciones propias) */
  protected download(): void {
    const data = {
      app: 'unravel',
      exportedAt: new Date().toISOString(),
      entries: this.store.entries(),
      journal: this.store.journal(),
      customTriggers: this.store.customTriggers(),
      customReactions: this.store.customReactions(),
      customTags: this.store.customTags(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `unravel-${new Date().toLocaleDateString('sv')}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
