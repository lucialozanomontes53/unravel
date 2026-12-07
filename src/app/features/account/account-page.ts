// Cuenta, idioma, sincronización con Supabase (enlace mágico) e instrucciones de instalación.
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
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
        } @else if (confirm()) {
          <p>{{ i18n.t('account.confirm') }}</p>
          <button type="button" class="link" (click)="confirm.set(false); mode.set('signIn')">{{ i18n.t('account.toSignIn') }}</button>
        } @else {
          <p>{{ i18n.t('account.intro') }}</p>
          <input type="email" autocomplete="email" placeholder="you@email.com" [value]="email()"
                 (input)="email.set($any($event.target).value)" />
          <input type="password" [attr.autocomplete]="mode() === 'signUp' ? 'new-password' : 'current-password'"
                 [placeholder]="i18n.t('account.password')" [attr.aria-label]="i18n.t('account.password')" [value]="password()"
                 (input)="password.set($any($event.target).value)" (keydown.enter)="submit()" />
          <button type="button" class="btn primary" [disabled]="!canSubmit()" (click)="submit()">
            {{ i18n.t(mode() === 'signUp' ? 'account.signUp' : 'account.signIn') }}
          </button>
          @if (cloud.error(); as err) { <p class="muted small">{{ i18n.t(err) }}</p> }
          <button type="button" class="link" (click)="mode.set(mode() === 'signUp' ? 'signIn' : 'signUp'); cloud.error.set(null)">
            {{ i18n.t(mode() === 'signUp' ? 'account.toSignIn' : 'account.toSignUp') }}
          </button>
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
  protected readonly password = signal('');
  protected readonly mode = signal<'signIn' | 'signUp'>('signIn');
  protected readonly confirm = signal(false);
  protected readonly busy = signal(false);
  protected readonly canSubmit = computed(
    () => !this.busy() && this.email().includes('@') && this.password().length >= (this.mode() === 'signUp' ? 8 : 1),
  );
  protected readonly langs: { id: Lang; label: string }[] = [
    { id: 'es', label: 'Español' },
    { id: 'en', label: 'English' },
  ];
  /** true si ya se abre como app instalada (pantalla de inicio) */
  protected readonly installed =
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;

  protected async submit(): Promise<void> {
    if (!this.canSubmit()) return;
    this.busy.set(true);
    const email = this.email().trim();
    if (this.mode() === 'signUp') {
      const r = await this.cloud.signUp(email, this.password());
      if (r === 'confirm') this.confirm.set(true);
    } else {
      await this.cloud.signIn(email, this.password());
    }
    this.password.set('');
    this.busy.set(false);
  }
}
