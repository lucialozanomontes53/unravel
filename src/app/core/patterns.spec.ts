import { describe, expect, it } from 'vitest';
import { EmotionEntry } from './models';
import { abandonmentSummary, chainsCut, detectChains, triggerHistory } from './patterns';

const entry = (p: Partial<EmotionEntry>): EmotionEntry => ({
  id: crypto.randomUUID(),
  createdAt: '2026-12-01T22:00:00',
  emotion: 'enfado',
  intensity: 7,
  tags: [],
  triggers: [],
  thought: null,
  reactions: [],
  abandonment: [],
  sleepHours: null,
  note: null,
  paused: false,
  ...p,
});

describe('detectChains', () => {
  it('agrupa cadenas repetidas', () => {
    const chains = detectChains([
      entry({ triggers: ['trigger.social'], reactions: ['reaction.replyBadly'] }),
      entry({ triggers: ['trigger.social'], reactions: ['reaction.replyBadly'], intensity: 9 }),
      entry({ triggers: ['trigger.memory'], reactions: ['reaction.cry'] }),
    ]);
    expect(chains).toHaveLength(1);
    expect(chains[0].count).toBe(2);
    expect(chains[0].avgIntensity).toBe(8);
    expect(chains[0].usualTime).toBe('noche');
  });
});

describe('triggerHistory', () => {
  it('resume reacciones difíciles previas', () => {
    const h = triggerHistory(
      [
        entry({ triggers: ['trigger.social'], reactions: ['reaction.replyBadly'] }),
        entry({ triggers: ['trigger.social'], reactions: ['reaction.breathe'] }),
      ],
      'trigger.social',
    );
    expect(h?.times).toBe(2);
    expect(h?.reactions).toEqual([{ reaction: 'reaction.replyBadly', count: 1 }]);
  });
});

describe('abandonmentSummary', () => {
  it('avisa cuando se acumulan señales en 7 días', () => {
    const now = new Date('2026-12-03T12:00:00');
    const s = abandonmentSummary(
      [
        entry({ abandonment: ['signal.fearLeaving'] }),
        entry({ thought: 'Seguro que me va a dejar' }),
        entry({ thought: "I think he doesn't care" }),
        entry({ abandonment: ['signal.needCheck'] }),
      ],
      now,
    );
    expect(s.alert).toBe(true);
    expect(s.recentCount).toBe(4);
  });
});

describe('chainsCut', () => {
  it('cuenta pausas y reacciones sanas', () => {
    expect(
      chainsCut([
        entry({ triggers: ['trigger.social'], paused: true, reactions: ['reaction.replyBadly'] }),
        entry({ triggers: ['trigger.social'], reactions: ['reaction.talk'] }),
        entry({ triggers: ['trigger.social'], reactions: ['reaction.replyBadly'] }),
      ]),
    ).toBe(2);
  });
});

describe('detectChains con texto propio', () => {
  it('no distingue mayúsculas ni espacios', () => {
    const chains = detectChains([
      entry({ triggers: ['Su story'], reactions: ['Le bloqueo'] }),
      entry({ triggers: ['su story '], reactions: ['le bloqueo'] }),
    ]);
    expect(chains[0].count).toBe(2);
  });
});

describe('varios disparadores y reacciones', () => {
  it('cuenta cada combinación', () => {
    const chains = detectChains([
      entry({ triggers: ['trigger.social', 'trigger.memory'], reactions: ['reaction.replyBadly'] }),
      entry({ triggers: ['trigger.social'], reactions: ['reaction.replyBadly', 'reaction.cry'] }),
    ]);
    expect(chains).toHaveLength(1);
    expect(chains[0].trigger).toBe('trigger.social');
    expect(chains[0].count).toBe(2);
  });

  it('la pausa encuentra el disparador entre varios', () => {
    const h = triggerHistory(
      [entry({ triggers: ['trigger.memory', 'trigger.social'], reactions: ['reaction.insist'] })],
      'trigger.social',
    );
    expect(h?.times).toBe(1);
  });
});

import { entryDateTime } from '../shared/format';
describe('entryDateTime', () => {
  it('muestra día y hora', () => {
    const s = entryDateTime('2026-12-07T13:05:00', 'es-ES');
    expect(s).toContain('13:05');
    expect(s).toContain('7');
  });
});
