-- Permite varios disparadores y reacciones por registro.
-- Las columnas antiguas (trigger, reaction) se mantienen con el primer valor por compatibilidad.
alter table public.emotion_entries
  add column if not exists triggers text[] not null default '{}',
  add column if not exists reactions text[] not null default '{}';

update public.emotion_entries
set triggers = case when trigger is null then '{}' else array[trigger] end,
    reactions = case when reaction is null then '{}' else array[reaction] end
where cardinality(triggers) = 0 and cardinality(reactions) = 0;
