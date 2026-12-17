-- ---------- owner lock ----------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''), 100))
  on conflict (id) do nothing;
  if new.email_confirmed_at is not null
     and exists (select 1 from public.admin_emails where lower(email) = lower(new.email)) then
    insert into public.user_roles (user_id, role) values (new.id, 'admin') on conflict do nothing;
  end if;
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create or replace function public.handle_user_confirmed()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.admin_emails where lower(email) = lower(new.email)) then
    insert into public.user_roles (user_id, role) values (new.id, 'admin') on conflict do nothing;
  end if;
  return new;
end $$;
revoke execute on function public.handle_user_confirmed() from public, anon, authenticated;
create trigger on_auth_user_confirmed after update of email_confirmed_at on auth.users
  for each row when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
  execute function public.handle_user_confirmed();

-- ---------- driver biodata ----------
alter table public.drivers
  add column father_name text not null default '',
  add column date_of_birth date,
  add column village_city text not null default '',
  add column district text not null default '',
  add column state text not null default '',
  add column pincode text not null default '',
  add column emergency_contact text not null default '',
  add column upi_id text not null default '',
  add column bank_account text not null default '',
  add column bank_ifsc text not null default '',
  add column agreement_signed_at timestamptz,
  add column agreement_signature_path text,
  add column agreement_version text,
  add column submitted_at timestamptz;

create table public.driver_verifications (
  driver_id uuid primary key references public.drivers(user_id) on delete cascade,
  result text not null check (result in ('passed','review')),
  summary text not null default '',
  reasons jsonb not null default '[]'::jsonb,
  checks jsonb not null default '{}'::jsonb,
  checked_at timestamptz not null default now()
);
grant select on public.driver_verifications to authenticated;
grant all on public.driver_verifications to service_role;
alter table public.driver_verifications enable row level security;
create policy "Admin reads verification results" on public.driver_verifications for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

drop function public.register_driver(text,text,public.vehicle_type,text,text,text,text,double precision,double precision);
create function public.register_driver(
  _full_name text, _father_name text, _date_of_birth date, _phone text, _emergency_contact text,
  _village_city text, _district text, _state text, _pincode text,
  _upi_id text, _bank_account text, _bank_ifsc text,
  _vehicle_type public.vehicle_type, _vehicle_plate text, _vehicle_model text,
  _area_kind text, _base_address text, _base_lat double precision, _base_lng double precision)
returns void language plpgsql security definer set search_path = public as $$
declare _uid uuid := auth.uid(); _upi text := trim(coalesce(_upi_id,'')); _acct text := replace(trim(coalesce(_bank_account,'')), ' ', '');
  _ifsc text := upper(trim(coalesce(_bank_ifsc,'')));
begin
  if _uid is null then raise exception 'Please sign in first'; end if;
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
    upi_id, bank_account, bank_ifsc, vehicle_type, vehicle_plate, vehicle_model, area_kind, base_address, base_lat, base_lng)
  values (_uid, trim(_full_name), trim(_father_name), _date_of_birth, trim(_phone), trim(_emergency_contact), trim(_village_city), trim(_district),
    trim(_state), upper(trim(_pincode)), _upi, _acct, case when _acct = '' then '' else _ifsc end, _vehicle_type, upper(trim(_vehicle_plate)),
    trim(coalesce(_vehicle_model,'')), _area_kind, trim(_base_address), _base_lat, _base_lng)
  on conflict (user_id) do update set
    full_name = excluded.full_name, father_name = excluded.father_name, date_of_birth = excluded.date_of_birth, phone = excluded.phone,
    emergency_contact = excluded.emergency_contact, village_city = excluded.village_city, district = excluded.district, state = excluded.state,
    pincode = excluded.pincode, upi_id = excluded.upi_id, bank_account = excluded.bank_account, bank_ifsc = excluded.bank_ifsc,
    vehicle_type = excluded.vehicle_type, vehicle_plate = excluded.vehicle_plate, vehicle_model = excluded.vehicle_model,
    area_kind = excluded.area_kind, base_address = excluded.base_address, base_lat = excluded.base_lat, base_lng = excluded.base_lng,
    status = 'pending', is_online = false, reviewed_at = null, submitted_at = null,
    agreement_signed_at = null, agreement_signature_path = null, agreement_version = null;
  delete from public.driver_verifications where driver_id = _uid;
end $$;

-- documents cannot change once the application is submitted or approved
create or replace function public.guard_driver_documents()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.drivers d where d.user_id = new.driver_id and d.status <> 'approved' and d.submitted_at is null) then
    raise exception 'Your documents are locked. Reopen your application to change them';
  end if;
  return new;
end $$;
revoke execute on function public.guard_driver_documents() from public, anon, authenticated;
create trigger driver_documents_guard before insert or update on public.driver_documents
  for each row execute function public.guard_driver_documents();

drop policy "Drivers upload own documents" on storage.objects;
drop policy "Drivers replace own documents" on storage.objects;
create policy "Drivers upload own documents" on storage.objects for insert to authenticated
  with check (bucket_id = 'driver-docs' and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (select 1 from public.drivers d where d.user_id = (select auth.uid()) and d.status <> 'approved' and d.submitted_at is null));
create policy "Drivers replace own documents" on storage.objects for update to authenticated
  using (bucket_id = 'driver-docs' and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (select 1 from public.drivers d where d.user_id = (select auth.uid()) and d.status <> 'approved' and d.submitted_at is null))
  with check (bucket_id = 'driver-docs' and (storage.foldername(name))[1] = (select auth.uid())::text);

create function public.submit_driver_application(_signature_path text, _agreement_version text)
returns void language plpgsql security definer set search_path = public as $$
declare _uid uuid := auth.uid(); _d public.drivers; _missing text;
begin
  select * into _d from public.drivers where user_id = _uid for update;
  if not found then raise exception 'Fill in your details first'; end if;
  if _d.status = 'approved' then raise exception 'Your account is already approved'; end if;
  if _d.submitted_at is not null then raise exception 'Your application is already submitted'; end if;
  if _d.date_of_birth is null or _d.father_name = '' then raise exception 'Complete your biodata first'; end if;
  select string_agg(t.label, ', ') into _missing
  from (values ('aadhaar_front','Aadhaar front'), ('aadhaar_back','Aadhaar back'), ('driving_license_front','Driving Licence front'),
    ('driving_license_back','Driving Licence back'), ('vehicle_rc','Vehicle RC'), ('insurance','Vehicle Insurance'),
    ('vehicle_photo','Vehicle photo'), ('selfie','Selfie')) as t(kind, label)
  where not exists (select 1 from public.driver_documents dd where dd.driver_id = _uid and dd.doc_type::text = t.kind);
  if _missing is not null then raise exception 'Upload these documents first: %', _missing; end if;
  if not exists (select 1 from public.driver_documents dd where dd.driver_id = _uid and dd.doc_type::text in ('pan_card','ration_card','passport')) then
    raise exception 'Upload at least one more ID: PAN Card, Ration Card or Passport';
  end if;
  if _signature_path is null or _signature_path not like _uid::text || '/signature%' then
    raise exception 'Sign the Driver Agreement first';
  end if;
  if length(coalesce(_agreement_version,'')) < 1 or length(_agreement_version) > 20 then raise exception 'Agree to the Driver Agreement first'; end if;
  update public.drivers set agreement_signed_at = now(), agreement_signature_path = _signature_path,
    agreement_version = _agreement_version, submitted_at = now(), status = 'pending', reviewed_at = null
  where user_id = _uid;
  delete from public.driver_verifications where driver_id = _uid;
end $$;

create function public.reopen_driver_application()
returns void language plpgsql security definer set search_path = public as $$
declare _uid uuid := auth.uid();
begin
  update public.drivers set submitted_at = null, status = 'pending', reviewed_at = null,
    agreement_signed_at = null, agreement_signature_path = null, agreement_version = null
  where user_id = _uid and status <> 'approved';
  if not found then raise exception 'Your application cannot be reopened'; end if;
  delete from public.driver_verifications where driver_id = _uid;
end $$;

create or replace function public.admin_set_driver_status(_driver uuid, _status public.driver_status)
returns void language plpgsql security definer set search_path = public as $$
declare _d public.drivers;
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Admins only'; end if;
  select * into _d from public.drivers where user_id = _driver for update;
  if not found then raise exception 'Driver not found'; end if;
  if _status = 'approved' and _d.submitted_at is null then
    raise exception 'This driver has not submitted all documents and the signed agreement yet';
  end if;
  update public.drivers set status = _status, reviewed_at = now(),
    is_online = case when _status = 'approved' then is_online else false end
  where user_id = _driver;
end $$;

-- ---------- ride safety and payment ----------
alter table public.rides
  add column safety_confirmed_at timestamptz,
  add column payment_status text not null default 'unpaid' check (payment_status in ('unpaid','paid')),
  add column payment_method text check (payment_method in ('cash','online')),
  add column paid_at timestamptz;
update public.rides set payment_status = 'paid', payment_method = 'cash', paid_at = completed_at where status = 'completed';
create index rides_driver_unpaid_idx on public.rides (driver_id) where status = 'completed' and payment_status = 'unpaid';

create function public.confirm_ride_safety(_ride uuid, _driver_ok boolean, _passenger_ok boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not coalesce(_driver_ok, false) or not coalesce(_passenger_ok, false) then
    raise exception 'Confirm both safety checks before starting the ride';
  end if;
  update public.rides set safety_confirmed_at = now()
  where id = _ride and driver_id = auth.uid() and status = 'accepted';
  if not found then raise exception 'Ride not found'; end if;
end $$;

create or replace function public.start_ride(_ride uuid, _otp text)
returns boolean language plpgsql security definer set search_path = public as $$
declare _r public.rides; _o public.ride_otps;
begin
  select * into _r from public.rides where id = _ride and driver_id = auth.uid() for update;
  if not found or _r.status <> 'accepted' then raise exception 'Ride not found'; end if;
  if _r.safety_confirmed_at is null then raise exception 'Confirm the safety checklist before starting the ride'; end if;
  select * into _o from public.ride_otps where ride_id = _ride for update;
  if _o.attempts >= 5 then raise exception 'Too many wrong codes. Ask the customer to cancel and rebook'; end if;
  if _o.otp <> _otp then
    update public.ride_otps set attempts = attempts + 1 where ride_id = _ride;
    return false;
  end if;
  update public.rides set status = 'in_progress', started_at = now() where id = _ride;
  return true;
end $$;

create or replace function public.cancel_ride(_ride uuid)
returns void language plpgsql security definer set search_path = public as $$
declare _uid uuid := auth.uid(); _r public.rides;
begin
  select * into _r from public.rides where id = _ride for update;
  if not found then raise exception 'Ride not found'; end if;
  if _r.customer_id = _uid then
    if _r.status not in ('requested','accepted') then raise exception 'This ride can no longer be cancelled'; end if;
    update public.rides set status = 'cancelled' where id = _ride;
  elsif _r.driver_id = _uid then
    if _r.status <> 'accepted' then raise exception 'This ride can no longer be released'; end if;
    update public.rides set status = 'requested', driver_id = null, accepted_at = null, safety_confirmed_at = null,
      driver_lat = null, driver_lng = null, driver_loc_at = null where id = _ride;
  else
    raise exception 'Ride not found';
  end if;
end $$;

create or replace function public.accept_ride(_ride uuid)
returns void language plpgsql security definer set search_path = public as $$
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
  select commission_percent into _pct from public.app_settings;
  if _d.wallet_balance < round(_r.fare_base * _pct / 100, 2) then
    raise exception 'Wallet balance is too low for this ride. Please recharge';
  end if;
  update public.rides set driver_id = _d.user_id, status = 'accepted', accepted_at = now() where id = _ride;
end $$;

-- completing a ride fixes the split; the commission moves when the payment is confirmed
create or replace function public.complete_ride(_ride uuid)
returns void language plpgsql security definer set search_path = public as $$
declare _r public.rides; _pct numeric; _commission numeric;
begin
  select * into _r from public.rides where id = _ride and driver_id = auth.uid() for update;
  if not found or _r.status <> 'in_progress' then raise exception 'Ride not found'; end if;
  select commission_percent into _pct from public.app_settings;
  _commission := round(_r.fare_base * _pct / 100, 2);
  update public.rides set status = 'completed', completed_at = now(), commission_percent = _pct,
    commission_amount = _commission, driver_earnings = _r.fare_base - _commission where id = _ride;
end $$;

create function public.confirm_cash_payment(_ride uuid)
returns void language plpgsql security definer set search_path = public as $$
declare _r public.rides; _balance numeric;
begin
  select * into _r from public.rides where id = _ride and driver_id = auth.uid() for update;
  if not found or _r.status <> 'completed' or _r.payment_status <> 'unpaid' then raise exception 'Ride not found'; end if;
  update public.drivers set wallet_balance = wallet_balance - _r.commission_amount where user_id = _r.driver_id
    returning wallet_balance into _balance;
  update public.rides set payment_status = 'paid', payment_method = 'cash', paid_at = now() where id = _ride;
  insert into public.wallet_transactions (driver_id, amount, kind, ride_id, note, balance_after)
  values (_r.driver_id, -_r.commission_amount, 'commission', _ride, _r.commission_percent::text || '% commission on a cash ride', _balance);
  if _balance <= 0 then update public.drivers set is_online = false where user_id = _r.driver_id; end if;
end $$;

-- ---------- customer terms ----------
alter table public.profiles add column terms_accepted_at timestamptz;

create function public.accept_customer_terms()
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Please sign in first'; end if;
  update public.profiles set terms_accepted_at = now() where id = auth.uid();
end $$;

create or replace function public.request_ride(
  _mode public.service_mode, _vehicle public.vehicle_type,
  _pickup_address text, _pickup_lat double precision, _pickup_lng double precision,
  _drop_address text, _drop_lat double precision, _drop_lng double precision,
  _distance_km double precision, _currency text)
returns uuid language plpgsql security definer set search_path = public as $$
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

  insert into public.rides (customer_id, customer_name, service_mode, vehicle_type, pickup_address, pickup_lat, pickup_lng,
    drop_address, drop_lat, drop_lng, distance_km, fare_base, currency, fare_display)
  values (_uid, coalesce(_name,''), _mode, _vehicle, trim(_pickup_address), _pickup_lat, _pickup_lng,
    trim(_drop_address), _drop_lat, _drop_lng, _dist, _fare, _currency, round(_fare * _rate, 2))
  returning id into _ride;

  insert into public.ride_otps (ride_id, customer_id, otp)
  values (_ride, _uid, lpad(floor(random() * 10000)::int::text, 4, '0'));
  return _ride;
end $$;

-- ---------- reviews ----------
create table public.ride_reviews (
  ride_id uuid primary key references public.rides(id) on delete cascade,
  customer_id uuid not null,
  driver_id uuid not null references public.drivers(user_id) on delete cascade,
  customer_name text not null default '',
  driver_rating int not null check (driver_rating between 1 and 5),
  driver_comment text not null default '',
  company_rating int not null check (company_rating between 1 and 5),
  company_comment text not null default '',
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index ride_reviews_driver_idx on public.ride_reviews (driver_id, created_at desc);
create index ride_reviews_customer_idx on public.ride_reviews (customer_id, created_at desc);
create index ride_reviews_created_idx on public.ride_reviews (created_at desc);
grant select, update on public.ride_reviews to authenticated;
grant all on public.ride_reviews to service_role;
alter table public.ride_reviews enable row level security;
create policy "Ride parties and admin read reviews" on public.ride_reviews for select to authenticated
  using (customer_id = (select auth.uid()) or driver_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins hide reviews" on public.ride_reviews for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));

create function public.submit_ride_review(_ride uuid, _driver_rating int, _driver_comment text, _company_rating int, _company_comment text)
returns void language plpgsql security definer set search_path = public as $$
declare _r public.rides;
begin
  select * into _r from public.rides where id = _ride and customer_id = auth.uid();
  if not found or _r.status <> 'completed' then raise exception 'Ride not found'; end if;
  if _r.payment_status <> 'paid' then raise exception 'You can rate this ride after it is paid'; end if;
  if _driver_rating is null or _driver_rating not between 1 and 5 or _company_rating is null or _company_rating not between 1 and 5 then
    raise exception 'Choose 1 to 5 stars for both the driver and the service';
  end if;
  if length(coalesce(_driver_comment,'')) > 500 or length(coalesce(_company_comment,'')) > 500 then
    raise exception 'Comments can be up to 500 characters';
  end if;
  insert into public.ride_reviews (ride_id, customer_id, driver_id, customer_name, driver_rating, driver_comment, company_rating, company_comment)
  values (_ride, _r.customer_id, _r.driver_id, _r.customer_name, _driver_rating, trim(coalesce(_driver_comment,'')), _company_rating, trim(coalesce(_company_comment,'')));
exception when unique_violation then
  raise exception 'You already rated this ride';
end $$;

create function public.public_reviews()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'count', (select count(*) from public.ride_reviews where not hidden),
    'driver_avg', (select coalesce(round(avg(driver_rating), 1), 0) from public.ride_reviews where not hidden),
    'company_avg', (select coalesce(round(avg(company_rating), 1), 0) from public.ride_reviews where not hidden),
    'items', (select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc), '[]'::jsonb) from (
      select rv.ride_id as id, coalesce(nullif(split_part(rv.customer_name, ' ', 1), ''), 'Rider') as customer,
        split_part(d.full_name, ' ', 1) as driver, r.service_mode::text as mode,
        rv.driver_rating, rv.driver_comment, rv.company_rating, rv.company_comment, rv.created_at
      from public.ride_reviews rv join public.rides r on r.id = rv.ride_id join public.drivers d on d.user_id = rv.driver_id
      where not rv.hidden order by rv.created_at desc limit 12) x)
  )
$$;

create or replace function public.admin_stats()
returns jsonb language plpgsql stable security definer set search_path = public as $$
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
    'wallet_total', (select coalesce(sum(wallet_balance), 0) from public.drivers),
    'sos_open', (select count(*) from public.sos_alerts where not resolved),
    'reviews_count', (select count(*) from public.ride_reviews),
    'driver_rating_avg', (select coalesce(round(avg(driver_rating), 1), 0) from public.ride_reviews),
    'company_rating_avg', (select coalesce(round(avg(company_rating), 1), 0) from public.ride_reviews)
  ) into _out;
  return _out;
end $$;

-- ---------- function access ----------
revoke execute on function public.register_driver(text,text,date,text,text,text,text,text,text,text,text,text,public.vehicle_type,text,text,text,text,double precision,double precision) from public, anon;
revoke execute on function public.submit_driver_application(text,text) from public, anon;
revoke execute on function public.reopen_driver_application() from public, anon;
revoke execute on function public.confirm_ride_safety(uuid,boolean,boolean) from public, anon;
revoke execute on function public.confirm_cash_payment(uuid) from public, anon;
revoke execute on function public.accept_customer_terms() from public, anon;
revoke execute on function public.submit_ride_review(uuid,int,text,int,text) from public, anon;
grant execute on function public.register_driver(text,text,date,text,text,text,text,text,text,text,text,text,public.vehicle_type,text,text,text,text,double precision,double precision) to authenticated;
grant execute on function public.submit_driver_application(text,text) to authenticated;
grant execute on function public.reopen_driver_application() to authenticated;
grant execute on function public.confirm_ride_safety(uuid,boolean,boolean) to authenticated;
grant execute on function public.confirm_cash_payment(uuid) to authenticated;
grant execute on function public.accept_customer_terms() to authenticated;
grant execute on function public.submit_ride_review(uuid,int,text,int,text) to authenticated;
grant execute on function public.public_reviews() to anon, authenticated;