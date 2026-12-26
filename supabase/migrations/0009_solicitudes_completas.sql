-- Formulario de alta más completo (26/12/2026): contactos extra, "Somos"/"Intereses", logo de Business Affiliates,
-- renovaciones que paga alguien que no es contacto (la empresa ya era miembro) y donativos de Affiliates.
alter table members add column if not exists logo_path text;  -- en el bucket público "logos"

alter table membership_applications
  add column if not exists extra_contacts jsonb not null default '[]',  -- hasta 3 correos que reciben noticias
  add column if not exists logo_path text,                             -- en el bucket privado hasta que se confirme
  add column if not exists payer_only boolean not null default false;  -- renueva una membresía de la que no es contacto

-- Logos públicos (Business Affiliates en el sitio). Solo el servidor escribe.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('logos', 'logos', true, 2097152, array['image/png','image/jpeg','image/webp'])
on conflict (id) do nothing;
alter table payments add column if not exists person_id uuid references people(id) on delete set null;  -- donativos sin membresía (Affiliates)
