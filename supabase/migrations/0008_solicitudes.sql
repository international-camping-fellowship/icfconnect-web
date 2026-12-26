-- Fase 3: formulario único de alta y renovación (/membership/join).
-- Cada envío del formulario es una solicitud. Se completa (crea o renueva la membresía, manda el paquete y los avisos)
-- cuando el pago se confirma: hoy desde el panel (transferencia u otro medio); cuando haya llaves, con Stripe o PayPal.
-- Los Affiliates (gratis) se completan al momento.
create table membership_applications (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  status text not null default 'pending' check (status in ('pending','completed','cancelled')),
  kind text not null check (kind in ('camp','association','business','individual','affiliate')),
  renew_member_id uuid references members(id) on delete set null,  -- null = membresía nueva
  email text not null,
  contact jsonb not null default '{}',     -- full_name, phone, country, language
  member jsonb not null default '{}',      -- datos de la membresía (nueva) o datos actualizados (renovación)
  duration_years int not null default 3 check (duration_years between 1 and 10),
  amount numeric(10,2) not null default 0,
  donation_amount numeric(10,2) not null default 0,   -- Butterfly Fund
  bowker_amount numeric(10,2) not null default 0,
  currency text not null default 'USD',
  method text check (method in ('stripe','paypal','bank_transfer','none')),
  provider_ref text,
  locale text not null default 'en' check (locale in ('en','es','ru','zh')),
  completed_at timestamptz,
  completed_by text,
  member_id uuid references members(id) on delete set null,
  period_id uuid references membership_periods(id) on delete set null,
  note text
);
create index membership_applications_status on membership_applications (status, created_at desc);
alter table membership_applications enable row level security;  -- solo el servidor (llave secreta)

alter table membership_periods drop constraint if exists membership_periods_source_check;
alter table membership_periods add constraint membership_periods_source_check
  check (source in ('new','renewal','import','admin','web'));

insert into settings (key, value) values
  ('payment_instructions', E'Our Membership Chair will email you the bank details within two business days.\nIf you prefer to pay another way, just reply to that email.')
on conflict (key) do nothing;

insert into email_templates (key, subject, body) values
('application_received', 'Your ICF membership application – {{member_name}}',
 E'Hello {{contact_name}},\n\nThank you for applying for a **{{membership}}** ({{years}} year(s)) for {{member_name}}.\n\n**Total:** {{total}}\n\n{{payment_instructions}}\n\nAs soon as we receive your payment, we will send you your certificate, invoice and the ICF™ logos.\n\nWarm regards,'),
('notice_application', 'Application waiting for payment: {{member_name}} – {{membership}}',
 E'A new application arrived on the ICF website and is **waiting for payment**.\n\n**{{event}}:** {{member_name}}\n**Membership:** {{membership}} – {{years}} year(s)\n**Country:** {{country}}\n**Contact:** {{contact_name}} ({{contact_email}})\n**Total:** {{total}}\n**Payment method chosen:** {{method}}\n\nWhen the payment arrives, confirm it in the membership panel → Applications. The member then gets the certificate, invoice and logos automatically.')
on conflict (key) do nothing;
