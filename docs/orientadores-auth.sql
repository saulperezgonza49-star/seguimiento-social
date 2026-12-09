-- Vincula cada orientador de la tabla `orientadores` con su usuario de Supabase Auth.
alter table public.orientadores
  add column if not exists user_id uuid unique references auth.users(id) on delete set null;

-- Después de crear al usuario en Authentication > Users (Add user > Create new user,
-- con "Auto Confirm User" activado), vincúlalo con su fila de orientadores:
--
-- update public.orientadores
--    set user_id = 'UUID-DEL-USUARIO-DE-AUTH'
--  where id = 'ID-DEL-ORIENTADOR';
--
-- Para dar de baja a un orientador: update public.orientadores set activo = false where id = '...';
