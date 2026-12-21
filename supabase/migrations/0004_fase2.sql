-- Fase 2 de miembros: paquete de bienvenida (certificado, factura, logos, guía), textos de correo editables,
-- donación al fondo Bowker y avisos al tesorero.
-- Los datos de personas (direcciones, teléfonos, firmas) NO van aquí: el repositorio es público.
-- Se cargan desde la sesión de Claude y se editan en el panel (/admin/emails).

-- Donaciones: donation_amount ya era el Butterfly Fund; se agrega el Bill & Jenny Bowker Scholarship Fund.
-- amount = cuota de membresía, sin donaciones. Total pagado = amount + donation_amount + bowker_amount.
alter table payments add column if not exists bowker_amount numeric(10,2) not null default 0;
comment on column payments.amount is 'Cuota de membresía, sin donaciones';
comment on column payments.donation_amount is 'Donación al ICF Butterfly Fund';
comment on column payments.bowker_amount is 'Donación al Bill & Jenny Bowker Scholarship Fund';

-- Facturas: número correlativo por año.
create unique index if not exists documents_invoice_number on documents (year, number) where kind = 'invoice';

-- Textos de los correos que manda el sitio. Formato sencillo para que se editen sin saber HTML:
-- línea en blanco = párrafo nuevo, **texto** = negritas, {{campo}} = dato del miembro.
create table if not exists email_templates (
  key text primary key,
  subject text,
  body text not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references people(id) on delete set null
);

-- Ajustes sencillos: a quién avisar, datos de la factura, firma.
create table if not exists settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references people(id) on delete set null
);

alter table email_templates enable row level security;
alter table settings enable row level security;
revoke all on email_templates, settings from anon, authenticated;
grant select, insert, update, delete on email_templates, settings to service_role;

insert into settings (key, value) values
  ('notify_donations', 'treasurer@icfconnect.net'),
  ('notify_business', 'treasurer@icfconnect.net'),
  ('invoice_from', 'International Camping Fellowship'),
  ('invoice_signer', 'Treasurer, International Camping Fellowship'),
  ('signature', E'Membership Chair\nInternational Camping Fellowship\nmembership@icfconnect.net\nwww.icfconnect.net')
on conflict (key) do nothing;

-- Textos iniciales: los mismos del Apps Script (Applications.gs), más la renovación y el fondo Bowker.
insert into email_templates (key, subject, body) values
('welcome_camp', 'Welcome to ICF – Camp Membership', E'Hello {{contact_name}},\n\nThank you for joining the International Camping Fellowship (ICF)! We are thrilled to welcome you to our growing camp family and are excited to have you on board. Just to confirm, we received a {{years}} YEAR CAMP MEMBERSHIP for {{member_name}}, starting on the {{start_date}} and valid until **{{expiry_date}}**. Is this correct?\n\n{{donation_thanks}}\n\nAs the Membership Chair, I''m here to assist you with any questions or needs you might have. Please feel free to reach out to me via email or on WhatsApp — I''m just a message away!\n\nOnce again, welcome to ICF! We look forward to connecting with you and sharing wonderful camping experiences together.\n\nYour official certificate, invoice and ICF logos (+ logo usage guide) are attached.\n\nWarm regards,'),
('welcome_association', 'Welcome to ICF – Association Membership', E'Hello {{contact_name}},\n\nThank you for joining the International Camping Fellowship (ICF)! We are thrilled to welcome you to our growing camp family and are excited to have you on board. Just to confirm, we received a {{years}} YEAR ASSOCIATION MEMBERSHIP for {{member_name}}, starting on the {{start_date}} and valid until **{{expiry_date}}**. Is this correct?\n\n{{donation_thanks}}\n\nAs the Membership Chair, I''m here to assist you with any questions or needs you might have. Please feel free to reach out to me via email or on WhatsApp — I''m just a message away!\n\nOnce again, welcome to ICF! We look forward to connecting with you and sharing wonderful camping experiences together.\n\nWe really hope the ICF can be of value to all the camp industry in {{country}}.\n\nYour official certificate, invoice and ICF logos (+ logo usage guide) are attached.\n\nWarm regards,'),
('welcome_individual', 'Welcome to ICF – Individual Membership', E'Hello {{contact_name}},\n\nThank you for joining the International Camping Fellowship (ICF)! We are thrilled to welcome you to our growing camp family and are excited to have you on board. Just to confirm, we received a {{years}} YEAR INDIVIDUAL MEMBERSHIP for {{member_name}}, starting on the {{start_date}} and valid until **{{expiry_date}}**. Is this correct?\n\n{{donation_thanks}}\n\nAs the Membership Chair, I''m here to assist you with any questions or needs you might have. Please feel free to reach out to me via email or on WhatsApp — I''m just a message away!\n\nOnce again, welcome to ICF! We look forward to connecting with you and sharing wonderful camping experiences together.\n\nWe really hope the ICF can be of value to all the camp industry in {{country}}.\n\nYour official certificate, invoice and ICF logos (+ logo usage guide) are attached.\n\nWarm regards,'),
('welcome_business', 'Welcome to ICF – Business Affiliate Membership', E'Hello {{contact_name}},\n\nThank you for joining the International Camping Fellowship (ICF)! We are thrilled to welcome you to our growing camp family and are excited to have you on board. Just to confirm, we received a {{years}} YEAR BUSINESS AFFILIATE membership for {{member_name}}, starting on the {{start_date}} and valid until **{{expiry_date}}**. Is this correct?\n\nAs the Membership Chair, I''m here to assist you with any questions or needs you might have. Please feel free to reach out to me via email or on WhatsApp — I''m just a message away!\n\nOnce again, we really appreciate your business and hope that this affiliation will be very profitable to {{member_name}}. I''m sure all our members will be thrilled to know all about you!\n\n{{donation_thanks}}\n\nFor our Business Affiliates, we create a section on our webpage. Please send me your logo and a brief text about {{member_name}} so our members can get to know you. You can send this by replying to this email.\n\nYour official certificate, invoice and ICF logos (+ logo usage guide) are attached.\n\nWarm regards,'),
('welcome_affiliate', 'Welcome to ICF – Affiliate Status', E'Hello {{contact_name}},\n\nThank you for joining the International Camping Fellowship (ICF)!\n\nWe are thrilled to welcome you to our growing camp family and are excited to have you on board.\n\nJust to confirm, we received an AFFILIATE STATUS (Individual non voting) - Free for {{contact_name}}, starting on the {{start_date}}. Is this correct?\n\nIf you want to upgrade your membership to a Full Individual or Camp membership, please let me know and I''ll help you with that process.\n\nAs the Membership Chair, I''m here to assist you with any questions or needs you might have. Please feel free to reach out to me via email or on WhatsApp — I''m just a message away!\n\nOnce again, welcome to ICF! We look forward to connecting with you and sharing wonderful camping experiences together.\n\nWarm regards,'),
('renewal', 'Your ICF membership has been renewed', E'Hello {{contact_name}},\n\nThank you for renewing your membership with the International Camping Fellowship (ICF)! Just to confirm, we received a {{years}} year renewal of the {{membership}} for {{member_name}}, starting on the {{start_date}} and valid until **{{expiry_date}}**. Is this correct?\n\n{{donation_thanks}}\n\nAs the Membership Chair, I''m here to assist you with any questions or needs you might have. Please feel free to reach out to me via email or on WhatsApp — I''m just a message away!\n\nThank you for staying part of our camp family.\n\nYour new certificate, invoice and ICF logos (+ logo usage guide) are attached.\n\nWarm regards,'),
('thanks_butterfly', null, E'We would also like to sincerely thank you for your generous contribution of **{{amount}}** to the ICF Butterfly Fund. Your support helps strengthen the global camping community and allows us to continue supporting camps around the world.'),
('thanks_bowker', null, E'We would also like to sincerely thank you for your generous contribution of **{{amount}}** to the Bill & Jenny Bowker Scholarship Fund. Your support helps emerging camp leaders take part in ICF events.'),
('notice_donation', '{{fund}} donation received', E'Hi,\n\nWe just received a donation to the {{fund}} from **{{member_name}}**.\n\n**Amount:** {{amount}}\n**Payment:** {{payment}}\n**Date:** {{paid_at}}'),
('notice_business', 'New Business Affiliate – ICF', E'We just received a New Business Affiliate!\n\nHere are the details:\n\n**Name:** {{contact_name}}\n**Organization:** {{member_name}}\n**Email:** {{contact_email}}\n**Country:** {{country}}\n**Starting date:** {{start_date}}\n\nPlease contact the new Business Affiliate to follow up.')
on conflict (key) do nothing;
