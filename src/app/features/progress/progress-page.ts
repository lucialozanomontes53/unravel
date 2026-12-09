// Progreso: vistas ligeras con CSS, sin librerías de gráficas.
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n } from '../../core/i18n';
import { EMOTIONS, HEALTHY_REACTIONS, emotionById, emotionKey, isPositive } from '../../core/models';
import { Store } from '../../core/store';
import { entryDateTime } from '../../shared/format';

interface Day { key: string; label: string; avg: number; count: number; color: string; }

@Component({
  selector: 'app-progress-page',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page">
      <header class="page-head">
        <h1>{{ i18n.t('progress.title') }}</h1>
        <p class="muted">{{ i18n.t('progress.subtitle') }}</p>
      </header>

      <div class="stats">
        <div class="card stat"><span class="n">{{ store.entries().length }}</span><span class="muted small">{{ i18n.t('progress.entries') }}</span></div>
        <div class="card stat"><span class="n">{{ happyCount() }}</span><span class="muted small">{{ i18n.t('progress.happy') }}</span></div>
        <div class="card stat"><span class="n">{{ store.cut() }}</span><span class="muted small">{{ i18n.t('progress.cut') }}</span></div>
        <div class="card stat"><span class="n">{{ reacted() }}</span><span class="muted small">{{ i18n.t('progress.reacted') }}</span></div>
      </div>

      <h2 class="section">{{ i18n.t('progress.happyTitle') }}</h2>
      @if (moments().length === 0) {
        <div class="card empty">
          <p class="muted">{{ i18n.t('progress.happyEmpty') }}</p>
          <a class="btn" routerLink="/registro" [queryParams]="{ modo: 'bonito' }">{{ i18n.t('progress.happyLog') }}</a>
        </div>
      } @else {
        <ul class="list">
          @for (m of moments(); track m.id) {
            <li class="item moment">
              <span class="dot" [style.background]="emotionById(m.emotion).color"></span>
              <div class="grow">
                <div><strong>{{ i18n.t(emotionKey(m.emotion)) }}</strong><span class="muted small">&nbsp;· {{ entryDateTime(m.createdAt, i18n.locale()) }}</span></div>
                @if (m.note) { <p>{{ m.note }}</p> }
              </div>
            </li>
          }
        </ul>
      }

      <h2 class="section">{{ i18n.t('progress.days') }}</h2>
      <div class="card">
        <div class="days" role="img" [attr.aria-label]="i18n.t('progress.daysAria')">
          @for (d of days(); track d.key) {
            <div class="day" [title]="d.count ? i18n.t('progress.dayTip', { n: d.count, avg: d.avg }) : i18n.t('progress.noEntries')">
              <span class="col"><span [style.height.%]="d.avg * 10" [style.background]="d.color"></span></span>
              <span class="muted tiny">{{ d.label }}</span>
            </div>
          }
        </div>
        <p class="muted small">{{ i18n.t('progress.daysHint') }}</p>
      </div>

      <h2 class="section">{{ i18n.t('progress.top') }}</h2>
      @if (distribution().length === 0) {
        <p class="muted">{{ i18n.t('progress.empty') }}</p>
      } @else {
        <ul class="card bars">
          @for (d of distribution(); track d.id) {
            <li>
              <span>{{ i18n.t(emotionKey(d.id)) }}</span>
              <span class="bar"><span [style.width.%]="d.pct" [style.background]="d.color"></span></span>
              <span class="muted small">{{ d.count }}</span>
            </li>
          }
        </ul>
      }
    </section>
  `,
  styles: `
    .stats { display: grid; grid-template-columns: repeat(2, 1fr); gap: .5rem; }
    @media (min-width: 520px) { .stats { grid-template-columns: repeat(4, 1fr); } }
    .empty { display: grid; gap: .75rem; justify-items: start; }
    .empty p { margin: 0; }
    .moment { align-items: flex-start; }
    .moment .dot { margin-top: .45rem; }
    .moment p { margin: .25rem 0 0; line-height: 1.4; }
    .stat { display: grid; gap: .2rem; text-align: center; padding: 1rem .5rem; }
    .n { font-size: 1.8rem; font-weight: 600; }
    .days { display: grid; grid-template-columns: repeat(14, 1fr); gap: .25rem; align-items: end; height: 140px; }
    .day { display: grid; grid-template-rows: 1fr auto; height: 100%; justify-items: center; gap: .3rem; }
    .col { width: 100%; max-width: 18px; height: 100%; display: flex; align-items: flex-end; background: var(--soft); border-radius: 6px; overflow: hidden; }
    .col span { width: 100%; border-radius: 6px; }
    .tiny { font-size: .65rem; }
  `,
})
export class ProgressPage {
  protected readonly store = inject(Store);
  protected readonly i18n = inject(I18n);
  protected readonly emotionKey = emotionKey;
  protected readonly emotionById = emotionById;
  protected readonly entryDateTime = entryDateTime;

  /** Momentos bonitos: primero los que tienen texto, para releerlos */
  private readonly happyEntries = computed(() => this.store.sortedEntries().filter((e) => isPositive(e.emotion)));
  protected readonly happyCount = computed(() => this.happyEntries().length);
  protected readonly moments = computed(() => this.happyEntries().filter((e) => e.note).slice(0, 5));

  protected readonly reacted = computed(
    () => this.store.entries().filter((e) => e.triggers.length > 0 && !e.paused && e.reactions.length > 0 && !e.reactions.some((r) => HEALTHY_REACTIONS.has(r))).length,
  );

  protected readonly days = computed<Day[]>(() => {
    const out: Day[] = [];
    const entries = this.store.entries();
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const key = d.toDateString();
      const list = entries.filter((e) => new Date(e.createdAt).toDateString() === key);
      const avg = list.length ? Math.round((list.reduce((a, e) => a + e.intensity, 0) / list.length) * 10) / 10 : 0;
      const counts = new Map<string, number>();
      list.forEach((e) => counts.set(e.emotion, (counts.get(e.emotion) ?? 0) + 1));
      const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
      out.push({
        key, avg, count: list.length,
        label: d.toLocaleDateString(this.i18n.locale(), { day: 'numeric' }),
        color: top ? emotionById(top as never).color : 'transparent',
      });
    }
    return out;
  });

  protected readonly distribution = computed(() => {
    const entries = this.store.entries();
    const rows = EMOTIONS.map((e) => ({ ...e, count: entries.filter((x) => x.emotion === e.id).length }))
      .filter((r) => r.count > 0)
      .sort((a, b) => b.count - a.count);
    const max = rows[0]?.count ?? 1;
    return rows.map((r) => ({ ...r, pct: (r.count / max) * 100 }));
  });
}
