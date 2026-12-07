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
    // App instalada: cuando hay versión nueva, se aplica al salir de la app
    // (nunca mientras escribes, para no perder lo que estés registrando)
    const sw = inject(SwUpdate);
    if (sw.isEnabled) {
      let pending = false;
      sw.versionUpdates.subscribe((e) => {
        if (e.type === 'VERSION_READY') pending = true;
      });
      void sw.checkForUpdate();
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden' && pending) document.location.reload();
        if (document.visibilityState === 'visible') void sw.checkForUpdate();
      });
    }
  }

  protected readonly nav: readonly { path: string; label: I18nKey; icon: 'log' | 'patterns' | 'journal' | 'progress' }[] = [
    { path: '/registro', label: 'nav.log', icon: 'log' },
    { path: '/patrones', label: 'nav.patterns', icon: 'patterns' },
    { path: '/diario', label: 'nav.journal', icon: 'journal' },
    { path: '/progreso', label: 'nav.progress', icon: 'progress' },
  ];
}
