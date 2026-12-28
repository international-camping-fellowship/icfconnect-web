-- Fase 4: tareas automáticas (recordatorios de renovación, aniversarios) y retención anual para el Board.
-- Hacen lo mismo que Recordatorios.gs y Aniversarios.gs. Quedan APAGADAS (ajustes automation_*) hasta la salida a
-- producción: mientras tanto los recordatorios reales los sigue mandando el Apps Script de la hoja.
-- La tarea diaria la llama pg_cron (con pg_net) a /api/cron/daily; la dirección y la clave secreta viven en
-- private_config y en el trabajo de pg_cron, nunca en el repositorio (ver docs/arquitectura.md).

create extension if not exists pg_net;

-- Configuración privada (solo el servidor la lee): cron_url, cron_secret.
create table if not exists private_config (key text primary key, value text not null);
alter table private_config enable row level security;

-- Bitácora de cada corrida de las tareas automáticas.
create table if not exists automation_runs (
  id uuid primary key default gen_random_uuid(),
  ran_at timestamptz not null default now(),
  trigger text not null check (trigger in ('cron','manual','test')),
  by_label text,
  summary jsonb not null default '{}'::jsonb
);
create index if not exists automation_runs_at_idx on automation_runs (ran_at desc);
alter table automation_runs enable row level security;

-- Para encontrar rápido lo ya enviado de cada membresía y vencimiento.
create index if not exists email_log_member_kind_idx on email_log (member_id, kind, ref);

-- Interruptores (off / on) y a quién va el reporte de aniversarios (la Secretaría).
insert into settings (key, value) values
  ('automation_reminders', 'off'),
  ('automation_milestones', 'off'),
  ('notify_milestones', 'membership@icfconnect.net')
on conflict (key) do nothing;

insert into email_templates (key, subject, body) values
('reminder_30', 'Your ICF membership expires in 30 days – {{member_name}}',
'Dear {{contact_name}},

We hope this message finds you well. This is a friendly reminder that the **{{membership}}** of **{{member_name}}** with the International Camping Fellowship expires on **{{expiry_date}}**.

Renewing keeps you connected to our worldwide community of camp professionals, with access to the member area, the Library, the ICF Academy and our events.

You can renew in a few minutes here:
{{renew_link}}

If you have already renewed, please disregard this message. Thank you for being part of the ICF family!'),
('reminder_15', 'Only 15 days left to renew your ICF membership – {{member_name}}',
'Dear {{contact_name}},

The **{{membership}}** of **{{member_name}}** expires in 15 days, on **{{expiry_date}}**.

We would love to keep you with us. You can renew here:
{{renew_link}}

If you have any questions, simply reply to this email. If you have already renewed, thank you, and please disregard this message.'),
('expired_1', 'Your ICF membership has expired – {{member_name}}',
'Dear {{contact_name}},

The **{{membership}}** of **{{member_name}}** expired on **{{expiry_date}}**.

It is not too late: you can renew today and keep your place in our worldwide network of camps:
{{renew_link}}

If you have already renewed, please disregard this message.'),
('expired_2', 'We miss you at the ICF – {{member_name}}',
'Dear {{contact_name}},

Your **{{membership}}** with the International Camping Fellowship expired on **{{expiry_date}}**, and we would be glad to have **{{member_name}}** back.

Renew here:
{{renew_link}}

If something is stopping you from renewing, reply to this email and tell us: we would like to help.'),
('expired_3', 'Last reminder: renew your ICF membership – {{member_name}}',
'Dear {{contact_name}},

This is our last reminder: the **{{membership}}** of **{{member_name}}** expired on **{{expiry_date}}**.

You can renew at any time here:
{{renew_link}}

Thank you for the time you have shared with the ICF. Our doors are always open.'),
('milestone', 'Happy {{years}}th anniversary, {{member_name}}!',
'Dear {{contact_name}},

On behalf of the International Camping Fellowship, congratulations to **{{member_name}}** on **{{years}} years** since its founding in {{founding_year}}!

Reaching this milestone is a testament to the dedication of everyone who has made your programs possible. Attached you will find a certificate to celebrate this anniversary.

Your anniversary is also featured on our website this year:
{{milestones_link}}

With warm wishes for many more years of camp,'),
('notice_milestones', 'Membership anniversaries {{year}} – {{count}} members',
'Membership anniversaries for {{year}}.

Members currently active received a certificate and an email: {{sent}}.

{{list}}')
on conflict (key) do nothing;

-- Retención anual por tipo, con las fotos de fin de año (31 de diciembre): de las membresías vigentes al cierre
-- de un año, cuántas seguían vigentes al cierre del siguiente. Reemplaza Analytics_Retention.gs.
create or replace function membership_retention()
returns table (year int, kind text, base int, kept int)
language sql stable security definer set search_path = public as $$
  with ends as (
    select taken_on, entity_id, kind from membership_snapshots
    where extract(month from taken_on) = 12 and extract(day from taken_on) = 31 and kind <> 'affiliate'
  )
  select extract(year from b.taken_on)::int + 1 as year, b.kind, count(*)::int as base, count(n.entity_id)::int as kept
  from ends b
  left join ends n on n.entity_id = b.entity_id and n.taken_on = (b.taken_on + interval '1 year')::date
  where exists (select 1 from ends x where x.taken_on = (b.taken_on + interval '1 year')::date)
  group by 1, 2 order by 1, 2;
$$;
revoke all on function membership_retention() from public, anon, authenticated;
grant execute on function membership_retention() to service_role;
