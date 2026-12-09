// Traducciones en tiempo de ejecución con signals: cambiar de idioma no recarga la app.
// (El i18n oficial de Angular genera un build por idioma; aquí queremos un botón ES/EN.)
import { Injectable, computed, effect, signal } from '@angular/core';

export type Lang = 'es' | 'en';

const es = {
  'app.crisis': 'Momento difícil',
  'app.account': 'Ajustes',
  'nav.log': 'Registro',
  'nav.patterns': 'Patrones',
  'nav.journal': 'Diario',
  'nav.progress': 'Progreso',
  'nav.aria': 'Secciones',
  'lang.switch': 'English',
  'lang.aria': 'Cambiar a inglés',

  'emotion.enfado': 'Enfado',
  'emotion.tristeza': 'Tristeza',
  'emotion.ansiedad': 'Ansiedad',
  'emotion.miedo': 'Miedo',
  'emotion.celos': 'Celos',
  'emotion.culpa': 'Culpa',
  'emotion.verguenza': 'Vergüenza',
  'emotion.soledad': 'Soledad',
  'emotion.calma': 'Calma',
  'emotion.alegria': 'Alegría',
  'emotion.gratitud': 'Gratitud',
  'emotion.orgullo': 'Orgullo',
  'emotion.carino': 'Cariño',
  'emotion.ilusion': 'Ilusión',
  'emotion.alivio': 'Alivio',

  'trigger.social': 'Ver sus redes',
  'trigger.noReply': 'No me contesta',
  'trigger.memory': 'Un recuerdo',
  'trigger.withOther': 'Verle con otra persona',
  'trigger.message': 'Un mensaje suyo',
  'trigger.aloneNight': 'Estar sola por la noche',

  'reaction.replyBadly': 'Le contesto mal',
  'reaction.insist': 'Le escribo o insisto',
  'reaction.checkSocial': 'Reviso sus redes',
  'reaction.isolate': 'Me aíslo',
  'reaction.cry': 'Lloro',
  'reaction.talk': 'Hablo con alguien',
  'reaction.breathe': 'Espero y respiro',
  'reaction.journal': 'Escribo en el diario',

  'signal.fearLeaving': 'Miedo a que se vaya',
  'signal.needCheck': 'Necesidad de comprobar',
  'signal.notEnough': 'Siento que no soy suficiente',
  'signal.ignored': 'Siento que me ignora',
  'signal.needConfirm': 'Necesito que me lo confirme',

  'time.madrugada': 'de madrugada',
  'time.mañana': 'por la mañana',
  'time.tarde': 'por la tarde',
  'time.noche': 'por la noche',

  'chips.add': '+ Añadir',
  'chips.placeholder': 'Escribe y pulsa Enter',
  'chips.newTag': 'Nueva etiqueta',

  'log.title': '¿Cómo estás ahora?',
  'log.subtitle': 'Basta con elegir una emoción. Lo demás es opcional.',
  'log.emotion': 'Emoción',
  'log.intensity': 'Intensidad',
  'log.addChain': '+ Añadir qué pasó (disparador, pensamiento, reacción)',
  'log.trigger': '1 · ¿Qué lo ha disparado?',
  'log.triggerAria': 'Disparador',
  'log.pause.times': 'Esto ya ha pasado {n} veces. Otras veces terminó en «{r}».',
  'log.pause.once': 'Esto ya ha pasado una vez. Terminó en «{r}».',
  'log.pause.ask': '¿Te das 20 minutos antes de responder? Puedes seguir registrando mientras tanto.',
  'log.pause.yes': 'Sí, hago una pausa',
  'log.pause.on': 'Pausa en marcha. Te avisaré cuando pasen los 20 minutos.',
  'log.thought': '2 · ¿Qué has pensado?',
  'log.thoughtPh': 'Por ejemplo: «seguro que ya no le importo»',
  'log.reaction': '3 · ¿Qué has hecho o qué te pide el cuerpo hacer?',
  'log.reactionAria': 'Reacción',
  'log.signals': '¿Aparece alguna de estas sensaciones?',
  'log.signalsAria': 'Señales de abandono',
  'log.more': 'Más contexto',
  'log.sleep': 'Horas dormidas anoche',
  'log.tags': 'Etiquetas',
  'log.note': 'Nota',
  'log.save': 'Guardar',
  'log.saved': 'Guardado. Gracias por pararte a mirarlo.',
  'log.savedPositive': 'Guardado. Qué bien que lo apuntes.',
  'log.recent': 'Últimos registros',
  'log.mode.aria': 'Tipo de registro',
  'log.mode.hard': 'Algo difícil',
  'log.mode.happy': 'Algo bonito',
  'log.happyTitle': '¿Qué ha pasado de bonito?',
  'log.happyPh': 'Por ejemplo: «comida larga con mi hermana, me reí muchísimo»',
  'log.delete': 'Borrar registro',
  'log.pausedMark': 'pausa ✓',

  'patterns.title': 'Patrones',
  'patterns.subtitle': 'Lo que se repite. No es para juzgarte, es para verlo venir.',
  'patterns.empty': 'Con unos pocos registros más empezarán a aparecer patrones aquí.',
  'patterns.emptyHint': 'Ayuda mucho rellenar «qué pasó»: disparador, pensamiento y reacción.',
  'patterns.logNow': 'Registrar ahora',
  'patterns.alertTitle': 'Esta semana aparece mucho el miedo al abandono',
  'patterns.alertBody': 'Lo has sentido en {n} momentos en los últimos 7 días. Es normal que se active después de algo doloroso. Quizá hoy sea un buen día para escribir sobre ello en el diario o hablar con alguien de confianza.',
  'patterns.toJournal': 'Ir al diario →',
  'patterns.chains': 'Cadenas que se repiten',
  'patterns.noChains': 'Todavía no hay cadenas repetidas (hacen falta al menos 2 con el mismo disparador, emoción y reacción).',
  'patterns.chainMeta': '{n} veces · intensidad media {avg} · suele pasar {time} · última {last}',
  'patterns.healthy': 'Cadenas que te cuidan',
  'patterns.healthyMeta': '{n} veces. Esto también es un patrón, y es tuyo.',
  'patterns.signals': 'Señales de abandono',
  'patterns.noSignals': 'Sin señales registradas por ahora.',
  'patterns.signalsMeta': 'Presentes en {n} registros ({w} esta semana).',
  'patterns.context': 'Contexto',
  'patterns.noContext': 'Aún no hay suficientes datos para ver cómo influyen la hora, el día o el sueño.',
  'ctx.band': 'Sobre todo {time}',
  'ctx.bandDetail': 'El {pct} % de los momentos difíciles ocurren en esa franja.',
  'ctx.day': 'Los {day}',
  'ctx.dayDetail': 'Es el día con más momentos difíciles ({n}).',
  'ctx.sleepLow': 'Cuando duermes poco',
  'ctx.sleepLowDetail': 'Con menos de 6 h de sueño la intensidad media sube {d} puntos.',
  'ctx.sleepOk': 'El sueño no parece pesar',
  'ctx.sleepOkDetail': 'Con menos de 6 h la intensidad es incluso {d} puntos menor.',

  'journal.title': 'Diario',
  'journal.subtitle': 'Una pregunta, sin prisa. Escribe lo que salga.',
  'journal.general': 'General',
  'journal.another': 'Otra pregunta',
  'journal.placeholder': 'Escribe aquí…',
  'journal.save': 'Guardar en el diario',
  'journal.written': 'Lo que has escrito',
  'journal.delete': 'Borrar entrada',

  'progress.title': 'Progreso',
  'progress.subtitle': 'Cómo vas, con perspectiva.',
  'progress.entries': 'registros',
  'progress.cut': 'cadenas cortadas',
  'progress.reacted': 'reacciones en caliente',
  'progress.days': 'Últimos 14 días',
  'progress.daysAria': 'Intensidad media por día en los últimos 14 días',
  'progress.daysHint': 'Altura = intensidad media del día. Color = emoción más frecuente.',
  'progress.dayTip': '{n} registros · media {avg}',
  'progress.noEntries': 'Sin registros',
  'progress.top': 'Emociones más frecuentes',
  'progress.empty': 'Aún no hay registros.',
  'progress.happy': 'momentos bonitos',
  'progress.happyTitle': 'Momentos bonitos',
  'progress.happyEmpty': 'Cuando apuntes algo bonito aparecerá aquí, para releerlo cuando lo necesites.',
  'progress.happyLog': 'Apuntar algo bonito',

  'crisis.title': 'Momento difícil',
  'crisis.subtitle': 'Este espacio está reservado. Lo prepararemos cuando sepas qué te gustaría encontrar aquí.',
  'crisis.breathe': 'Mientras tanto: inspira mientras el círculo crece, suelta el aire mientras se encoge.',
  'crisis.help': 'Si sientes que estás en peligro, llama al 112. En España también tienes la línea 024, gratuita y disponible las 24 horas.',
  'crisis.back': '← Volver',
  'crisis.remember': 'Un momento bonito tuyo',
  'crisis.another': 'Otro',

  'account.title': 'Ajustes',
  'account.syncError': 'No se pudo sincronizar. Tus datos siguen guardados en este dispositivo.',
  'account.cloudOn': 'Tus datos se guardan en tu Supabase, en privado. Solo esta app puede leerlos.',
  'account.cloudOff': 'Ahora mismo todo se guarda solo en este dispositivo.',
  'account.connecting': 'Conectando con la nube…',
  'account.retry': 'Reintentar',
  'account.backup': 'Copia de seguridad',
  'account.backupHint': 'Descarga un archivo con todos tus registros y entradas del diario.',
  'account.download': 'Descargar copia',
  'account.restore': 'Restaurar copia',
  'account.restoreHint': 'Si reinstalas la app, descarga antes la copia y restáurala aquí después.',
  'account.restored': 'Listo: {n} elementos recuperados.',
  'account.restoreError': 'Ese archivo no parece una copia de Unravel.',
  'account.language': 'Idioma',
  'install.title': 'Instalar en el iPhone',
  'install.1': 'Abre esta página en Safari.',
  'install.2': 'Toca Compartir (el cuadrado con la flecha hacia arriba).',
  'install.3': 'Elige «Añadir a pantalla de inicio» y confirma.',
  'install.4': 'Abre la app desde el icono. Así podrá avisarte cuando termine una pausa.',

  'pause.running': 'Pausa: {t}. No hace falta responder todavía.',
  'pause.end': 'Terminar',
  'pause.done': 'Han pasado 20 minutos. ¿Cómo lo ves ahora?',
  'pause.close': 'Cerrar',
};

export type I18nKey = keyof typeof es;

const en: Record<I18nKey, string> = {
  'app.crisis': 'Hard moment',
  'app.account': 'Settings',
  'nav.log': 'Log',
  'nav.patterns': 'Patterns',
  'nav.journal': 'Journal',
  'nav.progress': 'Progress',
  'nav.aria': 'Sections',
  'lang.switch': 'Español',
  'lang.aria': 'Switch to Spanish',

  'emotion.enfado': 'Anger',
  'emotion.tristeza': 'Sadness',
  'emotion.ansiedad': 'Anxiety',
  'emotion.miedo': 'Fear',
  'emotion.celos': 'Jealousy',
  'emotion.culpa': 'Guilt',
  'emotion.verguenza': 'Shame',
  'emotion.soledad': 'Loneliness',
  'emotion.calma': 'Calm',
  'emotion.alegria': 'Joy',
  'emotion.gratitud': 'Gratitude',
  'emotion.orgullo': 'Pride',
  'emotion.carino': 'Love',
  'emotion.ilusion': 'Hope',
  'emotion.alivio': 'Relief',

  'trigger.social': 'Seeing their social media',
  'trigger.noReply': "They don't reply",
  'trigger.memory': 'A memory',
  'trigger.withOther': 'Seeing them with someone else',
  'trigger.message': 'A message from them',
  'trigger.aloneNight': 'Being alone at night',

  'reaction.replyBadly': 'I reply badly',
  'reaction.insist': 'I text or insist',
  'reaction.checkSocial': 'I check their social media',
  'reaction.isolate': 'I withdraw',
  'reaction.cry': 'I cry',
  'reaction.talk': 'I talk to someone',
  'reaction.breathe': 'I wait and breathe',
  'reaction.journal': 'I write in the journal',

  'signal.fearLeaving': "Fear they'll leave",
  'signal.needCheck': 'Urge to check',
  'signal.notEnough': "Feeling I'm not enough",
  'signal.ignored': "Feeling they're ignoring me",
  'signal.needConfirm': 'Needing reassurance',

  'time.madrugada': 'late at night',
  'time.mañana': 'in the morning',
  'time.tarde': 'in the afternoon',
  'time.noche': 'in the evening',

  'chips.add': '+ Add',
  'chips.placeholder': 'Type and press Enter',
  'chips.newTag': 'New tag',

  'log.title': 'How are you right now?',
  'log.subtitle': 'Just pick an emotion. Everything else is optional.',
  'log.emotion': 'Emotion',
  'log.intensity': 'Intensity',
  'log.addChain': '+ Add what happened (trigger, thought, reaction)',
  'log.trigger': '1 · What set it off?',
  'log.triggerAria': 'Trigger',
  'log.pause.times': 'This has happened {n} times before. Other times it ended in "{r}".',
  'log.pause.once': 'This has happened once before. It ended in "{r}".',
  'log.pause.ask': 'Give yourself 20 minutes before replying? You can keep logging meanwhile.',
  'log.pause.yes': "Yes, I'll pause",
  'log.pause.on': "Pause running. I'll let you know when 20 minutes are up.",
  'log.thought': '2 · What did you think?',
  'log.thoughtPh': 'For example: "they surely don\'t care anymore"',
  'log.reaction': '3 · What did you do, or what does your body want to do?',
  'log.reactionAria': 'Reaction',
  'log.signals': 'Is any of this showing up?',
  'log.signalsAria': 'Abandonment signals',
  'log.more': 'More context',
  'log.sleep': 'Hours slept last night',
  'log.tags': 'Tags',
  'log.note': 'Note',
  'log.save': 'Save',
  'log.saved': 'Saved. Thanks for stopping to look at it.',
  'log.savedPositive': 'Saved. Glad you noted it.',
  'log.recent': 'Recent entries',
  'log.mode.aria': 'Entry type',
  'log.mode.hard': 'Something hard',
  'log.mode.happy': 'Something good',
  'log.happyTitle': 'What good thing happened?',
  'log.happyPh': 'For example: "long lunch with my sister, laughed so much"',
  'log.delete': 'Delete entry',
  'log.pausedMark': 'paused ✓',

  'patterns.title': 'Patterns',
  'patterns.subtitle': "What repeats. Not to judge you, but to see it coming.",
  'patterns.empty': 'A few more entries and patterns will start to appear here.',
  'patterns.emptyHint': 'Filling in "what happened" helps a lot: trigger, thought and reaction.',
  'patterns.logNow': 'Log now',
  'patterns.alertTitle': 'Fear of abandonment is showing up a lot this week',
  'patterns.alertBody': "You've felt it in {n} moments over the last 7 days. It's normal for it to flare after something painful. Today might be a good day to write about it or talk to someone you trust.",
  'patterns.toJournal': 'Go to journal →',
  'patterns.chains': 'Chains that repeat',
  'patterns.noChains': 'No repeated chains yet (it takes at least 2 with the same trigger, emotion and reaction).',
  'patterns.chainMeta': '{n} times · average intensity {avg} · usually {time} · last {last}',
  'patterns.healthy': 'Chains that take care of you',
  'patterns.healthyMeta': "{n} times. This is a pattern too, and it's yours.",
  'patterns.signals': 'Abandonment signals',
  'patterns.noSignals': 'No signals logged yet.',
  'patterns.signalsMeta': 'Present in {n} entries ({w} this week).',
  'patterns.context': 'Context',
  'patterns.noContext': 'Not enough data yet to see how time, day or sleep play in.',
  'ctx.band': 'Mostly {time}',
  'ctx.bandDetail': '{pct}% of the hard moments happen at that time.',
  'ctx.day': 'On {day}s',
  'ctx.dayDetail': "It's the day with the most hard moments ({n}).",
  'ctx.sleepLow': "When you don't sleep much",
  'ctx.sleepLowDetail': 'With under 6 h of sleep, average intensity rises {d} points.',
  'ctx.sleepOk': "Sleep doesn't seem to weigh in",
  'ctx.sleepOkDetail': 'With under 6 h, intensity is actually {d} points lower.',

  'journal.title': 'Journal',
  'journal.subtitle': 'One question, no rush. Write whatever comes.',
  'journal.general': 'General',
  'journal.another': 'Another question',
  'journal.placeholder': 'Write here…',
  'journal.save': 'Save to journal',
  'journal.written': "What you've written",
  'journal.delete': 'Delete entry',

  'progress.title': 'Progress',
  'progress.subtitle': "How you're doing, with perspective.",
  'progress.entries': 'entries',
  'progress.cut': 'chains broken',
  'progress.reacted': 'heat-of-the-moment reactions',
  'progress.days': 'Last 14 days',
  'progress.daysAria': 'Average intensity per day over the last 14 days',
  'progress.daysHint': "Height = the day's average intensity. Colour = most frequent emotion.",
  'progress.dayTip': '{n} entries · average {avg}',
  'progress.noEntries': 'No entries',
  'progress.top': 'Most frequent emotions',
  'progress.empty': 'No entries yet.',
  'progress.happy': 'good moments',
  'progress.happyTitle': 'Good moments',
  'progress.happyEmpty': "When you note something good it will show up here, to reread whenever you need it.",
  'progress.happyLog': 'Note something good',

  'crisis.title': 'Hard moment',
  'crisis.subtitle': "This space is reserved. We'll build it once you know what you'd like to find here.",
  'crisis.breathe': 'Meanwhile: breathe in as the circle grows, breathe out as it shrinks.',
  'crisis.help': 'If you feel you are in danger, call 112. In Spain you can also call 024, free and available 24 hours.',
  'crisis.back': '← Back',
  'crisis.remember': 'A good moment of yours',
  'crisis.another': 'Another one',

  'account.title': 'Settings',
  'account.syncError': "Couldn't sync. Your data is still saved on this device.",
  'account.cloudOn': 'Your data is saved privately in your Supabase. Only this app can read it.',
  'account.cloudOff': 'Right now everything is saved only on this device.',
  'account.connecting': 'Connecting to the cloud…',
  'account.retry': 'Try again',
  'account.backup': 'Backup',
  'account.backupHint': 'Download a file with all your entries and journal.',
  'account.download': 'Download backup',
  'account.restore': 'Restore backup',
  'account.restoreHint': 'If you reinstall the app, download a backup first and restore it here afterwards.',
  'account.restored': 'Done: {n} items recovered.',
  'account.restoreError': "That file doesn't look like an Unravel backup.",
  'account.language': 'Language',
  'install.title': 'Install on iPhone',
  'install.1': 'Open this page in Safari.',
  'install.2': 'Tap Share (the square with the up arrow).',
  'install.3': 'Choose "Add to Home Screen" and confirm.',
  'install.4': 'Open the app from the icon. That way it can notify you when a pause ends.',

  'pause.running': "Pause: {t}. No need to reply yet.",
  'pause.end': 'End',
  'pause.done': '20 minutes have passed. How does it look now?',
  'pause.close': 'Close',
};

const DICTS: Record<Lang, Record<I18nKey, string>> = { es, en };
const LANG_KEY = 'unravel.lang';

const initialLang = (): Lang => {
  const saved = localStorage.getItem(LANG_KEY);
  if (saved === 'es' || saved === 'en') return saved;
  return navigator.language?.toLowerCase().startsWith('es') ? 'es' : 'en';
};

export const isI18nKey = (v: string): v is I18nKey => v in es;

@Injectable({ providedIn: 'root' })
export class I18n {
  readonly lang = signal<Lang>(initialLang());
  readonly locale = computed(() => (this.lang() === 'es' ? 'es-ES' : 'en-GB'));
  private readonly dict = computed(() => DICTS[this.lang()]);

  constructor() {
    effect(() => {
      const l = this.lang();
      localStorage.setItem(LANG_KEY, l);
      document.documentElement.lang = l;
    });
  }

  /** Traduce una clave e interpola {parámetros} */
  t(key: I18nKey, params?: Record<string, string | number>): string {
    let s = this.dict()[key];
    if (params) for (const [k, v] of Object.entries(params)) s = s.replaceAll(`{${k}}`, String(v));
    return s;
  }

  /** Muestra un valor guardado: si es una clave predefinida la traduce, si es texto propio lo deja igual */
  label(value: string): string {
    return isI18nKey(value) ? this.dict()[value] : value;
  }

  toggle(): void {
    this.lang.update((l) => (l === 'es' ? 'en' : 'es'));
  }
}
