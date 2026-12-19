-- Panel de membresías: altas a mano, edición y etiquetas (ver docs/miembros.md, "Panel de membresías").

-- "Somos" (tipo de campamento u organización) e "Intereses": códigos de las listas de src/lib/members/tags.ts.
-- Reemplazan a "Other ICF Status" en pantalla (la columna se conserva con lo que traía la hoja).
alter table members add column if not exists segments text[] not null default '{}';
alter table members add column if not exists interests text[] not null default '{}';

-- Pagos que junta otra persona (p. ej. un miembro de Rusia o China que reúne los pagos de varios y los manda juntos).
alter table payments add column if not exists collected_by text;
alter table payments drop constraint if exists payments_provider_check;
alter table payments add constraint payments_provider_check
  check (provider in ('stripe','paypal','bank_transfer','cash','collector','organizer','other','legacy'));

-- La vista member_status fija sus columnas al crearse: se vuelve a crear para incluir las columnas nuevas.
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
