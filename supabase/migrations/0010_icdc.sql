-- ICDC (27/12/2026): talleres que da de alta icdc@ (o el organizador regional), inscripciones, confirmación,
-- certificados con número verificable, alumni, Train the Trainers con niveles editables. Ver docs/miembros.md, "ICDC".
-- Las tablas de 0001 estaban vacías: se ajustan aquí.

-- ---------- Talleres ----------
alter table icdc_events drop column if exists language;
alter table icdc_events drop column if exists organizer_email;
alter table icdc_events
  add column if not exists kind text not null default 'icdc' check (kind in ('icdc','ttt')),
  add column if not exists languages text[] not null default '{en}',  -- idiomas en que se imparte (cualquiera)
  add column if not exists venue text,
  add column if not exists description text,
  add column if not exists price_text text,                          -- "US$450, includes lodging" (lo cobra el organizador)
  add column if not exists lead_trainer_name text,                   -- firma el certificado con el ICDC Liaison
  add column if not exists lead_trainer_signature_path text,         -- imagen en el bucket privado
  add column if not exists registration_deadline date,
  add column if not exists created_by uuid references people(id) on delete set null;

-- Organizadores regionales: entran con su correo y código y gestionan solo sus talleres.
create table if not exists icdc_event_managers (
  event_id uuid not null references icdc_events(id) on delete cascade,
  person_id uuid not null references people(id) on delete cascade,
  primary key (event_id, person_id)
);

-- ---------- Inscripciones ----------
alter table icdc_registrations drop constraint if exists icdc_registrations_status_check;
alter table icdc_registrations alter column status set default 'pending';
alter table icdc_registrations add constraint icdc_registrations_status_check
  check (status in ('pending','confirmed','waitlist','declined','cancelled','completed','not_completed'));
alter table icdc_registrations
  add column if not exists language text not null default 'en' check (language in ('en','es','ru','zh')), -- de sus correos
  add column if not exists organization text,
  add column if not exists position text,
  add column if not exists experience_years int,
  add column if not exists references_list jsonb not null default '[]',  -- [{name, email, phone, relationship}]
  add column if not exists decided_at timestamptz,
  add column if not exists decided_by text,
  add column if not exists certificate_no text unique,
  add column if not exists certified_at timestamptz,
  add column if not exists level_id uuid,
  add column if not exists source text not null default 'web' check (source in ('web','manual','import')),
  add column if not exists note text;

-- ¿Aparece en el buscador público de alumni? Lo decide cada persona en "Mi información".
alter table people add column if not exists icdc_public boolean not null default true;

-- ---------- Niveles de Train the Trainers (editables por icdc@) ----------
create table if not exists icdc_levels (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  rank int not null,           -- más alto = nivel mayor
  active boolean not null default true,
  created_at timestamptz not null default now()
);
insert into icdc_levels (name, rank)
select * from (values ('Assistant Trainer', 1), ('Trainer', 2), ('Lead Trainer', 3), ('International Faculty', 4)) v
where not exists (select 1 from icdc_levels);
alter table icdc_registrations drop constraint if exists icdc_registrations_level_fk;
alter table icdc_registrations add constraint icdc_registrations_level_fk foreign key (level_id) references icdc_levels(id) on delete set null;

-- Historial de niveles de cada persona (por un Train the Trainers o asignado a mano).
create table if not exists icdc_person_levels (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references people(id) on delete cascade,
  level_id uuid not null references icdc_levels(id) on delete restrict,
  event_id uuid references icdc_events(id) on delete set null,
  granted_at date not null default current_date,
  granted_by text,
  note text
);

-- Número de certificado: ICDC-2027-0001 / TTT-2027-0001
create table if not exists icdc_certificate_counters (
  prefix text not null, year int not null, last int not null default 0, primary key (prefix, year)
);
create or replace function next_icdc_certificate(p_prefix text, p_year int) returns text language plpgsql as $$
declare n int;
begin
  insert into icdc_certificate_counters (prefix, year, last) values (p_prefix, p_year, 1)
  on conflict (prefix, year) do update set last = icdc_certificate_counters.last + 1
  returning last into n;
  return p_prefix || '-' || p_year || '-' || lpad(n::text, 4, '0');
end $$;

do $$
declare t text;
begin
  foreach t in array array['icdc_event_managers','icdc_levels','icdc_person_levels','icdc_certificate_counters'] loop
    execute format('alter table %I enable row level security', t);
    execute format('revoke all on %I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on %I to service_role', t);
  end loop;
end $$;
revoke execute on function next_icdc_certificate(text, int) from public, anon, authenticated;
grant execute on function next_icdc_certificate(text, int) to service_role;

-- ---------- Ajustes de la sección ICDC ----------
insert into settings (key, value) values
  ('icdc_notify', 'icdc@icfconnect.net'),
  ('icdc_liaison_name', 'ICDC Liaison'),
  ('icdc_signature', E'ICDC Liaison\nInternational Camping Fellowship\nicdc@icfconnect.net\nwww.icfconnect.net')
on conflict (key) do nothing;

-- Textos de correo del ICDC, uno por idioma oficial (clave.idioma). Se editan en el panel del ICDC.
insert into email_templates (key, subject, body) values
('icdc_received.en', E'We received your registration – {{course}}', E'Hello {{name}},\n\nThank you for registering for the **{{course}}** ({{dates}}, {{place}}).\n\nYour registration is **not confirmed yet**: the course team will review it and write to you soon. Please do not make any payment until you receive the confirmation.\n\nWarm regards,'),
('icdc_received.es', E'Recibimos tu inscripción – {{course}}', E'Hola {{name}}:\n\nGracias por inscribirte al **{{course}}** ({{dates}}, {{place}}).\n\nTu inscripción **todavía no está confirmada**: el equipo del curso la revisará y te escribirá pronto. Por favor no hagas ningún pago hasta recibir la confirmación.\n\nUn saludo cordial,'),
('icdc_received.ru', E'Мы получили вашу заявку – {{course}}', E'Здравствуйте, {{name}}!\n\nСпасибо за регистрацию на **{{course}}** ({{dates}}, {{place}}).\n\nВаша заявка **ещё не подтверждена**: команда курса рассмотрит её и скоро свяжется с вами. Пожалуйста, не вносите оплату до получения подтверждения.\n\nС уважением,'),
('icdc_received.zh', E'我们已收到您的报名 – {{course}}', E'{{name}}，您好：\n\n感谢您报名参加 **{{course}}**（{{dates}}，{{place}}）。\n\n您的报名**尚未确认**：课程团队会进行审核并尽快与您联系。在收到确认之前，请不要付款。\n\n此致敬礼，'),
('icdc_confirmed.en', E'You are confirmed – {{course}}', E'Hello {{name}},\n\nGreat news: your place in the **{{course}}** ({{dates}}, {{place}}) is **confirmed**.\n\n**Payment and practical information from the organizer ({{organizer}}):**\n{{payment_info}}\n\nAt the end of the course, the ICF will send your official certificate to this email address.\n\nWarm regards,'),
('icdc_confirmed.es', E'Tu lugar está confirmado – {{course}}', E'Hola {{name}}:\n\nBuenas noticias: tu lugar en el **{{course}}** ({{dates}}, {{place}}) está **confirmado**.\n\n**Pago e información práctica del organizador ({{organizer}}):**\n{{payment_info}}\n\nAl terminar el curso, la ICF te mandará tu certificado oficial a este correo.\n\nUn saludo cordial,'),
('icdc_confirmed.ru', E'Ваше участие подтверждено – {{course}}', E'Здравствуйте, {{name}}!\n\nОтличные новости: ваше место на **{{course}}** ({{dates}}, {{place}}) **подтверждено**.\n\n**Оплата и практическая информация от организатора ({{organizer}}):**\n{{payment_info}}\n\nПо окончании курса ICF отправит официальный сертификат на этот адрес.\n\nС уважением,'),
('icdc_confirmed.zh', E'您的名额已确认 – {{course}}', E'{{name}}，您好：\n\n好消息：您在 **{{course}}**（{{dates}}，{{place}}）的名额**已确认**。\n\n**组织方（{{organizer}}）的付款及相关信息：**\n{{payment_info}}\n\n课程结束后，ICF 将把正式证书发送到此邮箱。\n\n此致敬礼，'),
('icdc_waitlist.en', E'Waiting list – {{course}}', E'Hello {{name}},\n\nThe **{{course}}** is full at the moment, so you are on the **waiting list**. We will write to you as soon as a place opens.\n\nWarm regards,'),
('icdc_waitlist.es', E'Lista de espera – {{course}}', E'Hola {{name}}:\n\nEl **{{course}}** está lleno por ahora, así que quedaste en **lista de espera**. Te escribiremos en cuanto se abra un lugar.\n\nUn saludo cordial,'),
('icdc_waitlist.ru', E'Лист ожидания – {{course}}', E'Здравствуйте, {{name}}!\n\nСейчас на **{{course}}** нет мест, поэтому вы в **листе ожидания**. Мы напишем вам, как только освободится место.\n\nС уважением,'),
('icdc_waitlist.zh', E'候补名单 – {{course}}', E'{{name}}，您好：\n\n**{{course}}** 目前已满，您已列入**候补名单**。一有名额我们会立即通知您。\n\n此致敬礼，'),
('icdc_declined.en', E'About your registration – {{course}}', E'Hello {{name}},\n\nThank you for your interest in the **{{course}}**. Unfortunately we cannot confirm your registration this time.\n\n{{reason}}\n\nIf you have any questions, just reply to this email.\n\nWarm regards,'),
('icdc_declined.es', E'Sobre tu inscripción – {{course}}', E'Hola {{name}}:\n\nGracias por tu interés en el **{{course}}**. Lamentablemente esta vez no podemos confirmar tu inscripción.\n\n{{reason}}\n\nSi tienes dudas, responde a este correo.\n\nUn saludo cordial,'),
('icdc_declined.ru', E'О вашей заявке – {{course}}', E'Здравствуйте, {{name}}!\n\nСпасибо за интерес к **{{course}}**. К сожалению, на этот раз мы не можем подтвердить вашу заявку.\n\n{{reason}}\n\nЕсли у вас есть вопросы, просто ответьте на это письмо.\n\nС уважением,'),
('icdc_declined.zh', E'关于您的报名 – {{course}}', E'{{name}}，您好：\n\n感谢您对 **{{course}}** 的关注。很遗憾，这次我们无法确认您的报名。\n\n{{reason}}\n\n如有疑问，请直接回复此邮件。\n\n此致敬礼，'),
('icdc_certificate.en', E'Your ICDC certificate – {{course}}', E'Hello {{name}},\n\nCongratulations on completing the **{{course}}**! Your official certificate is attached.\n\n**Certificate number:** {{certificate_no}}\nAnyone can check it is valid here: {{verify_url}}\n\nYou are now part of the **ICDC Alumni** community. Sign in at icfconnect.net with this email to find the alumni area and download your certificate at any time.\n\nWarm regards,'),
('icdc_certificate.es', E'Tu certificado del ICDC – {{course}}', E'Hola {{name}}:\n\n¡Felicidades por completar el **{{course}}**! Adjuntamos tu certificado oficial.\n\n**Número de certificado:** {{certificate_no}}\nCualquiera puede comprobar que es válido aquí: {{verify_url}}\n\nYa eres parte de la comunidad de **ICDC Alumni**. Entra a icfconnect.net con este correo para ver la zona de alumni y descargar tu certificado cuando quieras.\n\nUn saludo cordial,'),
('icdc_certificate.ru', E'Ваш сертификат ICDC – {{course}}', E'Здравствуйте, {{name}}!\n\nПоздравляем с завершением **{{course}}**! Ваш официальный сертификат во вложении.\n\n**Номер сертификата:** {{certificate_no}}\nПроверить его подлинность может любой: {{verify_url}}\n\nТеперь вы часть сообщества **ICDC Alumni**. Войдите на icfconnect.net с этим адресом, чтобы открыть раздел выпускников и скачать сертификат в любое время.\n\nС уважением,'),
('icdc_certificate.zh', E'您的 ICDC 证书 – {{course}}', E'{{name}}，您好：\n\n祝贺您完成 **{{course}}**！随信附上您的正式证书。\n\n**证书编号：**{{certificate_no}}\n任何人都可以在此验证证书：{{verify_url}}\n\n您现在是 **ICDC 校友**社区的一员。使用此邮箱登录 icfconnect.net，即可进入校友专区并随时下载证书。\n\n此致敬礼，'),
('icdc_level.en', E'Your new ICDC trainer level: {{level}}', E'Hello {{name}},\n\nCongratulations! The ICF recognizes you as **{{level}}** of the International Camp Director Course.\n\nYour certificate is attached. **Certificate number:** {{certificate_no}} – check it here: {{verify_url}}\n\nThank you for helping train the next camp directors around the world.\n\nWarm regards,'),
('icdc_level.es', E'Tu nuevo nivel de trainer del ICDC: {{level}}', E'Hola {{name}}:\n\n¡Felicidades! La ICF te reconoce como **{{level}}** del Curso Internacional de Directores de Campamento.\n\nAdjuntamos tu certificado. **Número de certificado:** {{certificate_no}} – compruébalo aquí: {{verify_url}}\n\nGracias por ayudar a formar a los próximos directores de campamento del mundo.\n\nUn saludo cordial,'),
('icdc_level.ru', E'Ваш новый уровень тренера ICDC: {{level}}', E'Здравствуйте, {{name}}!\n\nПоздравляем! ICF признаёт вас как **{{level}}** Международного курса директоров лагерей.\n\nСертификат во вложении. **Номер сертификата:** {{certificate_no}} – проверить: {{verify_url}}\n\nСпасибо, что помогаете готовить новых директоров лагерей по всему миру.\n\nС уважением,'),
('icdc_level.zh', E'您的 ICDC 培训师新级别：{{level}}', E'{{name}}，您好：\n\n祝贺您！ICF 认定您为国际营地主任课程的 **{{level}}**。\n\n随信附上证书。**证书编号：**{{certificate_no}} – 验证地址：{{verify_url}}\n\n感谢您帮助培养全球新一代营地主任。\n\n此致敬礼，'),
('icdc_notice', E'{{event}}: {{name}} – {{course}}', E'**{{event}}** on the ICF website.\n\n**Course:** {{course}} ({{dates}}, {{place}})\n**Participant:** {{name}} ({{email}})\n**Country:** {{country}}\n**Organization / position:** {{organization}}\n**ICF membership:** {{membership}}\n\nReview it in the ICDC panel: {{panel_url}}')
on conflict (key) do nothing;
