alter table public.drivers
  add column service_range_km integer default 50 check (service_range_km in (5, 10, 25, 50, 100));
comment on column public.drivers.service_range_km is 'How far from the driver a pickup may be, in km. NULL means unlimited.';
alter table public.rides add column driver_speed_kmh numeric;

insert into public.vehicle_pricing (vehicle_type, base_fare, per_km, min_fare)
values ('auto', 25, 9, 40) on conflict (vehicle_type) do nothing;

create function public.set_driver_range(_km integer)
 returns void language plpgsql security definer set search_path to 'public'
as $function$
begin
  if _km is not null and _km not in (5, 10, 25, 50, 100) then raise exception 'Choose 5, 10, 25, 50, 100 km or Unlimited'; end if;
  update public.drivers set service_range_km = _km where user_id = auth.uid();
  if not found then raise exception 'Sign up as a driver first'; end if;
end $function$;
revoke execute on function public.set_driver_range(integer) from public, anon;
grant execute on function public.set_driver_range(integer) to authenticated, service_role;

drop function public.update_driver_location(double precision, double precision);
create function public.update_driver_location(_lat double precision, _lng double precision, _speed_kmh double precision default null)
 returns void language plpgsql security definer set search_path to 'public'
as $function$
declare _speed numeric := case when _speed_kmh is null or _speed_kmh < 0 or _speed_kmh > 300 then null else round(_speed_kmh::numeric) end;
begin
  if auth.uid() is null or _lat is null or _lng is null or abs(_lat) > 90 or abs(_lng) > 180 then return; end if;
  update public.drivers set last_lat = _lat, last_lng = _lng, last_loc_at = now()
  where user_id = auth.uid() and status = 'approved';
  update public.rides set driver_lat = _lat, driver_lng = _lng, driver_loc_at = now(), driver_speed_kmh = _speed
  where driver_id = auth.uid() and status in ('accepted','in_progress');
end $function$;
revoke execute on function public.update_driver_location(double precision, double precision, double precision) from public, anon;
grant execute on function public.update_driver_location(double precision, double precision, double precision) to authenticated, service_role;

-- Today's paid earnings (fare minus commission) and the driver's average rating.
create function public.driver_today(_since timestamp with time zone)
 returns jsonb language sql stable security definer set search_path to 'public'
as $function$
  select jsonb_build_object(
    'earnings', (select coalesce(sum(r.fare_base - coalesce(r.commission_amount, 0)), 0) from public.rides r
      where r.driver_id = auth.uid() and r.status = 'completed' and r.payment_status = 'paid'
        and r.completed_at >= greatest(_since, now() - interval '2 days')),
    'rides', (select count(*) from public.rides r
      where r.driver_id = auth.uid() and r.status = 'completed' and r.payment_status = 'paid'
        and r.completed_at >= greatest(_since, now() - interval '2 days')),
    'rating', (select coalesce(round(avg(v.driver_rating), 1), 0) from public.ride_reviews v where v.driver_id = auth.uid() and not v.hidden),
    'reviews', (select count(*) from public.ride_reviews v where v.driver_id = auth.uid() and not v.hidden)
  )
$function$;
revoke execute on function public.driver_today(timestamp with time zone) from public, anon;
grant execute on function public.driver_today(timestamp with time zone) to authenticated, service_role;

CREATE OR REPLACE FUNCTION public.list_open_requests()
 RETURNS TABLE(id uuid, service_mode service_mode, pickup_address text, drop_address text, distance_km numeric, fare_base numeric, pickup_distance_km numeric, commission_estimate numeric, created_at timestamp with time zone, women_only boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare _d public.drivers; _pct numeric; _lat double precision; _lng double precision;
begin
  select * into _d from public.drivers d where d.user_id = auth.uid();
  if not found or _d.status <> 'approved' or not _d.is_online then return; end if;
  select commission_percent into _pct from public.app_settings;
  if _d.last_loc_at > now() - interval '15 minutes' then _lat := _d.last_lat; _lng := _d.last_lng;
  else _lat := _d.base_lat; _lng := _d.base_lng; end if;
  return query
    select r.id, r.service_mode, r.pickup_address, r.drop_address, r.distance_km, r.fare_base,
      round(public.haversine_km(_lat, _lng, r.pickup_lat, r.pickup_lng)::numeric, 1),
      round(r.fare_base * _pct / 100, 2), r.created_at, r.women_only
    from public.rides r
    where r.status = 'requested' and r.vehicle_type = _d.vehicle_type and r.customer_id <> _d.user_id
      and _d.user_id <> all (r.declined_driver_ids)
      and (not r.women_only or _d.gender = 'female')
      and (not _d.women_passengers_only
           or exists (select 1 from public.profiles p where p.id = r.customer_id and p.gender = 'female'))
      and public.haversine_km(_lat, _lng, r.pickup_lat, r.pickup_lng) <= coalesce(_d.service_range_km, 100000)
    order by public.haversine_km(_lat, _lng, r.pickup_lat, r.pickup_lng), r.created_at
    limit 30;
end
$function$;

CREATE OR REPLACE FUNCTION public.match_ride(_ride uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare _r public.rides; _pct numeric; _female boolean; _drv uuid; _lat double precision; _lng double precision; _at timestamptz;
begin
  select * into _r from public.rides where id = _ride for update;
  if not found or _r.status <> 'requested' then return null; end if;
  select commission_percent into _pct from public.app_settings;
  select (p.gender = 'female') is true into _female from public.profiles p where p.id = _r.customer_id;

  select d.user_id,
    case when d.last_loc_at > now() - interval '15 minutes' then d.last_lat end,
    case when d.last_loc_at > now() - interval '15 minutes' then d.last_lng end,
    case when d.last_loc_at > now() - interval '15 minutes' then d.last_loc_at end
  into _drv, _lat, _lng, _at
  from public.drivers d
  where d.status = 'approved' and d.is_online and d.vehicle_type = _r.vehicle_type
    and d.user_id <> _r.customer_id
    and d.user_id <> all (_r.declined_driver_ids)
    and d.wallet_balance >= round(_r.fare_base * _pct / 100, 2)
    and (not _r.women_only or d.gender = 'female')
    and (not d.women_passengers_only or coalesce(_female, false))
    and not exists (select 1 from public.rides x where x.driver_id = d.user_id
      and (x.status in ('accepted','in_progress') or (x.status = 'completed' and x.payment_status = 'unpaid')))
    and public.haversine_km(
      case when d.last_loc_at > now() - interval '15 minutes' then d.last_lat else d.base_lat end,
      case when d.last_loc_at > now() - interval '15 minutes' then d.last_lng else d.base_lng end,
      _r.pickup_lat, _r.pickup_lng) <= coalesce(d.service_range_km, 100000)
  order by public.haversine_km(
      case when d.last_loc_at > now() - interval '15 minutes' then d.last_lat else d.base_lat end,
      case when d.last_loc_at > now() - interval '15 minutes' then d.last_lng else d.base_lng end,
      _r.pickup_lat, _r.pickup_lng)
  limit 1
  for update of d skip locked;

  if _drv is null then return null; end if;
  update public.rides set driver_id = _drv, status = 'accepted', accepted_at = now(), matched_auto = true,
    driver_lat = _lat, driver_lng = _lng, driver_loc_at = _at
  where id = _ride;
  return _drv;
end
$function$;
