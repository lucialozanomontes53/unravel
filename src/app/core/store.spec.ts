import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { Store, normalizeEntry } from './store';
import { SupabaseService } from './supabase.service';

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

describe('Store.importBackup', () => {
  const setup = (): Store => {
    localStorage.clear();
    // Nube simulada: sin sesión, solo comprobamos el estado local
    const cloud = {
      signedIn: () => false, upsertEntries: async () => undefined, upsertJournal: async () => undefined,
    };
    TestBed.configureTestingModule({ providers: [{ provide: SupabaseService, useValue: cloud }] });
    return TestBed.inject(Store);
  };

  it('añade registros con ids nuevos y no duplica los que ya existen', () => {
    const store = setup();
    const backup = {
      app: 'unravel',
      entries: [{ id: 'viejo', createdAt: '2026-12-01T10:00:00Z', emotion: 'tristeza', intensity: 3 }],
      journal: [{ id: 'j', createdAt: '2026-12-02T10:00:00Z', emotion: null, prompt: 'p', text: 't' }],
      customTags: ['trabajo'],
    };
    expect(store.importBackup(backup)).toBe(2);
    expect(store.entries()[0].id).not.toBe('viejo');
    expect(store.customTags()).toContain('trabajo');
    expect(store.importBackup(backup)).toBe(0);
    expect(store.entries().length).toBe(1);
  });

  it('rechaza archivos que no son copias de Unravel', () => {
    expect(() => setup().importBackup({ foo: 1 })).toThrow();
  });
});
