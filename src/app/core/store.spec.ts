import { describe, expect, it } from 'vitest';
import { normalizeEntry } from './store';

describe('normalizeEntry', () => {
  it('convierte registros antiguos de un solo valor en listas y traduce los textos en español', () => {
    const e = normalizeEntry({
      id: '1', createdAt: '2026-12-01T10:00:00', emotion: 'enfado', intensity: 5,
      trigger: 'Ver sus redes', reaction: 'Le contesto mal', abandonment: ['Miedo a que se vaya'],
    });
    expect(e.triggers).toEqual(['trigger.social']);
    expect(e.reactions).toEqual(['reaction.replyBadly']);
    expect(e.abandonment).toEqual(['signal.fearLeaving']);
    expect('trigger' in e).toBe(false);
  });
});
