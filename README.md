# Unravel

Personal app to log emotions, spot repeating patterns (trigger → thought → emotion → reaction), notice abandonment signals and pause before reacting. Spanish and English, installable on iPhone as a PWA.

App personal para registrar emociones, detectar patrones que se repiten, ver señales de abandono y hacer una pausa antes de reaccionar. En español e inglés, instalable en el iPhone como PWA.

## Stack
- Angular 22, standalone components, zoneless, signals
- Runtime i18n (ES/EN) with a signal-based service (`src/app/core/i18n.ts`)
- `localStorage` persistence via `effect`, optional Supabase sync (magic-link auth + RLS)
- PWA: manifest + Angular service worker, iOS meta tags and safe areas
- Unit tests with Vitest (`npm test`)

## Development
```bash
npm install
npm start        # http://localhost:4200
npm test
npm run build    # dist/unravel/browser
```

## Supabase
1. Run `supabase/migrations/20261207_init.sql` in the SQL editor.
2. Put the **anon / publishable** key in `src/environments/environment.ts` (never the `service_role` key).
3. In Auth → URL configuration, add the deployed URL as Site URL / redirect URL.
