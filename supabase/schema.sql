create extension if not exists pgcrypto;

create type public.user_role as enum ('citizen', 'officer', 'admin');
create type public.application_purpose as enum ('sale', 'loan', 'personal');
create type public.application_status as enum ('pending', 'approved', 'objection');

create table public.users (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  cnic text not null check (cnic ~ '^[0-9]{5}-?[0-9]{7}-?[0-9]$'),
  role public.user_role not null default 'citizen',
  created_at timestamptz not null default now()
);

create table public.land_parcels (
  id uuid primary key default gen_random_uuid(),
  owner_name text not null,
  cnic text not null check (cnic ~ '^[0-9]{5}-?[0-9]{7}-?[0-9]$'),
  tehsil text not null,
  mouza text not null,
  khewat_no text not null,
  khasra_no text not null,
  area_kanal numeric(8, 2) not null default 0 check (area_kanal >= 0),
  area_marla numeric(6, 2) not null default 0 check (area_marla >= 0 and area_marla < 20),
  created_at timestamptz not null default now()
);

create table public.fard_applications (
  id uuid primary key default gen_random_uuid(),
  tracking_id text not null unique,
  applicant_id uuid not null references public.users(id),
  applicant_name text not null,
  cnic text not null check (cnic ~ '^[0-9]{5}-?[0-9]{7}-?[0-9]$'),
  tehsil text not null,
  mouza text not null,
  khewat_no text not null,
  khasra_no text not null,
  area_kanal numeric(8, 2) not null default 0 check (area_kanal >= 0),
  area_marla numeric(6, 2) not null default 0 check (area_marla >= 0 and area_marla < 20),
  purpose public.application_purpose not null,
  status public.application_status not null default 'pending',
  objection_remarks text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.issued_fards (
  id uuid primary key default gen_random_uuid(),
  fard_id text not null unique,
  application_id uuid not null unique references public.fard_applications(id),
  land_parcel_id uuid not null references public.land_parcels(id),
  issue_date date not null default current_date,
  created_at timestamptz not null default now(),
  constraint issued_fards_id_format check (fard_id ~ '^ZV-[0-9]{4}-[0-9]{4,}$')
);

create index fard_applications_created_at_idx on public.fard_applications (created_at desc);
create index fard_applications_status_idx on public.fard_applications (status);
create index issued_fards_parcel_idx on public.issued_fards (land_parcel_id);

alter table public.users enable row level security;
alter table public.land_parcels enable row level security;
alter table public.fard_applications enable row level security;
alter table public.issued_fards enable row level security;

revoke all on public.users, public.land_parcels, public.fard_applications, public.issued_fards
  from anon, authenticated;

create sequence public.fard_id_seq start with 1001;

create or replace function public.submit_fard_application(
  p_applicant_name text,
  p_cnic text,
  p_tehsil text,
  p_mouza text,
  p_khewat_no text,
  p_khasra_no text,
  p_purpose public.application_purpose,
  p_area_kanal numeric default 0,
  p_area_marla numeric default 0
)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_applicant_id uuid;
  v_tracking_id text;
begin
  insert into public.users (full_name, cnic)
  values (p_applicant_name, p_cnic)
  returning id into v_applicant_id;

  v_tracking_id := 'TRK-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 16));

  insert into public.fard_applications (
    tracking_id, applicant_id, applicant_name, cnic, tehsil, mouza,
    khewat_no, khasra_no, area_kanal, area_marla, purpose
  ) values (
    v_tracking_id, v_applicant_id, p_applicant_name, p_cnic, p_tehsil, p_mouza,
    p_khewat_no, p_khasra_no, p_area_kanal, p_area_marla, p_purpose
  );

  return v_tracking_id;
end;
$$;

create or replace function public.approve_fard_application(p_application_id uuid)
returns table (fard_id text, issue_date date)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_application public.fard_applications%rowtype;
  v_parcel_id uuid;
  v_fard_id text;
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

  insert into public.land_parcels (
    owner_name, cnic, tehsil, mouza, khewat_no, khasra_no, area_kanal, area_marla
  ) values (
    v_application.applicant_name, v_application.cnic, v_application.tehsil,
    v_application.mouza, v_application.khewat_no, v_application.khasra_no,
    v_application.area_kanal, v_application.area_marla
  )
  returning id into v_parcel_id;

  v_fard_id := 'ZV-' || extract(year from current_date)::text || '-' ||
    lpad(nextval('public.fard_id_seq')::text, 4, '0');

  insert into public.issued_fards (fard_id, application_id, land_parcel_id)
  values (v_fard_id, v_application.id, v_parcel_id);

  update public.fard_applications
  set status = 'approved', objection_remarks = null, updated_at = now()
  where id = v_application.id;

  return query select v_fard_id, current_date;
end;
$$;

create or replace function public.raise_fard_objection(p_application_id uuid, p_remarks text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update public.fard_applications
  set status = 'objection', objection_remarks = p_remarks, updated_at = now()
  where id = p_application_id and status = 'pending';

  if not found then
    raise exception 'Application not found or is no longer pending';
  end if;
end;
$$;

revoke all on function public.submit_fard_application(text, text, text, text, text, text, public.application_purpose, numeric, numeric) from public, anon, authenticated;
revoke all on function public.approve_fard_application(uuid) from public, anon, authenticated;
revoke all on function public.raise_fard_objection(uuid, text) from public, anon, authenticated;
grant execute on function public.submit_fard_application(text, text, text, text, text, text, public.application_purpose, numeric, numeric) to service_role;
grant execute on function public.approve_fard_application(uuid) to service_role;
grant execute on function public.raise_fard_objection(uuid, text) to service_role;
grant usage, select on sequence public.fard_id_seq to service_role;

-- Sample citizens and parcels for Daska, Sialkot, and Gujrat.
insert into public.users (id, full_name, cnic, role) values
  ('10000000-0000-4000-8000-000000000001', 'Muhammad Usman', '34101-1234567-1', 'citizen'),
  ('10000000-0000-4000-8000-000000000002', 'Ayesha Iqbal', '34501-7654321-2', 'citizen'),
  ('10000000-0000-4000-8000-000000000003', 'Ali Raza', '34201-2345678-3', 'citizen');

insert into public.land_parcels (
  id, owner_name, cnic, tehsil, mouza, khewat_no, khasra_no, area_kanal, area_marla
) values
  ('20000000-0000-4000-8000-000000000001', 'Muhammad Usman', '34101-1234567-1', 'Daska', 'Kotli Nawab', '214', '87/3', 8, 4),
  ('20000000-0000-4000-8000-000000000002', 'Ayesha Iqbal', '34501-7654321-2', 'Sialkot', 'Rangpura', '96', '142/1', 5, 12),
  ('20000000-0000-4000-8000-000000000003', 'Ali Raza', '34201-2345678-3', 'Gujrat', 'Kunjah', '308', '51/7', 12, 0);

insert into public.fard_applications (
  id, tracking_id, applicant_id, applicant_name, cnic, tehsil, mouza,
  khewat_no, khasra_no, area_kanal, area_marla, purpose, status, created_at, updated_at
) values
  ('30000000-0000-4000-8000-000000000001', 'TRK-A1B2C3D4', '10000000-0000-4000-8000-000000000001', 'Muhammad Usman', '34101-1234567-1', 'Daska', 'Kotli Nawab', '214', '87/3', 8, 4, 'personal', 'approved', now() - interval '3 days', now() - interval '2 days'),
  ('30000000-0000-4000-8000-000000000002', 'TRK-E5F6A7B8', '10000000-0000-4000-8000-000000000002', 'Ayesha Iqbal', '34501-7654321-2', 'Sialkot', 'Rangpura', '96', '142/1', 5, 12, 'loan', 'approved', now() - interval '2 days', now() - interval '1 day'),
  ('30000000-0000-4000-8000-000000000003', 'TRK-C9D0E1F2', '10000000-0000-4000-8000-000000000003', 'Ali Raza', '34201-2345678-3', 'Gujrat', 'Kunjah', '308', '51/7', 12, 0, 'sale', 'approved', now() - interval '1 day', now() - interval '1 day');

insert into public.issued_fards (id, fard_id, application_id, land_parcel_id, issue_date) values
  ('40000000-0000-4000-8000-000000000001', 'ZV-2026-1001', '30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', current_date - 2),
  ('40000000-0000-4000-8000-000000000002', 'ZV-2026-1002', '30000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000002', current_date - 1),
  ('40000000-0000-4000-8000-000000000003', 'ZV-2026-1003', '30000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000003', current_date - 1);

select setval('public.fard_id_seq', 1003, true);
