-- Biblioteca (31/12/2026): cuando un miembro manda material, el aviso (con su nombre y correo) llega a este buzón.
-- El correo de quien lo manda NO se guarda en Sanity (su contenido es público): solo aquí y en audit_log.
insert into settings (key, value) values ('notify_library', 'communications@icfconnect.net') on conflict (key) do nothing;
