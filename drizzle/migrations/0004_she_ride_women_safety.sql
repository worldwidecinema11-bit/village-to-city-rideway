alter table public.drivers
  add column gender text check (gender in ('male','female')),
  add column women_passengers_only boolean not null default false;
alter table public.profiles add column gender text check (gender in ('male','female'));
alter table public.rides add column women_only boolean not null default false;
create index drivers_gender_idx on public.drivers (gender, status);

drop function public.register_driver(text, text, date, text, text, text, text, text, text, text, text, text, public.vehicle_type, text, text, text, text, double precision, double precision);
create function public.register_driver(_full_name text, _father_name text, _date_of_birth date, _phone text, _emergency_contact text, _village_city text, _district text, _state text, _pincode text, _upi_id text, _bank_account text, _bank_ifsc text, _vehicle_type public.vehicle_type, _vehicle_plate text, _vehicle_model text, _area_kind text, _base_address text, _base_lat double precision, _base_lng double precision, _gender text default null)
 returns void language plpgsql security definer set search_path to 'public'
as $function$
declare _uid uuid := auth.uid(); _upi text := trim(coalesce(_upi_id,'')); _acct text := replace(trim(coalesce(_bank_account,'')), ' ', '');
  _ifsc text := upper(trim(coalesce(_bank_ifsc,'')));
begin
  if _uid is null then raise exception 'Please sign in first'; end if;
  if _gender is null or _gender not in ('male','female') then raise exception 'Choose your gender: Male or Female'; end if;
  if length(trim(coalesce(_full_name,''))) < 2 or length(_full_name) > 100 then raise exception 'Enter your full name'; end if;
  if length(trim(coalesce(_father_name,''))) < 2 or length(_father_name) > 100 then raise exception 'Enter your father''s name'; end if;
  if _date_of_birth is null or _date_of_birth > current_date - interval '18 years' or _date_of_birth < current_date - interval '90 years' then
    raise exception 'Drivers must be at least 18 years old. Check your date of birth';
  end if;
  if coalesce(_phone,'') !~ '^\+?[0-9 \-]{6,20}$' then raise exception 'Enter a valid phone number'; end if;
  if coalesce(_emergency_contact,'') !~ '^\+?[0-9 \-]{6,20}$' then raise exception 'Enter a valid emergency family contact number'; end if;
  if regexp_replace(_emergency_contact, '[^0-9]', '', 'g') = regexp_replace(_phone, '[^0-9]', '', 'g') then
    raise exception 'The emergency contact must be a different number from your own';
  end if;
  if length(trim(coalesce(_village_city,''))) < 2 or length(_village_city) > 100 then raise exception 'Enter your village or city'; end if;
  if length(trim(coalesce(_district,''))) < 2 or length(_district) > 100 then raise exception 'Enter your district'; end if;
  if length(trim(coalesce(_state,''))) < 2 or length(_state) > 100 then raise exception 'Enter your state'; end if;
  if coalesce(_pincode,'') !~ '^[A-Za-z0-9 \-]{3,10}$' then raise exception 'Enter a valid pincode'; end if;
  if _upi = '' and _acct = '' then raise exception 'Enter your UPI ID or your bank account'; end if;
  if _upi <> '' and _upi !~ '^[A-Za-z0-9._\-]{2,60}@[A-Za-z0-9]{2,30}$' then raise exception 'Enter a valid UPI ID, like name@bank'; end if;
  if _acct <> '' and (_acct !~ '^[A-Za-z0-9]{6,34}$' or _ifsc !~ '^[A-Z0-9]{4,15}$') then
    raise exception 'Enter a valid bank account number and IFSC / bank code';
  end if;
  if length(trim(coalesce(_vehicle_plate,''))) < 3 or length(_vehicle_plate) > 20 then raise exception 'Enter a valid vehicle plate'; end if;
  if length(coalesce(_vehicle_model,'')) > 60 then raise exception 'Vehicle model is too long'; end if;
  if _area_kind not in ('village','city') then raise exception 'Choose village or city'; end if;
  if length(trim(coalesce(_base_address,''))) < 2 or length(_base_address) > 300 then raise exception 'Choose your base location'; end if;
  if _base_lat is null or _base_lng is null or abs(_base_lat) > 90 or abs(_base_lng) > 180 then raise exception 'Choose your base location from the list'; end if;

  insert into public.drivers (user_id, full_name, father_name, date_of_birth, phone, emergency_contact, village_city, district, state, pincode,
    upi_id, bank_account, bank_ifsc, vehicle_type, vehicle_plate, vehicle_model, area_kind, base_address, base_lat, base_lng, gender)
  values (_uid, trim(_full_name), trim(_father_name), _date_of_birth, trim(_phone), trim(_emergency_contact), trim(_village_city), trim(_district),
    trim(_state), upper(trim(_pincode)), _upi, _acct, case when _acct = '' then '' else _ifsc end, _vehicle_type, upper(trim(_vehicle_plate)),
    trim(coalesce(_vehicle_model,'')), _area_kind, trim(_base_address), _base_lat, _base_lng, _gender)
  on conflict (user_id) do update set
    full_name = excluded.full_name, father_name = excluded.father_name, date_of_birth = excluded.date_of_birth, phone = excluded.phone,
    emergency_contact = excluded.emergency_contact, village_city = excluded.village_city, district = excluded.district, state = excluded.state,
    pincode = excluded.pincode, upi_id = excluded.upi_id, bank_account = excluded.bank_account, bank_ifsc = excluded.bank_ifsc,
    vehicle_type = excluded.vehicle_type, vehicle_plate = excluded.vehicle_plate, vehicle_model = excluded.vehicle_model,
    area_kind = excluded.area_kind, base_address = excluded.base_address, base_lat = excluded.base_lat, base_lng = excluded.base_lng,
    gender = excluded.gender,
    women_passengers_only = (excluded.gender = 'female' and public.drivers.women_passengers_only),
    status = 'pending', is_online = false, reviewed_at = null, submitted_at = null,
    agreement_signed_at = null, agreement_signature_path = null, agreement_version = null;
  delete from public.driver_verifications where driver_id = _uid;
end $function$;
revoke execute on function public.register_driver(text, text, date, text, text, text, text, text, text, text, text, text, public.vehicle_type, text, text, text, text, double precision, double precision, text) from public, anon;
grant execute on function public.register_driver(text, text, date, text, text, text, text, text, text, text, text, text, public.vehicle_type, text, text, text, text, double precision, double precision, text) to authenticated, service_role;

create function public.set_driver_women_only(_on boolean)
 returns void language plpgsql security definer set search_path to 'public'
as $function$
begin
  update public.drivers set women_passengers_only = coalesce(_on, false)
  where user_id = auth.uid() and status = 'approved' and gender = 'female';
  if not found then raise exception 'Only verified female drivers can use this setting'; end if;
end $function$;
revoke execute on function public.set_driver_women_only(boolean) from public, anon;
grant execute on function public.set_driver_women_only(boolean) to authenticated, service_role;

drop function public.request_ride(public.service_mode, public.vehicle_type, text, double precision, double precision, text, double precision, double precision, double precision, text);
create function public.request_ride(_mode public.service_mode, _vehicle public.vehicle_type, _pickup_address text, _pickup_lat double precision, _pickup_lng double precision, _drop_address text, _drop_lat double precision, _drop_lng double precision, _distance_km double precision, _currency text, _women_only boolean default false)
 returns uuid language plpgsql security definer set search_path to 'public'
as $function$
declare
  _uid uuid := auth.uid(); _hav double precision; _dist numeric; _p public.vehicle_pricing;
  _fare numeric; _rate numeric; _ride uuid; _name text;
begin
  if _uid is null then raise exception 'Please sign in to book a ride'; end if;
  if not exists (select 1 from public.profiles where id = _uid and terms_accepted_at is not null) then
    raise exception 'Please agree to the Terms & Safety Rules before booking';
  end if;
  if _currency not in ('INR','USD','EUR','GBP') then raise exception 'Unsupported currency'; end if;
  if length(trim(coalesce(_pickup_address,''))) < 2 or length(_pickup_address) > 300
     or length(trim(coalesce(_drop_address,''))) < 2 or length(_drop_address) > 300 then
    raise exception 'Choose pickup and drop locations';
  end if;
  if _pickup_lat is null or _pickup_lng is null or _drop_lat is null or _drop_lng is null
     or abs(_pickup_lat) > 90 or abs(_drop_lat) > 90 or abs(_pickup_lng) > 180 or abs(_drop_lng) > 180 then
    raise exception 'Choose pickup and drop locations from the list';
  end if;
  if exists (select 1 from public.rides where customer_id = _uid and status in ('requested','accepted','in_progress')) then
    raise exception 'You already have a ride in progress';
  end if;

  _hav := public.haversine_km(_pickup_lat, _pickup_lng, _drop_lat, _drop_lng);
  if _hav < 0.1 then raise exception 'Pickup and drop are the same place'; end if;
  if _hav > 1500 then raise exception 'That trip is too long to book'; end if;
  if _distance_km is null or _distance_km < _hav or _distance_km > _hav * 3 + 2 then
    _dist := round((_hav * 1.3)::numeric, 2);
  else
    _dist := round(_distance_km::numeric, 2);
  end if;

  select * into _p from public.vehicle_pricing where vehicle_type = _vehicle;
  _fare := round(greatest(_p.min_fare, _p.base_fare + _p.per_km * _dist));
  select coalesce((rates->>_currency)::numeric, 1) into _rate from public.app_settings;
  select full_name into _name from public.profiles where id = _uid;

  if coalesce(_women_only, false) then
    update public.profiles set gender = 'female' where id = _uid and gender is distinct from 'female';
  end if;

  insert into public.rides (customer_id, customer_name, service_mode, vehicle_type, pickup_address, pickup_lat, pickup_lng,
    drop_address, drop_lat, drop_lng, distance_km, fare_base, currency, fare_display, women_only)
  values (_uid, coalesce(_name,''), _mode, _vehicle, trim(_pickup_address), _pickup_lat, _pickup_lng,
    trim(_drop_address), _drop_lat, _drop_lng, _dist, _fare, _currency, round(_fare * _rate, 2), coalesce(_women_only, false))
  returning id into _ride;

  insert into public.ride_otps (ride_id, customer_id, otp)
  values (_ride, _uid, lpad(floor(random() * 10000)::int::text, 4, '0'));
  return _ride;
end $function$;
revoke execute on function public.request_ride(public.service_mode, public.vehicle_type, text, double precision, double precision, text, double precision, double precision, double precision, text, boolean) from public, anon;
grant execute on function public.request_ride(public.service_mode, public.vehicle_type, text, double precision, double precision, text, double precision, double precision, double precision, text, boolean) to authenticated, service_role;

drop function public.list_open_requests();
create function public.list_open_requests()
 returns table(id uuid, service_mode public.service_mode, pickup_address text, drop_address text, distance_km numeric, fare_base numeric, pickup_distance_km numeric, commission_estimate numeric, created_at timestamp with time zone, women_only boolean)
 language plpgsql stable security definer set search_path to 'public'
as $function$
declare _d public.drivers; _pct numeric;
begin
  select * into _d from public.drivers d where d.user_id = auth.uid();
  if not found or _d.status <> 'approved' or not _d.is_online then return; end if;
  select commission_percent into _pct from public.app_settings;
  return query
    select r.id, r.service_mode, r.pickup_address, r.drop_address, r.distance_km, r.fare_base,
      round(public.haversine_km(_d.base_lat, _d.base_lng, r.pickup_lat, r.pickup_lng)::numeric, 1),
      round(r.fare_base * _pct / 100, 2), r.created_at, r.women_only
    from public.rides r
    where r.status = 'requested' and r.vehicle_type = _d.vehicle_type and r.customer_id <> _d.user_id
      and (not r.women_only or _d.gender = 'female')
      and (not _d.women_passengers_only
           or exists (select 1 from public.profiles p where p.id = r.customer_id and p.gender = 'female'))
      and public.haversine_km(_d.base_lat, _d.base_lng, r.pickup_lat, r.pickup_lng) <= 60
    order by r.created_at desc
    limit 30;
end $function$;
revoke execute on function public.list_open_requests() from public, anon;
grant execute on function public.list_open_requests() to authenticated, service_role;

create or replace function public.accept_ride(_ride uuid)
 returns void language plpgsql security definer set search_path to 'public'
as $function$
declare _d public.drivers; _r public.rides; _pct numeric;
begin
  select * into _d from public.drivers where user_id = auth.uid() for update;
  if not found or _d.status <> 'approved' then raise exception 'Your driver account is not approved yet'; end if;
  if not _d.is_online then raise exception 'Go online to accept rides'; end if;
  if exists (select 1 from public.rides where driver_id = _d.user_id and status in ('accepted','in_progress')) then
    raise exception 'Finish your current ride first';
  end if;
  if exists (select 1 from public.rides where driver_id = _d.user_id and status = 'completed' and payment_status = 'unpaid') then
    raise exception 'Confirm the payment for your last ride first';
  end if;
  select * into _r from public.rides where id = _ride for update;
  if not found or _r.status <> 'requested' then raise exception 'This ride was already taken'; end if;
  if _r.customer_id = _d.user_id then raise exception 'You cannot accept your own ride'; end if;
  if _r.vehicle_type <> _d.vehicle_type then raise exception 'This ride needs a different vehicle'; end if;
  if _r.women_only and _d.gender is distinct from 'female' then
    raise exception 'This ride is for verified female drivers only';
  end if;
  if _d.women_passengers_only and not exists (select 1 from public.profiles p where p.id = _r.customer_id and p.gender = 'female') then
    raise exception 'You have chosen to accept women passengers only';
  end if;
  select commission_percent into _pct from public.app_settings;
  if _d.wallet_balance < round(_r.fare_base * _pct / 100, 2) then
    raise exception 'Wallet balance is too low for this ride. Please recharge';
  end if;
  update public.rides set driver_id = _d.user_id, status = 'accepted', accepted_at = now() where id = _ride;
end $function$;

drop function public.get_ride_driver(uuid);
create function public.get_ride_driver(_ride uuid)
 returns table(full_name text, phone text, vehicle_type public.vehicle_type, vehicle_plate text, vehicle_model text, selfie_path text, verified_female boolean)
 language sql stable security definer set search_path to 'public'
as $function$
  select d.full_name, d.phone, d.vehicle_type, d.vehicle_plate, d.vehicle_model,
    (select file_path from public.driver_documents dd where dd.driver_id = d.user_id and dd.doc_type = 'selfie'),
    (d.gender = 'female' and d.status = 'approved') is true
  from public.rides r join public.drivers d on d.user_id = r.driver_id
  where r.id = _ride and r.status in ('accepted','in_progress','completed')
    and (r.customer_id = auth.uid() or public.has_role(auth.uid(), 'admin'))
$function$;
revoke execute on function public.get_ride_driver(uuid) from public, anon;
grant execute on function public.get_ride_driver(uuid) to authenticated, service_role;

create or replace function public.admin_stats()
 returns jsonb language plpgsql stable security definer set search_path to 'public'
as $function$
declare _out jsonb;
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Admins only'; end if;
  select jsonb_build_object(
    'rides_completed', (select count(*) from public.rides where status = 'completed'),
    'rides_active', (select count(*) from public.rides where status in ('requested','accepted','in_progress')),
    'rides_cancelled', (select count(*) from public.rides where status = 'cancelled'),
    'rides_unpaid', (select count(*) from public.rides where status = 'completed' and payment_status = 'unpaid'),
    'gross_fares', (select coalesce(sum(fare_base), 0) from public.rides where status = 'completed' and payment_status = 'paid'),
    'commission_revenue', (select coalesce(sum(commission_amount), 0) from public.rides where status = 'completed' and payment_status = 'paid'),
    'village_revenue', (select coalesce(sum(commission_amount), 0) from public.rides where status = 'completed' and payment_status = 'paid' and service_mode in ('village_local','village_to_city')),
    'city_revenue', (select coalesce(sum(commission_amount), 0) from public.rides where status = 'completed' and payment_status = 'paid' and service_mode = 'city_metro'),
    'by_mode', (select coalesce(jsonb_agg(jsonb_build_object('mode', m.mode, 'rides', m.rides, 'fares', m.fares, 'commission', m.commission)), '[]'::jsonb)
      from (select service_mode::text as mode, count(*) as rides, sum(fare_base) as fares, sum(commission_amount) as commission
            from public.rides where status = 'completed' and payment_status = 'paid' group by service_mode) m),
    'daily', (select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'rides', d.rides, 'commission', d.commission) order by d.day), '[]'::jsonb)
      from (select g.day::date as day, count(r.id) as rides, coalesce(sum(r.commission_amount), 0) as commission
            from generate_series(current_date - 13, current_date, interval '1 day') g(day)
            left join public.rides r on r.status = 'completed' and r.payment_status = 'paid' and r.completed_at::date = g.day::date
            group by g.day) d),
    'drivers_total', (select count(*) from public.drivers),
    'drivers_pending', (select count(*) from public.drivers where status = 'pending'),
    'drivers_approved', (select count(*) from public.drivers where status = 'approved'),
    'drivers_online', (select count(*) from public.drivers where is_online),
    'drivers_female_verified', (select count(*) from public.drivers where gender = 'female' and status = 'approved'),
    'women_rides_completed', (select count(*) from public.rides where women_only and status = 'completed'),
    'women_rides_active', (select count(*) from public.rides where women_only and status in ('requested','accepted','in_progress')),
    'wallet_total', (select coalesce(sum(wallet_balance), 0) from public.drivers),
    'sos_open', (select count(*) from public.sos_alerts where not resolved),
    'reviews_count', (select count(*) from public.ride_reviews),
    'driver_rating_avg', (select coalesce(round(avg(driver_rating), 1), 0) from public.ride_reviews),
    'company_rating_avg', (select coalesce(round(avg(company_rating), 1), 0) from public.ride_reviews)
  ) into _out;
  return _out;
end $function$;