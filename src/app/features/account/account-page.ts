// Cuenta, idioma, sincronización con Supabase (enlace mágico) e instrucciones de instalación.
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { I18n, Lang } from '../../core/i18n';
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
        @if (!cloud.enabled) {
          <p>{{ i18n.t('account.local') }}</p>
          <p class="muted small">{{ i18n.t('account.localHint') }}</p>
        } @else if (cloud.user(); as u) {
          <p>{{ i18n.t('account.synced', { email: u.email ?? '' }) }}</p>
          <button type="button" class="btn" (click)="cloud.signOut()">{{ i18n.t('account.signOut') }}</button>
        } @else if (sent()) {
          <p>{{ i18n.t('account.sent', { email: email() }) }}</p>
          <input type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="10"
                 [attr.aria-label]="i18n.t('account.code')" [placeholder]="i18n.t('account.code')" [value]="code()"
                 (input)="onCode($any($event.target).value)" (keydown.enter)="verify()" />
          <button type="button" class="btn primary" [disabled]="code().length < 6 || busy()" (click)="verify()">{{ i18n.t('account.verify') }}</button>
          @if (cloud.error(); as err) { <p class="muted small">{{ i18n.t(err) }}</p> }
          <button type="button" class="link" (click)="sent.set(false); code.set('')">{{ i18n.t('account.resend') }}</button>
        } @else {
          <p>{{ i18n.t('account.intro') }}</p>
          <input type="email" autocomplete="email" placeholder="you@email.com" [value]="email()"
                 (input)="email.set($any($event.target).value)" (keydown.enter)="send()" />
          <button type="button" class="btn primary" [disabled]="!email().includes('@') || busy()" (click)="send()">{{ i18n.t('account.send') }}</button>
          @if (cloud.error(); as err) { <p class="muted small">{{ i18n.t(err) }}</p> }
        }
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
  styles: `.stack { display: grid; gap: .8rem; } .stack p { margin: 0; } .steps { margin: 0; padding-left: 2.2rem; display: grid; gap: .5rem; }`,
})
export class AccountPage {
  protected readonly cloud = inject(SupabaseService);
  protected readonly i18n = inject(I18n);
  protected readonly email = signal('');
  protected readonly sent = signal(false);
  protected readonly code = signal('');
  protected readonly busy = signal(false);
  protected readonly langs: { id: Lang; label: string }[] = [
    { id: 'es', label: 'Español' },
    { id: 'en', label: 'English' },
  ];
  /** true si ya se abre como app instalada (pantalla de inicio) */
  protected readonly installed =
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;

  protected async send(): Promise<void> {
    this.busy.set(true);
    if (await this.cloud.sendCode(this.email().trim())) this.sent.set(true);
    this.busy.set(false);
  }

  protected onCode(value: string): void {
    this.code.set(value.replace(/\D/g, ''));
  }

  protected async verify(): Promise<void> {
    if (this.code().length < 6) return;
    this.busy.set(true);
    if (await this.cloud.verifyCode(this.email().trim(), this.code())) {
      this.sent.set(false);
      this.code.set('');
    }
    this.busy.set(false);
  }
}
