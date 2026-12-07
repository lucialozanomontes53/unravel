-- Esquema inicial de Calma. Cada fila pertenece a un usuario y RLS impide que nadie más la lea.

create table if not exists public.emotion_entries (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  emotion text not null,
  intensity smallint not null check (intensity between 1 and 10),
  tags text[] not null default '{}',
  trigger text,
  thought text,
  reaction text,
  abandonment text[] not null default '{}',
  sleep_hours numeric(3,1) check (sleep_hours between 0 and 24),
  note text,
  paused boolean not null default false
);

create table if not exists public.journal_entries (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  emotion text,
  prompt text not null,
  body text not null
);

create index if not exists emotion_entries_user_created_idx on public.emotion_entries (user_id, created_at desc);
create index if not exists journal_entries_user_created_idx on public.journal_entries (user_id, created_at desc);

alter table public.emotion_entries enable row level security;
alter table public.journal_entries enable row level security;

-- Solo la persona autenticada dueña de la fila puede leerla, crearla, editarla o borrarla.
create policy "own entries select" on public.emotion_entries for select to authenticated using ((select auth.uid()) = user_id);
create policy "own entries insert" on public.emotion_entries for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own entries update" on public.emotion_entries for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own entries delete" on public.emotion_entries for delete to authenticated using ((select auth.uid()) = user_id);

create policy "own journal select" on public.journal_entries for select to authenticated using ((select auth.uid()) = user_id);
create policy "own journal insert" on public.journal_entries for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own journal update" on public.journal_entries for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own journal delete" on public.journal_entries for delete to authenticated using ((select auth.uid()) = user_id);

-- El rol anónimo no tiene acceso a nada
revoke all on public.emotion_entries, public.journal_entries from anon;
