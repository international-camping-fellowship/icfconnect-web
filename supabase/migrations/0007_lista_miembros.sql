-- "Member List" (antes "Campamentos miembros"): ahora también salen las membresías individuales (decidido por Pablo,
-- 22/12/2026: solo se muestra nombre, país, vigencia y fecha de término). Los Affiliates no salen: no son una membresía.
create or replace function member_directory(q text, kinds text[], country_code text, include_expired boolean, page int, page_size int)
returns table (id uuid, kind text, name text, country text, active boolean, expiry_date date, total bigint)
language sql stable as $$
  select s.id, s.kind, s.name, s.country, s.active, s.expiry_date, count(*) over ()
  from member_status s
  where s.kind = any (kinds)
    and s.in_directory and not s.prospect and s.expiry_date is not null
    and (include_expired or s.active)
    and (country_code is null or s.country = country_code)
    and (q is null or s.name ilike '%' || q || '%')
  order by s.active desc, s.name
  limit least(page_size, 100) offset greatest(page, 0) * least(page_size, 100);
$$;
create or replace function member_directory_countries(include_expired boolean)
returns table (country text, n bigint)
language sql stable as $$
  select country, count(*) from member_status
  where kind in ('camp', 'association', 'business', 'individual') and in_directory and not prospect and expiry_date is not null
    and (include_expired or active) and country is not null
  group by country order by country;
$$;
revoke execute on function member_directory(text, text[], text, boolean, int, int) from public, anon, authenticated;
revoke execute on function member_directory_countries(boolean) from public, anon, authenticated;
grant execute on function member_directory(text, text[], text, boolean, int, int) to service_role;
grant execute on function member_directory_countries(boolean) to service_role;
