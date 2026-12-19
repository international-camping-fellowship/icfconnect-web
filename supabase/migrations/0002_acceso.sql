-- Acceso con correo + código (fase 1 de miembros, ver docs/miembros.md y docs/arquitectura.md).
--
-- Supabase Auth guarda la sesión y genera el código, pero NO manda correos: el sitio los manda con src/lib/mail.ts,
-- que en el staging los desvía a la dirección de prueba. Esta función se registra como "Send Email Hook" de Supabase
-- (scripts/supabase-auth.ts) y no hace nada, así nadie puede usar la API pública de Supabase para escribirle a un miembro.

create or replace function public.hook_send_email_noop(event jsonb) returns jsonb
language sql stable as $$ select '{}'::jsonb $$;

revoke all on function public.hook_send_email_noop(jsonb) from public, anon, authenticated;
grant execute on function public.hook_send_email_noop(jsonb) to supabase_auth_admin;

-- Ficha del directorio "Campamentos miembros": texto corto que escribe cada membresía.
alter table members add column if not exists description text;

-- La vista member_status fija sus columnas al crearse: se vuelve a crear para que incluya "description".
drop view if exists member_status;
create view member_status as
select m.*, p.start_date, p.expiry_date, p.duration_years,
       (p.expiry_date >= current_date) as active
from members m
left join lateral (
  select * from membership_periods mp where mp.member_id = m.id order by mp.expiry_date desc limit 1
) p on true;
alter view member_status set (security_invoker = true);
revoke all on member_status from anon, authenticated;

-- El servidor del sitio (llave secreta = rol service_role) es el único que lee y escribe estas tablas.
-- 0001 quitó los permisos a anon y authenticated; aquí se le dan explícitamente al servidor.
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to service_role;
