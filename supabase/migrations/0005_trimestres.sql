-- Fase 2b (22/12/2026): foto trimestral de la membresía, reporte para el Board, numeración de facturas que no se repite
-- y aviso a membership@ en cada alta o renovación. Ver docs/miembros.md, "Reporte trimestral".

-- ---------- Numeración de facturas ----------
-- Antes: el siguiente número era el mayor + 1. Si se borra una membresía (y su factura), ese número podría repetirse.
-- Ahora cada año lleva su contador y un número usado nunca vuelve.
create table invoice_counters (
  year int primary key,
  last int not null default 0
);
alter table invoice_counters enable row level security;
revoke all on invoice_counters from anon, authenticated;
grant all on invoice_counters to service_role;
insert into invoice_counters (year, last)
select year, max(number) from documents where kind = 'invoice' and year is not null group by year;

create function next_invoice_number(y int) returns int
language sql as $$
  insert into invoice_counters (year, last) values (y, 1)
  on conflict (year) do update set last = invoice_counters.last + 1
  returning last;
$$;
revoke execute on function next_invoice_number(int) from public, anon, authenticated;
grant execute on function next_invoice_number(int) to service_role;

-- ---------- Foto de la membresía en una fecha ----------
-- Quién estaba vigente ese día (por los periodos), con el tipo de ese periodo, más los Affiliates (gratis).
-- Si un periodo no tiene fecha de inicio (parte de la hoja vieja), se supone que empezó un año antes de vencer.
-- `strict` (para reconstruir trimestres pasados): no cuenta los periodos sin fecha de inicio. En la hoja hay un lote de
-- 742 campamentos sin inicio que vencieron todos el 30/12/2025; suponerles un año inflaría 2025.
create function membership_state(d date, strict boolean default false)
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
  union all
  select pe.id, 'affiliate', pe.full_name, pe.country, pe.affiliate_since, null
  from people pe where pe.affiliate_since is not null and pe.affiliate_since <= d;
$$;
revoke execute on function membership_state(date, boolean) from public, anon, authenticated;
grant execute on function membership_state(date, boolean) to service_role;

-- Fotos guardadas. Sin llave hacia members: la foto queda igual aunque después cambien los datos.
-- `approximate`: reconstruida con la historia de la hoja vieja (que solo guarda el último periodo de cada miembro).
create table membership_snapshots (
  taken_on date not null,
  entity_id uuid not null,
  kind text not null,
  name text,
  country text,
  start_date date,
  expiry_date date,
  approximate boolean not null default false,
  primary key (taken_on, entity_id)
);
create index membership_snapshots_entity on membership_snapshots (entity_id);
alter table membership_snapshots enable row level security;
revoke all on membership_snapshots from anon, authenticated;
grant all on membership_snapshots to service_role;

create function take_membership_snapshot(d date, approx boolean default false) returns int
language plpgsql as $$
declare n int;
begin
  delete from membership_snapshots where taken_on = d;
  insert into membership_snapshots (taken_on, entity_id, kind, name, country, start_date, expiry_date, approximate)
  select d, s.entity_id, s.kind, s.name, s.country, s.start_date, s.expiry_date, approx from membership_state(d, approx) s;
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function take_membership_snapshot(date, boolean) from public, anon, authenticated;
grant execute on function take_membership_snapshot(date, boolean) to service_role;

-- Los últimos 8 cierres de trimestre, reconstruidos (aproximados) para poder comparar desde hoy.
create function backfill_membership_snapshots() returns int
language plpgsql as $$
declare q date; n int := 0;
begin
  for q in
    select (date_trunc('quarter', current_date) - (i || ' months')::interval - interval '1 day')::date
    from generate_series(0, 21, 3) i
  loop
    if not exists (select 1 from membership_snapshots where taken_on = q and not approximate) then
      n := n + take_membership_snapshot(q, true);
    end if;
  end loop;
  return n;
end $$;
revoke execute on function backfill_membership_snapshots() from public, anon, authenticated;
grant execute on function backfill_membership_snapshots() to service_role;
select backfill_membership_snapshots();

-- ---------- Comparación para el reporte ----------
-- `cur` = fecha de la foto actual (null = ahora, en vivo); `prev` = fecha de una foto guardada.
create function membership_compare(cur date, prev date) returns jsonb
language plpgsql as $$
declare
  cur_d date := coalesce(cur, current_date);
  result jsonb;
begin
  create temp table if not exists _cur (entity_id uuid, kind text, name text, country text, start_date date, expiry_date date) on commit drop;
  create temp table if not exists _prev (entity_id uuid, kind text, name text, country text, start_date date, expiry_date date) on commit drop;
  truncate _cur; truncate _prev;
  if cur is null then
    insert into _cur select * from membership_state(current_date);
  else
    insert into _cur select entity_id, kind, name, country, start_date, expiry_date from membership_snapshots where taken_on = cur;
  end if;
  insert into _prev select entity_id, kind, name, country, start_date, expiry_date from membership_snapshots where taken_on = prev;

  select jsonb_build_object(
    'cur', cur_d, 'prev', prev,
    'approximate', jsonb_build_object(
      'cur', coalesce((select bool_or(approximate) from membership_snapshots where taken_on = cur), false),
      'prev', coalesce((select bool_or(approximate) from membership_snapshots where taken_on = prev), false)),
    'by_kind', (select jsonb_object_agg(k, jsonb_build_object(
        'cur', (select count(*) from _cur where kind = k), 'prev', (select count(*) from _prev where kind = k)))
      from unnest(array['camp','association','business','individual','affiliate']) k),
    'countries', (select jsonb_object_agg(k, (
        select coalesce(jsonb_agg(jsonb_build_object('country', c.country, 'cur', c.n,
          'prev', (select count(*) from _prev p where p.kind = k and p.country is not distinct from c.country)) order by c.n desc, c.country), '[]')
        from (select country, count(*) n from _cur where kind = k group by country order by count(*) desc, country limit 8) c))
      from unnest(array['camp','association','business','individual','affiliate']) k),
    'country_count', jsonb_build_object(
      'cur', (select count(distinct country) from _cur where kind <> 'affiliate'),
      'prev', (select count(distinct country) from _prev where kind <> 'affiliate')),
    -- Altas: vigentes ahora que no lo estaban en la foto anterior (nuevas, o que regresaron).
    'joined', (select coalesce(jsonb_agg(jsonb_build_object('id', c.entity_id, 'name', c.name, 'kind', c.kind, 'country', c.country,
        'returning', c.start_date <= prev) order by c.kind, c.name), '[]')
      from _cur c where c.kind <> 'affiliate' and not exists (select 1 from _prev p where p.entity_id = c.entity_id)),
    -- Bajas: estaban vigentes en la foto anterior y ya no (no renovaron).
    'left', (select coalesce(jsonb_agg(jsonb_build_object('id', p.entity_id, 'name', p.name, 'kind', p.kind, 'country', p.country,
        'expiry', p.expiry_date) order by p.expiry_date, p.name), '[]')
      from _prev p where p.kind <> 'affiliate' and not exists (select 1 from _cur c where c.entity_id = p.entity_id)),
    -- Renovaron: vigentes en ambas fotos y su vencimiento se movió hacia adelante.
    'renewed', (select count(*) from _cur c join _prev p using (entity_id) where c.kind <> 'affiliate' and c.expiry_date > p.expiry_date),
    'changed_kind', (select count(*) from _cur c join _prev p using (entity_id) where c.kind <> p.kind and c.kind <> 'affiliate' and p.kind <> 'affiliate'),
    'affiliates_new', (select count(*) from _cur c where c.kind = 'affiliate' and not exists (select 1 from _prev p where p.entity_id = c.entity_id)),
    -- Por renovar: vigentes que vencen en los próximos 30 y 90 días desde la fecha de la foto actual.
    'due', (select coalesce(jsonb_agg(jsonb_build_object('id', c.entity_id, 'name', c.name, 'kind', c.kind, 'country', c.country,
        'expiry', c.expiry_date) order by c.expiry_date, c.name), '[]')
      from _cur c where c.kind <> 'affiliate' and c.expiry_date between cur_d and cur_d + 90),
    -- Dinero del periodo entre las dos fotos (solo pagos registrados como pagados).
    'money', (select coalesce(jsonb_agg(jsonb_build_object('currency', currency, 'fees', fees, 'butterfly', butterfly, 'bowker', bowker, 'payments', n)), '[]')
      from (select currency, sum(coalesce(amount, 0)) fees, sum(donation_amount) butterfly, sum(bowker_amount) bowker, count(*) n
            from payments where status = 'paid' and paid_at > prev and paid_at < cur_d + 1 group by currency) t),
    -- Evolución: totales de cada foto guardada.
    'history', (select coalesce(jsonb_agg(jsonb_build_object('date', taken_on, 'approximate', approx, 'members', members, 'affiliates', affiliates) order by taken_on), '[]')
      from (select taken_on, bool_or(approximate) approx, count(*) filter (where kind <> 'affiliate') members,
                   count(*) filter (where kind = 'affiliate') affiliates
            from membership_snapshots group by taken_on) h)
  ) into result;
  return result;
end $$;
revoke execute on function membership_compare(date, date) from public, anon, authenticated;
grant execute on function membership_compare(date, date) to service_role;

-- Foto automática el primer día de cada trimestre (enero, abril, julio y octubre), con fecha del último día del anterior.
create extension if not exists pg_cron;
select cron.schedule('membership-quarter-snapshot', '5 0 1 1,4,7,10 *', $$select public.take_membership_snapshot(current_date - 1)$$);

-- ---------- Aviso a membership@ en cada alta o renovación ----------
insert into settings (key, value) values ('notify_membership', 'membership@icfconnect.net') on conflict (key) do nothing;
insert into email_templates (key, subject, body) values
('notice_membership', '{{event}}: {{member_name}} – {{membership}}', E'**{{event}}** registered on the ICF website.\n\n**Organization / member:** {{member_name}}\n**Membership:** {{membership}} – {{years}} year(s)\n**Country:** {{country}}\n**Main contact:** {{contact_name}} ({{contact_email}})\n**Valid:** {{start_date}} – {{expiry_date}}\n**Payment:** {{payment_summary}}\n**Registered by:** {{by}}\n**Welcome email with certificate, invoice and logos:** {{package}}')
on conflict (key) do nothing;

-- ---------- Listas cortas para el panel (PostgREST corta en 1,000 filas) ----------
create function snapshot_dates() returns table (taken_on date, approximate boolean)
language sql stable as $$
  select taken_on, bool_or(approximate) from membership_snapshots group by taken_on order by taken_on desc;
$$;
create function member_countries() returns table (country text, n bigint)
language sql stable as $$
  select country, count(*) from members where country is not null group by country order by country;
$$;
revoke execute on function snapshot_dates() from public, anon, authenticated;
revoke execute on function member_countries() from public, anon, authenticated;
grant execute on function snapshot_dates() to service_role;
grant execute on function member_countries() to service_role;
