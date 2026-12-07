// Botón de crisis: reservado. El contenido se decidirá más adelante.
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n } from '../../core/i18n';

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
      <p class="muted small">{{ i18n.t('crisis.help') }}</p>
      <a routerLink="/registro" class="link">{{ i18n.t('crisis.back') }}</a>
    </section>
  `,
  styles: `
    .breathe { display: grid; justify-items: center; gap: 1.5rem; padding: 2.5rem 1rem; text-align: center; }
    .circle { width: 90px; height: 90px; border-radius: 50%; background: var(--soft); border: 1px solid var(--line);
      animation: breathe 10s ease-in-out infinite; }
    @keyframes breathe { 0%, 100% { transform: scale(.7); } 50% { transform: scale(1.3); } }
    @media (prefers-reduced-motion: reduce) { .circle { animation: none; } }
  `,
})
export class CrisisPage {
  protected readonly i18n = inject(I18n);
}
