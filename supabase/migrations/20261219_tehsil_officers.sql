-- Idempotent upgrade for Tehsil-scoped Revenue Officers (Patwari),
-- verifying officer details on issued Fards, and sample Tehsil records.
-- Safe to run on existing ZameenVerify databases. Existing rows are preserved.

-- 1. Ensure citizen profile columns exist on public.users.
alter table public.users add column if not exists password_hash text;
alter table public.users add column if not exists phone text;
alter table public.users add column if not exists tehsil text;

create index if not exists users_cnic_idx on public.users (cnic);

-- 2. Optional revenue_officers table (the app falls back to lib/officers.ts when unavailable).
create table if not exists public.revenue_officers (
  id uuid primary key default gen_random_uuid(),
  officer_id text,
  name text,
  tehsil_assigned text,
  phone text,
  password_hash text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Add any missing columns when upgrading a partially created table.
alter table public.revenue_officers add column if not exists officer_id text;
alter table public.revenue_officers add column if not exists name text;
alter table public.revenue_officers add column if not exists tehsil_assigned text;
alter table public.revenue_officers add column if not exists phone text;
alter table public.revenue_officers add column if not exists password_hash text;
alter table public.revenue_officers add column if not exists active boolean default true;
alter table public.revenue_officers add column if not exists created_at timestamptz default now();

create unique index if not exists revenue_officers_officer_id_uidx
  on public.revenue_officers (officer_id)
  where officer_id is not null;
create unique index if not exists revenue_officers_phone_uidx
  on public.revenue_officers (phone)
  where phone is not null;

alter table public.revenue_officers enable row level security;
revoke all on public.revenue_officers from anon, authenticated;
grant select, insert, update, delete on public.revenue_officers to service_role;

-- Keep explicit service-role grants on core tables as well.
grant select, insert, update, delete on
  public.users, public.land_parcels, public.fard_applications, public.issued_fards
  to service_role;

-- 3. Seed the five Tehsil Revenue Officers once (scrypt hashes of their demo passwords).
insert into public.revenue_officers (id, officer_id, name, tehsil_assigned, phone, password_hash, active)
select '50000000-0000-4000-8000-000000000001', 'OFF-DASKA-01', 'Muhammad Aslam', 'Daska', '0300-1111111',
       'scrypt$zvofficer_daska_salt_2026$904aa75f1740274bc04f7b49b68cb584c3c0065ee4c625e804d29149928ce4a877e34a8582db34f76d020b24ccfaac68fefd2df246acd9d375289b87cf58251c', true
where not exists (
  select 1 from public.revenue_officers
  where id = '50000000-0000-4000-8000-000000000001'::uuid
     or officer_id = 'OFF-DASKA-01'
     or phone = '0300-1111111'
);

insert into public.revenue_officers (id, officer_id, name, tehsil_assigned, phone, password_hash, active)
select '50000000-0000-4000-8000-000000000002', 'OFF-SIALKOT-02', 'Tariq Mehmood', 'Sialkot', '0300-2222222',
       'scrypt$zvofficer_sialkot_salt_2026$c8b14dc9eca7d11708e4243b6f3c574dc6c9c8b26cb9c5f5ff56bdf929e1a2805e4d2f4056ea55d600afc897e13b8ae9ce47991f619f7038e7114d6332ca126d', true
where not exists (
  select 1 from public.revenue_officers
  where id = '50000000-0000-4000-8000-000000000002'::uuid
     or officer_id = 'OFF-SIALKOT-02'
     or phone = '0300-2222222'
);

insert into public.revenue_officers (id, officer_id, name, tehsil_assigned, phone, password_hash, active)
select '50000000-0000-4000-8000-000000000003', 'OFF-GUJRAT-03', 'Imran Abbas', 'Gujrat', '0300-3333333',
       'scrypt$zvofficer_gujrat_salt_2026$bdd67b16e94be18b7327847b1372b831483a57ba5a7d15543ce2b0c8b3011d80af11455a9ca08d2ae14179bb66509cbc0fac121bedd541ad8c624a159318da4f', true
where not exists (
  select 1 from public.revenue_officers
  where id = '50000000-0000-4000-8000-000000000003'::uuid
     or officer_id = 'OFF-GUJRAT-03'
     or phone = '0300-3333333'
);

insert into public.revenue_officers (id, officer_id, name, tehsil_assigned, phone, password_hash, active)
select '50000000-0000-4000-8000-000000000004', 'OFF-SAMBRIAL-04', 'Nadeem Akhtar', 'Sambrial', '0300-4444444',
       'scrypt$zvofficer_sambrial_salt_2026$247231b230d58a167505f69fe31238c5b77af6320d60c350d354744670753533853f68abe3f043c37240aae095f24791c4a258687b5f46921988f339862afb9f', true
where not exists (
  select 1 from public.revenue_officers
  where id = '50000000-0000-4000-8000-000000000004'::uuid
     or officer_id = 'OFF-SAMBRIAL-04'
     or phone = '0300-4444444'
);

insert into public.revenue_officers (id, officer_id, name, tehsil_assigned, phone, password_hash, active)
select '50000000-0000-4000-8000-000000000005', 'OFF-PASRUR-05', 'Zulfiqar Ali', 'Pasrur', '0300-5555555',
       'scrypt$zvofficer_pasrur_salt_2026$6abc3c77114a99d1913b4de592be7a45593212c64f29f1bddaf5db4d54e977fb2194894850d058002c3d1f1a0e935e767b4a3572f5d97a5b4b3d3c06ce517cb0', true
where not exists (
  select 1 from public.revenue_officers
  where id = '50000000-0000-4000-8000-000000000005'::uuid
     or officer_id = 'OFF-PASRUR-05'
     or phone = '0300-5555555'
);

-- Fill missing credentials on previously seeded officer rows without overwriting existing values.
update public.revenue_officers
set password_hash = coalesce(
      password_hash,
      'scrypt$zvofficer_daska_salt_2026$904aa75f1740274bc04f7b49b68cb584c3c0065ee4c625e804d29149928ce4a877e34a8582db34f76d020b24ccfaac68fefd2df246acd9d375289b87cf58251c'
    ),
    tehsil_assigned = coalesce(tehsil_assigned, 'Daska'),
    active = coalesce(active, true)
where regexp_replace(coalesce(phone, ''), '[^0-9]', '', 'g') = '03001111111';

update public.revenue_officers
set password_hash = coalesce(
      password_hash,
      'scrypt$zvofficer_sialkot_salt_2026$c8b14dc9eca7d11708e4243b6f3c574dc6c9c8b26cb9c5f5ff56bdf929e1a2805e4d2f4056ea55d600afc897e13b8ae9ce47991f619f7038e7114d6332ca126d'
    ),
    tehsil_assigned = coalesce(tehsil_assigned, 'Sialkot'),
    active = coalesce(active, true)
where regexp_replace(coalesce(phone, ''), '[^0-9]', '', 'g') = '03002222222';

update public.revenue_officers
set password_hash = coalesce(
      password_hash,
      'scrypt$zvofficer_gujrat_salt_2026$bdd67b16e94be18b7327847b1372b831483a57ba5a7d15543ce2b0c8b3011d80af11455a9ca08d2ae14179bb66509cbc0fac121bedd541ad8c624a159318da4f'
    ),
    tehsil_assigned = coalesce(tehsil_assigned, 'Gujrat'),
    active = coalesce(active, true)
where regexp_replace(coalesce(phone, ''), '[^0-9]', '', 'g') = '03003333333';

update public.revenue_officers
set password_hash = coalesce(
      password_hash,
      'scrypt$zvofficer_sambrial_salt_2026$247231b230d58a167505f69fe31238c5b77af6320d60c350d354744670753533853f68abe3f043c37240aae095f24791c4a258687b5f46921988f339862afb9f'
    ),
    tehsil_assigned = coalesce(tehsil_assigned, 'Sambrial'),
    active = coalesce(active, true)
where regexp_replace(coalesce(phone, ''), '[^0-9]', '', 'g') = '03004444444';

update public.revenue_officers
set password_hash = coalesce(
      password_hash,
      'scrypt$zvofficer_pasrur_salt_2026$6abc3c77114a99d1913b4de592be7a45593212c64f29f1bddaf5db4d54e977fb2194894850d058002c3d1f1a0e935e767b4a3572f5d97a5b4b3d3c06ce517cb0'
    ),
    tehsil_assigned = coalesce(tehsil_assigned, 'Pasrur'),
    active = coalesce(active, true)
where regexp_replace(coalesce(phone, ''), '[^0-9]', '', 'g') = '03005555555';

-- 4. Store the verifying officer on issued Fards.
alter table public.issued_fards add column if not exists verified_by text;

-- 5. Approval RPC: matches the application against land_parcels, creates a parcel
--    only when no match exists, issues the Fard, and stores the verifying officer.
drop function if exists public.approve_fard_application(uuid);

create or replace function public.approve_fard_application(
  p_application_id uuid,
  p_verified_by text default null
)
returns table (fard_id text, issue_date date)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_application public.fard_applications%rowtype;
  v_parcel_id uuid;
  v_fard_id text;
  v_cnic text;
begin
  select * into v_application
  from public.fard_applications
  where id = p_application_id
  for update;

  if not found then
    raise exception 'Application not found';
  end if;
  if v_application.status <> 'pending' then
    raise exception 'Only pending applications can be approved';
  end if;

  v_cnic := regexp_replace(v_application.cnic, '[^0-9]', '', 'g');

  select id into v_parcel_id
  from public.land_parcels
  where regexp_replace(cnic, '[^0-9]', '', 'g') = v_cnic
    and lower(trim(tehsil)) = lower(trim(v_application.tehsil))
    and lower(trim(mouza)) = lower(trim(v_application.mouza))
    and trim(khewat_no) = trim(v_application.khewat_no)
    and trim(khasra_no) = trim(v_application.khasra_no)
  order by created_at asc
  limit 1;

  if v_parcel_id is null then
    insert into public.land_parcels (
      owner_name, cnic, tehsil, mouza, khewat_no, khasra_no, area_kanal, area_marla
    ) values (
      v_application.applicant_name, v_application.cnic, v_application.tehsil,
      v_application.mouza, v_application.khewat_no, v_application.khasra_no,
      v_application.area_kanal, v_application.area_marla
    )
    returning id into v_parcel_id;
  end if;

  v_fard_id := 'ZV-' || extract(year from current_date)::text || '-' ||
    lpad(nextval('public.fard_id_seq')::text, 4, '0');

  insert into public.issued_fards (fard_id, application_id, land_parcel_id, verified_by)
  values (v_fard_id, v_application.id, v_parcel_id, p_verified_by);

  update public.fard_applications
  set status = 'approved', objection_remarks = null, updated_at = now()
  where id = v_application.id;

  return query select v_fard_id, current_date;
end;
$$;

revoke all on function public.approve_fard_application(uuid, text) from public, anon, authenticated;
grant execute on function public.approve_fard_application(uuid, text) to service_role;

-- 6. Sample Tehsil records: add a Pasrur citizen and parcel once.
insert into public.users (id, full_name, cnic, role, phone, tehsil, password_hash)
select
  '10000000-0000-4000-8000-000000000005',
  'Bilal Ahmed',
  '34701-5566778-1',
  'citizen',
  '0300-5566778',
  'Pasrur',
  'scrypt$zvdemo2026salt0123456789abcdef$3dd323278bcd7c9d077989674dccc9402992ab1c9ea78c71638a99fc6ee2519e83c1b7c16a981523d3adc88084bf888cfa2c6a59ab9cdbf878337cb14993b540'
where not exists (
  select 1 from public.users
  where regexp_replace(coalesce(cnic, ''), '[^0-9]', '', 'g') = '3470155667781'
);

update public.users
set password_hash = coalesce(
      password_hash,
      'scrypt$zvdemo2026salt0123456789abcdef$3dd323278bcd7c9d077989674dccc9402992ab1c9ea78c71638a99fc6ee2519e83c1b7c16a981523d3adc88084bf888cfa2c6a59ab9cdbf878337cb14993b540'
    ),
    phone = coalesce(phone, '0300-5566778'),
    tehsil = coalesce(tehsil, 'Pasrur')
where regexp_replace(coalesce(cnic, ''), '[^0-9]', '', 'g') = '3470155667781';

insert into public.land_parcels (
  id, owner_name, cnic, tehsil, mouza, khewat_no, khasra_no, area_kanal, area_marla
)
select
  '20000000-0000-4000-8000-000000000005',
  'Bilal Ahmed',
  '34701-5566778-1',
  'Pasrur',
  'Chawinda',
  '72',
  '19/4',
  4,
  15
where not exists (
  select 1 from public.land_parcels
  where regexp_replace(coalesce(cnic, ''), '[^0-9]', '', 'g') = '3470155667781'
);

-- Ensure the Sambrial sample parcel exists once for Ali Hassan (without touching existing parcels).
insert into public.land_parcels (
  id, owner_name, cnic, tehsil, mouza, khewat_no, khasra_no, area_kanal, area_marla
)
select
  '20000000-0000-4000-8000-000000000004',
  'Ali Hassan',
  '34601-8274913-1',
  'Sambrial',
  'Kotli Loharan',
  '118',
  '64/2',
  6,
  10
where not exists (
  select 1 from public.land_parcels
  where id = '20000000-0000-4000-8000-000000000004'::uuid
     or regexp_replace(coalesce(cnic, ''), '[^0-9]', '', 'g') = '3460182749131'
);

grant usage, select on sequence public.fard_id_seq to service_role;

-- Ask PostgREST to refresh its schema cache so the updated RPC is callable immediately.
notify pgrst, 'reload schema';
