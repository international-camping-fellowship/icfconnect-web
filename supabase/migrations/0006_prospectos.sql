-- 23/12/2026: "prospectos" (campamentos que nunca fueron socios) y directorio público de miembros.
-- La hoja trae ~745 registros de una base más vieja, sin fecha de inicio y vencidos todos el 30/12/2025: se agregaron
-- como "vencidos" para mandarles una invitación a hacerse miembros. No cuentan como miembros vencidos.

alter table members add column if not exists prospect boolean not null default false;
comment on column members.prospect is 'Nunca fue socio (invitación de una base vieja). Se apaga solo al registrar un pago o periodo.';

-- Prospecto = todos sus periodos sin fecha de inicio y el último venció el 30/12/2025 (el lote de la base vieja).
create or replace function mark_prospects() returns int
language plpgsql as $$
declare n int;
begin
  update members m set prospect = true
  where not exists (select 1 from membership_periods p where p.member_id = m.id and p.start_date is not null)
    and (select max(p.expiry_date) from membership_periods p where p.member_id = m.id) = date '2025-12-30';
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function mark_prospects() from public, anon, authenticated;
grant execute on function mark_prospects() to service_role;
select mark_prospects();

-- La vista fija sus columnas al crearse: se vuelve a crear para incluir `prospect`.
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
grant select on member_status to service_role;

-- Los prospectos no entran en las fotos trimestrales.
create or replace function membership_state(d date, strict boolean default false)
returns table (entity_id uuid, kind text, name text, country text, start_date date, expiry_date date)
language sql stable as $$
  select m.id, p.kind, m.name, m.country, f.first_start, p.expiry_date
  from members m
  join lateral (
    select mp.kind, mp.expiry_date from membership_periods mp
    where mp.member_id = m.id and mp.expiry_date >= d and (not strict or mp.start_date is not null)
      and coalesce(mp.start_date, (mp.expiry_date - interval '1 year')::date) <= d
    order by mp.expiry_date desc limit 1
  ) p on true
  join lateral (
    select min(coalesce(mp.start_date, (mp.expiry_date - interval '1 year')::date)) first_start
    from membership_periods mp where mp.member_id = m.id
  ) f on true
  where not m.prospect
  union all
  select pe.id, 'affiliate', pe.full_name, pe.country, pe.affiliate_since, null
  from people pe where pe.affiliate_since is not null and pe.affiliate_since <= d;
$$;

-- ---------- Directorio público ("Campamentos miembros") ----------
-- Solo organizaciones (campamentos, asociaciones, Business Affiliates) que aceptan salir en el directorio y que fueron
-- socias alguna vez. Devuelve únicamente nombre, país, si está vigente y la fecha de vencimiento: nada de contactos.
create or replace function member_directory(q text, kinds text[], country_code text, include_expired boolean, page int, page_size int)
returns table (id uuid, kind text, name text, country text, active boolean, expiry_date date, total bigint)
language sql stable as $$
  select s.id, s.kind, s.name, s.country, s.active, s.expiry_date, count(*) over ()
  from member_status s
  where s.kind = any (kinds) and s.kind <> 'individual'
    and s.in_directory and not s.prospect and s.expiry_date is not null
    and (include_expired or s.active)
    and (country_code is null or s.country = country_code)
    and (q is null or s.name ilike '%' || q || '%')
  order by s.active desc, s.name
  limit least(page_size, 100) offset greatest(page, 0) * least(page_size, 100);
$$;
create or replace function member_directory_countries(include_expired boolean)
returns table (country text, n bigint)
language sql stable as $$
  select country, count(*) from member_status
  where kind in ('camp', 'association', 'business') and in_directory and not prospect and expiry_date is not null
    and (include_expired or active) and country is not null
  group by country order by country;
$$;
revoke execute on function member_directory(text, text[], text, boolean, int, int) from public, anon, authenticated;
revoke execute on function member_directory_countries(boolean) from public, anon, authenticated;
grant execute on function member_directory(text, text[], text, boolean, int, int) to service_role;
grant execute on function member_directory_countries(boolean) to service_role;
