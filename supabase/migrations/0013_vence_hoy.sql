-- Correo del día en que vence la membresía (Pablo, 28/12/2026). Se manda una vez, el mismo día del vencimiento,
-- solo si las tareas automáticas están prendidas. El texto se edita en el panel (Textos de los correos).
insert into email_templates (key, subject, body) values
('expiry_day', 'Your ICF membership expires today – {{member_name}}',
'Dear {{contact_name}},

The **{{membership}}** of **{{member_name}}** expires **today, {{expiry_date}}**.

Renew today to keep your place in our worldwide network of camps without interruption:
{{renew_link}}

If you have any questions, simply reply to this email. If you have already renewed, thank you, and please disregard this message.')
on conflict (key) do nothing;
