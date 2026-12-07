import { describe, expect, it } from 'vitest';
import { EmotionEntry } from './models';
import { abandonmentSummary, chainsCut, detectChains, triggerHistory } from './patterns';

const entry = (p: Partial<EmotionEntry>): EmotionEntry => ({
  id: crypto.randomUUID(),
  createdAt: '2026-12-01T22:00:00',
  emotion: 'enfado',
  intensity: 7,
  tags: [],
  trigger: null,
  thought: null,
  reaction: null,
  abandonment: [],
  sleepHours: null,
  note: null,
  paused: false,
  ...p,
});

describe('detectChains', () => {
  it('agrupa cadenas repetidas', () => {
    const chains = detectChains([
      entry({ trigger: 'trigger.social', reaction: 'reaction.replyBadly' }),
      entry({ trigger: 'trigger.social', reaction: 'reaction.replyBadly', intensity: 9 }),
      entry({ trigger: 'trigger.memory', reaction: 'reaction.cry' }),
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
        entry({ trigger: 'trigger.social', reaction: 'reaction.replyBadly' }),
        entry({ trigger: 'trigger.social', reaction: 'reaction.breathe' }),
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
        entry({ trigger: 'trigger.social', paused: true, reaction: 'reaction.replyBadly' }),
        entry({ trigger: 'trigger.social', reaction: 'reaction.talk' }),
        entry({ trigger: 'trigger.social', reaction: 'reaction.replyBadly' }),
      ]),
    ).toBe(2);
  });
});

describe('detectChains con texto propio', () => {
  it('no distingue mayúsculas ni espacios', () => {
    const chains = detectChains([
      entry({ trigger: 'Su story', reaction: 'Le bloqueo' }),
      entry({ trigger: 'su story ', reaction: 'le bloqueo' }),
    ]);
    expect(chains[0].count).toBe(2);
  });
});
