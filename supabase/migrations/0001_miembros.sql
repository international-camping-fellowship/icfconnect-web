-- Miembros, renovaciones, ICDC y accesos (ver docs/miembros.md).
-- Todas las tablas tienen RLS activado y SIN políticas: solo el servidor del sitio (con la llave secreta) las lee y escribe.
-- Nada de esto es accesible con la llave pública del navegador.

create extension if not exists citext;

-- ---------- Personas (una por correo) ----------
create table people (
  id uuid primary key default gen_random_uuid(),
  email citext not null unique,
  full_name text,
  country text,                                   -- código ISO de 2 letras (MX, US...)
  phone text,
  language text not null default 'en' check (language in ('en','es','ru','zh')),
  affiliate_since date,                           -- Affiliate (gratis); null = no es affiliate
  do_not_email boolean not null default false,
  other_icf_status text,                          -- Volunteer, Ambassador, Board...
  auth_user_id uuid unique,                       -- usuario de Supabase Auth, al entrar por primera vez
  legacy jsonb,                                   -- de dónde vino en la hoja vieja (hoja y fila)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Membresías (campamento, asociación, empresa o individual) ----------
create table members (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('camp','association','business','individual')),
  name text not null,
  country text,
  city text,
  website text,
  founding_year int check (founding_year between 1800 and 2100),
  phone text,
  do_not_email boolean not null default false,
  other_icf_status text,
  in_directory boolean not null default true,     -- aparece en "Campamentos miembros" mientras esté vigente
  legacy jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index members_country_idx on members (country);

create table member_contacts (
  member_id uuid not null references members(id) on delete cascade,
  person_id uuid not null references people(id) on delete cascade,
  is_primary boolean not null default false,
  added_at timestamptz not null default now(),
  primary key (member_id, person_id)
);
create unique index member_contacts_one_primary on member_contacts (member_id) where is_primary;

-- ---------- Pagos ----------
create table payments (
  id uuid primary key default gen_random_uuid(),
  purpose text not null check (purpose in ('membership','icdc','donation')),
  provider text not null check (provider in ('stripe','paypal','bank_transfer','cash','organizer','other','legacy')),
  status text not null default 'pending' check (status in ('pending','paid','failed','refunded','cancelled')),
  amount numeric(10,2),
  donation_amount numeric(10,2) not null default 0,   -- Butterfly Fund
  currency text not null default 'USD',
  provider_ref text,                                  -- id de la transacción en Stripe/PayPal
  note text,                                          -- p. ej. "Paid by bank transfer", "Paid to Ruth"
  paid_at timestamptz,
  raw jsonb,
  created_at timestamptz not null default now()
);
create unique index payments_provider_ref on payments (provider, provider_ref) where provider_ref is not null;

-- ---------- Periodos (cada alta o renovación) ----------
create table membership_periods (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references members(id) on delete cascade,
  kind text not null check (kind in ('camp','association','business','individual')),
  start_date date,
  expiry_date date not null,
  duration_years int,
  source text not null check (source in ('new','renewal','import','admin')),
  payment_id uuid references payments(id),
  created_at timestamptz not null default now()
);
create index membership_periods_member_idx on membership_periods (member_id, expiry_date desc);

-- Estado de cada membresía: el periodo que vence más tarde.
create view member_status as
select m.*, p.start_date, p.expiry_date, p.duration_years,
       (p.expiry_date >= current_date) as active
from members m
left join lateral (
  select * from membership_periods mp where mp.member_id = m.id order by mp.expiry_date desc limit 1
) p on true;

-- ---------- Documentos (certificados y facturas) ----------
create sequence invoice_number_seq start 1;
create table documents (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('certificate','invoice','milestone','icdc_certificate')),
  member_id uuid references members(id) on delete set null,
  period_id uuid references membership_periods(id) on delete set null,
  person_id uuid references people(id) on delete set null,
  number int,                                    -- número de factura
  year int,
  storage_path text not null,                    -- en el almacenamiento privado de Supabase
  created_at timestamptz not null default now()
);

-- ---------- Correos enviados (reemplaza Reminder 30 Days, Renewal Email, etc.) ----------
create table email_log (
  id uuid primary key default gen_random_uuid(),
  kind text not null,                            -- welcome, reminder_30, reminder_15, expired_1..3, milestone, login_code...
  ref text,                                      -- p. ej. el periodo o el año al que se refiere
  member_id uuid references members(id) on delete set null,
  person_id uuid references people(id) on delete set null,
  to_email citext not null,
  delivered_to citext,                           -- a dónde llegó de verdad (en el staging, la dirección de prueba)
  subject text,
  sent_at timestamptz not null default now()
);
-- El mismo recordatorio no se manda dos veces para el mismo periodo.
create unique index email_log_once on email_log (member_id, kind, ref) where member_id is not null and ref is not null;

-- ---------- Cambio de representante ----------
create table contact_change_requests (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references members(id) on delete cascade,
  requester_id uuid not null references people(id) on delete cascade,
  status text not null default 'pending_owner'
    check (status in ('pending_owner','pending_admin','approved','rejected','cancelled')),
  token_hash text,                               -- para los botones Autorizar / No autorizar
  reason text,
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  decided_by uuid references people(id),
  note text
);

-- ---------- Roles ----------
create table roles (
  person_id uuid not null references people(id) on delete cascade,
  role text not null check (role in ('admin','membership','treasurer','communications','icdc')),
  primary key (person_id, role)
);
create table association_reps (
  member_id uuid not null references members(id) on delete cascade,  -- una membresía de tipo association
  person_id uuid not null references people(id) on delete cascade,
  primary key (member_id, person_id)
);

-- ---------- ICDC ----------
create table icdc_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  city text,
  country text,
  start_date date,
  end_date date,
  language text,
  organizer_name text,
  organizer_email citext,
  capacity int,
  price numeric(10,2),
  currency text not null default 'USD',
  payment_mode text not null default 'organizer' check (payment_mode in ('icf','organizer','free')),
  organizer_payment_info text,                   -- instrucciones o enlace del organizador
  status text not null default 'draft' check (status in ('draft','open','closed','completed','cancelled')),
  created_at timestamptz not null default now()
);
create table icdc_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references icdc_events(id) on delete cascade,
  person_id uuid not null references people(id) on delete cascade,
  status text not null default 'pending_payment'
    check (status in ('pending_payment','confirmed','waitlist','cancelled','completed')),
  payment_id uuid references payments(id),
  answers jsonb,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (event_id, person_id)
);

-- ---------- Bitácora ----------
create table audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_id uuid references people(id) on delete set null,
  actor_label text,                              -- "sistema", "importación", correo de quien lo hizo
  action text not null,
  entity text,
  entity_id uuid,
  details jsonb
);

-- ---------- RLS: todo cerrado al público ----------
do $$
declare t text;
begin
  foreach t in array array['people','members','member_contacts','payments','membership_periods','documents',
                           'email_log','contact_change_requests','roles','association_reps','icdc_events',
                           'icdc_registrations','audit_log']
  loop
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;
alter view member_status set (security_invoker = true);

-- updated_at automático
create function touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger people_touch before update on people for each row execute function touch_updated_at();
create trigger members_touch before update on members for each row execute function touch_updated_at();

-- Además de RLS: la llave pública (anon) y los usuarios con sesión no tienen ningún permiso sobre estas tablas.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
