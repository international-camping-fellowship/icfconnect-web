-- Biblioteca (31/12/2026): documentos y videos cortos que suben miembros y la ICF. Bucket PRIVADO: el sitio revisa
-- quién puede ver cada material y da un enlace firmado que dura poco. El navegador sube directo a Supabase con una
-- dirección firmada (así no pasa por el límite de tamaño de Vercel). 50 MB es el máximo por archivo del plan gratis.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('library', 'library', false, 52428800, array[
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'video/mp4', 'video/quicktime', 'video/webm'
])
on conflict (id) do nothing;
