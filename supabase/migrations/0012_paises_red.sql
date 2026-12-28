-- Países de toda la red de la ICF (miembros vigentes y pasados, Affiliates y contactos): solo códigos de país,
-- sin ningún dato personal. Lo usa la franja "Campamentos en todo el mundo" de la portada.
create or replace function network_countries() returns table (country text)
language sql stable security definer set search_path = public as $$
  select distinct c from (select country c from members union select country from people) x
  where c ~ '^[A-Z]{2}$' order by 1;
$$;
revoke all on function network_countries() from public, anon, authenticated;
grant execute on function network_countries() to service_role;
