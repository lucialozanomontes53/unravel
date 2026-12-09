// Detector de patrones: cadenas repetidas, sensaciones de fondo y contexto.
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n } from '../../core/i18n';
import { emotionById, emotionKey } from '../../core/models';
import { ContextInsight, TimeBand } from '../../core/patterns';
import { Store } from '../../core/store';
import { relative, weekdayName } from '../../shared/format';

@Component({
  selector: 'app-patterns-page',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page">
      <header class="page-head">
        <h1>{{ i18n.t('patterns.title') }}</h1>
        <p class="muted">{{ i18n.t('patterns.subtitle') }}</p>
      </header>

      @if (store.entries().length < 3) {
        <div class="card empty">
          <p>{{ i18n.t('patterns.empty') }}</p>
          <p class="muted small">{{ i18n.t('patterns.emptyHint') }}</p>
          <a routerLink="/registro" class="btn">{{ i18n.t('patterns.logNow') }}</a>
        </div>
      }

      @let ab = store.abandonment();
      @if (ab.alert) {
        <div class="card notice">
          <strong>{{ i18n.t('patterns.alertTitle') }}</strong>
          <p>{{ i18n.t('patterns.alertBody', { n: ab.recentCount }) }}</p>
          <a routerLink="/diario" class="link">{{ i18n.t('patterns.toJournal') }}</a>
        </div>
      }

      <h2 class="section">{{ i18n.t('patterns.chains') }}</h2>
      @if (difficult().length === 0) {
        <p class="muted">{{ i18n.t('patterns.noChains') }}</p>
      } @else {
        <ul class="list">
          @for (c of difficult(); track c.key) {
            <li class="card chain">
              <div class="steps">
                <span class="step">{{ i18n.label(c.trigger) }}</span><span class="arrow">→</span>
                <span class="step" [style.borderColor]="emo(c.emotion).color">{{ i18n.t(emotionKey(c.emotion)) }}</span><span class="arrow">→</span>
                <span class="step">{{ i18n.label(c.reaction) }}</span>
              </div>
              <p class="muted small">
                {{ i18n.t('patterns.chainMeta', { n: c.count, avg: c.avgIntensity, time: band(c.usualTime), last: relative(c.lastAt, i18n.locale()) }) }}
              </p>
            </li>
          }
        </ul>
      }

      @if (healthy().length) {
        <h2 class="section">{{ i18n.t('patterns.healthy') }}</h2>
        <ul class="list">
          @for (c of healthy(); track c.key) {
            <li class="card chain good">
              <div class="steps">
                <span class="step">{{ i18n.label(c.trigger) }}</span><span class="arrow">→</span>
                <span class="step">{{ i18n.t(emotionKey(c.emotion)) }}</span><span class="arrow">→</span>
                <span class="step">{{ i18n.label(c.reaction) }}</span>
              </div>
              <p class="muted small">{{ i18n.t('patterns.healthyMeta', { n: c.count }) }}</p>
            </li>
          }
        </ul>
      }

      <h2 class="section">{{ i18n.t('patterns.signals') }}</h2>
      @if (ab.totalWithSignals === 0) {
        <p class="muted">{{ i18n.t('patterns.noSignals') }}</p>
      } @else {
        <div class="card">
          <p class="small muted">{{ i18n.t('patterns.signalsMeta', { n: ab.totalWithSignals, w: ab.recentCount }) }}</p>
          <ul class="bars">
            @for (s of ab.topSignals; track s.signal) {
              <li>
                <span>{{ i18n.label(s.signal) }}</span>
                <span class="bar"><span [style.width.%]="(s.count / ab.topSignals[0].count) * 100"></span></span>
                <span class="muted small">{{ s.count }}</span>
              </li>
            }
          </ul>
        </div>
      }

      <h2 class="section">{{ i18n.t('patterns.context') }}</h2>
      @if (store.context().length === 0) {
        <p class="muted">{{ i18n.t('patterns.noContext') }}</p>
      } @else {
        <ul class="list">
          @for (i of store.context(); track i.label) {
            <li class="card"><strong>{{ insightLabel(i) }}</strong><p class="muted small">{{ i18n.t(i.detail, i.detailParams) }}</p></li>
          }
        </ul>
      }
    </section>
  `,
  styles: `
    .steps { display: flex; flex-wrap: wrap; align-items: center; gap: .4rem; }
    .step { border: 1px solid var(--line); border-radius: 999px; padding: .3rem .75rem; background: var(--bg); }
    .arrow { color: var(--muted); }
    .chain p { margin: .6rem 0 0; }
    .good { border-color: color-mix(in srgb, var(--ok) 40%, white); }
    .notice { background: var(--soft); border: none; }
    .notice p { margin: .5rem 0; }
    .empty { display: grid; gap: .5rem; justify-items: start; }
    .empty p { margin: 0; }
  `,
})
export class PatternsPage {
  protected readonly store = inject(Store);
  protected readonly i18n = inject(I18n);
  protected readonly emo = emotionById;
  protected readonly emotionKey = emotionKey;
  protected readonly relative = relative;
  protected readonly difficult = computed(() => this.store.chains().filter((c) => !c.healthy));
  protected readonly healthy = computed(() => this.store.chains().filter((c) => c.healthy));

  protected band(b: TimeBand): string {
    return this.i18n.t(`time.${b}`);
  }

  protected insightLabel(i: ContextInsight): string {
    if (i.label === 'ctx.band') return this.i18n.t('ctx.band', { time: this.band(i.labelParams!['band'] as TimeBand) });
    if (i.label === 'ctx.day') return this.i18n.t('ctx.day', { day: weekdayName(i.weekday!, this.i18n.locale()) });
    return this.i18n.t(i.label);
  }
}
