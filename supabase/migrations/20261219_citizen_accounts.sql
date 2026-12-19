-- Idempotent upgrade for citizen registration, login, and dashboard support.
-- Safe to run on existing ZameenVerify databases. Existing rows and parcels are preserved.
-- The app also falls back to the demo password when these columns are not present yet.

alter table public.users add column if not exists password_hash text;
alter table public.users add column if not exists phone text;
alter table public.users add column if not exists tehsil text;

create index if not exists users_cnic_idx on public.users (cnic);

-- Seed missing profile fields and demo password hash (scrypt of 'demo1234').
-- Existing values are never overwritten because of coalesce().

update public.users
set password_hash = coalesce(
      password_hash,
      'scrypt$zvdemo2026salt0123456789abcdef$3dd323278bcd7c9d077989674dccc9402992ab1c9ea78c71638a99fc6ee2519e83c1b7c16a981523d3adc88084bf888cfa2c6a59ab9cdbf878337cb14993b540'
    ),
    phone = coalesce(phone, '0300-1234567'),
    tehsil = coalesce(tehsil, 'Daska')
where replace(replace(cnic, '-', ''), ' ', '') = '3410112345671';

update public.users
set password_hash = coalesce(
      password_hash,
      'scrypt$zvdemo2026salt0123456789abcdef$3dd323278bcd7c9d077989674dccc9402992ab1c9ea78c71638a99fc6ee2519e83c1b7c16a981523d3adc88084bf888cfa2c6a59ab9cdbf878337cb14993b540'
    ),
    phone = coalesce(phone, '0300-7654321'),
    tehsil = coalesce(tehsil, 'Sialkot')
where replace(replace(cnic, '-', ''), ' ', '') = '3450176543212';

update public.users
set password_hash = coalesce(
      password_hash,
      'scrypt$zvdemo2026salt0123456789abcdef$3dd323278bcd7c9d077989674dccc9402992ab1c9ea78c71638a99fc6ee2519e83c1b7c16a981523d3adc88084bf888cfa2c6a59ab9cdbf878337cb14993b540'
    ),
    phone = coalesce(phone, '0300-2345678'),
    tehsil = coalesce(tehsil, 'Gujrat')
where replace(replace(cnic, '-', ''), ' ', '') = '3420123456783';

-- Ensure the second demo citizen (Ali Hassan) exists once.
insert into public.users (id, full_name, cnic, role, phone, tehsil, password_hash)
select
  '10000000-0000-4000-8000-000000000004',
  'Ali Hassan',
  '34601-8274913-1',
  'citizen',
  '0300-8274913',
  'Sambrial',
  'scrypt$zvdemo2026salt0123456789abcdef$3dd323278bcd7c9d077989674dccc9402992ab1c9ea78c71638a99fc6ee2519e83c1b7c16a981523d3adc88084bf888cfa2c6a59ab9cdbf878337cb14993b540'
where not exists (
  select 1 from public.users
  where replace(replace(cnic, '-', ''), ' ', '') = '3460182749131'
)
on conflict (id) do nothing;

update public.users
set password_hash = coalesce(
      password_hash,
      'scrypt$zvdemo2026salt0123456789abcdef$3dd323278bcd7c9d077989674dccc9402992ab1c9ea78c71638a99fc6ee2519e83c1b7c16a981523d3adc88084bf888cfa2c6a59ab9cdbf878337cb14993b540'
    ),
    phone = coalesce(phone, '0300-8274913'),
    tehsil = coalesce(tehsil, 'Sambrial')
where replace(replace(cnic, '-', ''), ' ', '') = '3460182749131';

-- Seed one land parcel for Ali Hassan once so the dashboard shows registered land.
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
  where replace(replace(cnic, '-', ''), ' ', '') = '3460182749131'
)
on conflict (id) do nothing;
