import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { SwUpdate } from '@angular/service-worker';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { I18n, I18nKey } from './core/i18n';
import { PauseBanner } from './shared/pause-banner';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, PauseBanner],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly i18n = inject(I18n);

  constructor() {
    // App instalada: si hay una versión nueva publicada, se aplica sola al recargar
    const sw = inject(SwUpdate);
    if (sw.isEnabled) {
      sw.versionUpdates.subscribe((e) => {
        if (e.type === 'VERSION_READY') document.location.reload();
      });
      void sw.checkForUpdate();
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') void sw.checkForUpdate();
      });
    }
  }
  protected readonly nav: readonly { path: string; label: I18nKey }[] = [
    { path: '/registro', label: 'nav.log' },
    { path: '/patrones', label: 'nav.patterns' },
    { path: '/diario', label: 'nav.journal' },
    { path: '/progreso', label: 'nav.progress' },
  ];
}
