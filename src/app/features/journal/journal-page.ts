// Diario guiado: preguntas según la emoción para escribir con calma.
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { I18n, Lang } from '../../core/i18n';
import { EMOTIONS, EmotionId, emotionKey } from '../../core/models';
import { Store } from '../../core/store';
import { fullDate } from '../../shared/format';

const PROMPTS_ES: Record<EmotionId | 'general', string[]> = {
  enfado: ['¿Qué necesitaba yo en ese momento que no estaba recibiendo?', 'Si espero un día, ¿qué me gustaría haber dicho?', '¿Este enfado es por lo que ha pasado hoy o por algo más antiguo?'],
  tristeza: ['¿Qué echo de menos exactamente?', '¿Qué le diría a una amiga que se sintiera así?', '¿Qué pequeña cosa podría cuidarme hoy?'],
  ansiedad: ['¿Qué es lo peor que temo que pase? ¿Qué es lo más probable?', '¿Qué parte de esto depende de mí?', 'Nombra cinco cosas que ves ahora mismo.'],
  miedo: ['¿De qué tengo miedo de verdad?', '¿Cuándo he sentido esto antes y cómo salí?', '¿Qué prueba tengo de que eso va a pasar?'],
  celos: ['¿Qué me cuento sobre mí cuando siento esto?', '¿Qué información tengo y qué estoy imaginando?', '¿Qué haría si confiara en mi propio valor?'],
  culpa: ['¿Qué parte es mía y cuál no?', '¿Cómo podría reparar, si hace falta, sin castigarme?', '¿Qué aprendí de esto?'],
  verguenza: ['¿Qué le diría a alguien que quiero si hubiera hecho lo mismo?', '¿Qué necesito para perdonarme un poco?'],
  soledad: ['¿Con quién me gustaría hablar ahora?', '¿Qué me hace sentir acompañada aunque esté sola?'],
  calma: ['¿Qué ha ayudado a que hoy me sienta así?', '¿Cómo puedo repetirlo?'],
  alegria: ['¿Qué ha pasado hoy que quiero recordar?', '¿Quién ha estado conmigo en este momento bueno?'],
  gratitud: ['¿Qué tres cosas agradezco hoy, aunque sean pequeñas?', '¿A quién me gustaría darle las gracias?'],
  orgullo: ['¿Qué he hecho hoy que antes me habría costado?', '¿Qué dice esto de mí?'],
  carino: ['¿Quién me ha hecho sentir querida hoy?', '¿Cómo me he cuidado yo a mí misma?'],
  ilusion: ['¿Qué me hace ilusión que llegue?', '¿Qué paso pequeño puedo dar hacia ello?'],
  alivio: ['¿Qué peso me he quitado de encima?', '¿Qué me ayudó a soltarlo?'],
  general: ['¿Qué me ha pesado hoy?', '¿Qué me ha sostenido hoy?', '¿Qué me digo a mí misma últimamente?'],
};

const PROMPTS_EN: Record<EmotionId | 'general', string[]> = {
  enfado: ['What did I need in that moment that I was not getting?', 'If I wait a day, what would I like to have said?', 'Is this anger about today, or about something older?'],
  tristeza: ['What exactly do I miss?', 'What would I tell a friend who felt like this?', 'What small thing could take care of me today?'],
  ansiedad: ['What is the worst I fear could happen? What is most likely?', 'Which part of this depends on me?', 'Name five things you can see right now.'],
  miedo: ['What am I really afraid of?', 'When have I felt this before, and how did I get through it?', 'What evidence do I have that it will happen?'],
  celos: ['What do I tell myself about me when I feel this?', 'What do I actually know, and what am I imagining?', 'What would I do if I trusted my own worth?'],
  culpa: ['Which part is mine and which is not?', 'How could I make amends, if needed, without punishing myself?', 'What did I learn from this?'],
  verguenza: ['What would I say to someone I love who did the same?', 'What do I need to forgive myself a little?'],
  soledad: ['Who would I like to talk to right now?', 'What makes me feel accompanied even when I am alone?'],
  calma: ['What helped me feel like this today?', 'How can I do it again?'],
  alegria: ['What happened today that I want to remember?', 'Who was with me in this good moment?'],
  gratitud: ['What three things am I grateful for today, even small ones?', 'Who would I like to thank?'],
  orgullo: ['What did I do today that would have been hard for me before?', 'What does this say about me?'],
  carino: ['Who made me feel loved today?', 'How did I take care of myself?'],
  ilusion: ['What am I looking forward to?', 'What small step can I take towards it?'],
  alivio: ['What weight have I let go of?', 'What helped me let it go?'],
  general: ['What weighed on me today?', 'What held me up today?', 'What have I been telling myself lately?'],
};

const PROMPTS: Record<Lang, Record<EmotionId | 'general', string[]>> = { es: PROMPTS_ES, en: PROMPTS_EN };

@Component({
  selector: 'app-journal-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page">
      <header class="page-head">
        <h1>{{ i18n.t('journal.title') }}</h1>
        <p class="muted">{{ i18n.t('journal.subtitle') }}</p>
      </header>

      <div class="card">
        <div class="chips" role="group" [attr.aria-label]="i18n.t('log.emotion')">
          <button type="button" class="chip" [class.on]="emotion() === null" (click)="setEmotion(null)">{{ i18n.t('journal.general') }}</button>
          @for (e of emotions; track e.id) {
            <button type="button" class="chip" [class.on]="emotion() === e.id" (click)="setEmotion(e.id)">{{ i18n.t(emotionKey(e.id)) }}</button>
          }
        </div>
        <div class="prompt">
          <p>{{ prompt() }}</p>
          <button type="button" class="link" (click)="next()">{{ i18n.t('journal.another') }}</button>
        </div>
        <textarea rows="7" [placeholder]="i18n.t('journal.placeholder')" [value]="text()" (input)="text.set($any($event.target).value)"></textarea>
        <button type="button" class="btn primary wide" [disabled]="!text().trim()" (click)="save()">{{ i18n.t('journal.save') }}</button>
      </div>

      @if (store.sortedJournal().length) {
        <h2 class="section">{{ i18n.t('journal.written') }}</h2>
        <ul class="list">
          @for (j of store.sortedJournal(); track j.id) {
            <li class="card entry">
              <div class="row between">
                <span class="muted small">{{ fullDate(j.createdAt, i18n.locale()) }}@if (j.emotion) { · {{ i18n.t(emotionKey(j.emotion)) }} }</span>
                <button type="button" class="icon" [attr.aria-label]="i18n.t('journal.delete')" (click)="store.removeJournal(j.id)">×</button>
              </div>
              <p class="q">{{ j.prompt }}</p>
              <p class="body">{{ j.text }}</p>
            </li>
          }
        </ul>
      }
    </section>
  `,
  styles: `
    .card { display: grid; gap: 1rem; }
    .prompt { background: var(--soft); border-radius: 12px; padding: 1rem; }
    .prompt p { margin: 0 0 .4rem; font-size: 1.1rem; }
    .entry .q { color: var(--muted); font-style: italic; margin: .5rem 0; }
    .entry .body { white-space: pre-wrap; margin: 0; }
    .wide { width: 100%; }
  `,
})
export class JournalPage {
  protected readonly store = inject(Store);
  protected readonly emotions = EMOTIONS;
  protected readonly i18n = inject(I18n);
  protected readonly emotionKey = emotionKey;
  protected readonly fullDate = fullDate;
  protected readonly emotion = signal<EmotionId | null>(null);
  protected readonly index = signal(0);
  protected readonly text = signal('');
  protected readonly prompt = computed(() => {
    const list = PROMPTS[this.i18n.lang()][this.emotion() ?? 'general'];
    return list[this.index() % list.length];
  });

  protected setEmotion(e: EmotionId | null): void {
    this.emotion.set(e);
    this.index.set(0);
  }

  protected next(): void {
    this.index.update((i) => i + 1);
  }

  protected save(): void {
    this.store.addJournal({ emotion: this.emotion(), prompt: this.prompt(), text: this.text().trim() });
    this.text.set('');
  }
}
