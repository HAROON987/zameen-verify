# ZameenVerify - Punjab Land Records Portal

ZameenVerify is a web portal for verifying issued Fard records, applying for a Fard through the Citizen Portal, and reviewing applications through a Tehsil-scoped Revenue Officer (Patwari) Portal. It keeps verification, citizen services, and officer review in one clear workflow.

## The problem

Land-record requests and document checks can be difficult to follow, and verifying a Fard often requires a manual process. ZameenVerify provides a single place to confirm an issued record, see its key ownership and parcel details, and follow an application from submission through review and official Fard download.

## Features

- **Public Fard verification (`/`):** Verify a Fard by ID (for example `ZV-2026-1001`) or click `Try a sample record`. Results show the owner, masked CNIC, tehsil, mouza, Khewat/Khasra numbers, area, issue date, verifying officer, and a QR code that links back to verification. Public pages do not expose application tracking, applying, land lists, or Fard downloads.
- **Citizen Portal (`/citizen`):** Register with full name, CNIC, phone, primary Tehsil, and password, or sign in with CNIC and password. A subtle `Try demo citizen account` link autofills a seeded citizen. Logged-in citizens can view their registered lands from `land_parcels`, see their assigned Tehsil Patwari, submit Fard requests with locked applicant name and CNIC, track every application with status badges, edit and resubmit applications with an objection, and download an official Fard slip only after approval.
- **Tehsil-scoped Officer Portal (`/officer`):** Revenue Officers sign in with phone number and password. The seeded officers cover Daska, Sialkot, Gujrat, Sambrial, and Pasrur with automatic fallback when the optional `revenue_officers` table is unavailable. Officers see applications scoped to their Tehsil by default, can toggle `Show All Tehsils`, match applications against `land_parcels`, approve and issue Fards with verifying officer details, raise objections with remarks, and manage master land parcels for their Tehsil.
- **Single-page official Fard PDF:** The downloadable Fard is a single clean A4 page with full unmasked CNIC, QR verification code, verifying Patwari details, and a digital verification seal (no physical signature line). Downloading sets the print title to `Fard-<Fard ID>` so Save as PDF suggests filenames such as `Fard-ZV-2026-1001.pdf`.
- **Light and dark themes:** Light mode is the default when no preference is saved. A compact icon-only Sun/Moon toggle in the navbar switches themes and stores the preference in `localStorage`.
- **Security:** Signed HTTP-only session cookies, scrypt password hashes, normalized CNICs, server-side ownership checks, and Tehsil-scoped officer actions. Supabase service-role credentials stay server-side only.

## Technology

- **Next.js 15** with the App Router and API route handlers
- **TypeScript**
- **Tailwind CSS 4**
- **Supabase PostgreSQL** with row-level security, constrained tables, and transactional database functions
- **Lucide React** icons and **qrcode.react** for verification QR codes

## Database schema

The complete fresh-install schema, database functions, indexes, access controls, and sample data are in [`supabase/schema.sql`](./supabase/schema.sql).

| Table | Purpose |
| --- | --- |
| `users` | Citizen profiles with CNIC, phone, Tehsil, and password hash |
| `land_parcels` | Master recorded ownership and parcel location/area details |
| `fard_applications` | Citizen requests, tracking IDs, review status, and objection remarks |
| `issued_fards` | Issued Fard identifiers, linked applications and parcels, issue dates, and verifying officer |
| `revenue_officers` | Optional Tehsil Revenue Officer records with seeded fallback |

### Upgrading an existing database

Run the idempotent migrations in [`supabase/migrations/`](./supabase/migrations/) inside the Supabase SQL Editor. They preserve existing rows and are safe to re-run:

1. `20261219_citizen_accounts.sql` adds `users.password_hash`, `users.phone`, and `users.tehsil`, and seeds demo citizen profile fields.
2. `20261219_tehsil_officers.sql` ensures the same `users` columns, creates and seeds `revenue_officers` with service-role grants, adds `issued_fards.verified_by`, updates the approval function to match or create parcels and record the verifying officer, and adds sample Sambrial and Pasrur records.

Existing core tables (`users`, `land_parcels`, `fard_applications`, `issued_fards`) remain backward compatible. The app also works with the seeded demo accounts before the migrations are applied, except new citizen registration requires the `users` columns from the migration.

## Local setup

1. Create a Supabase project.
2. For a fresh project, open the Supabase SQL Editor and run [`supabase/schema.sql`](./supabase/schema.sql). For an existing project, run the files in `supabase/migrations/`.
3. Copy `.env.example` to `.env.local` and set each value:

   ```text
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
   SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
   OFFICER_SESSION_SECRET=use-at-least-32-random-characters
   CITIZEN_SESSION_SECRET=use-at-least-32-random-characters
   ```

   Get the Supabase URL and keys from your project's API settings. Keep the service-role key and `.env.local` private; never expose or commit them.

4. Install dependencies:

   ```bash
   npm install
   ```

5. Start the development server:

   ```bash
   npm run dev
   ```

6. Visit [http://localhost:3000](http://localhost:3000).

## Demo accounts

Sample Fards for public verification on `/`:

- `ZV-2026-1001` - Daska, Mouza Kotli Nawab
- `ZV-2026-1002` - Sialkot, Mouza Rangpura
- `ZV-2026-1003` - Gujrat, Mouza Kunjah

Citizen Portal demo login (or click `Try demo citizen account`):

- `Muhammad Usman` - CNIC `34101-1234567-1`, password `demo1234`, Tehsil Daska
- `Ali Hassan` - CNIC `34601-8274913-1`, password `demo1234`
- Other seeded demo citizens: `Ayesha Iqbal`, `Ali Raza`, `Bilal Ahmed`

Officer Portal demo login (or use the small Tehsil selector and click `Try demo officer account`):

| Tehsil | Officer | Phone | Password |
| --- | --- | --- | --- |
| Daska | Muhammad Aslam | `0300-1111111` | `daska123` |
| Sialkot | Tariq Mehmood | `0300-2222222` | `sialkot123` |
| Gujrat | Imran Abbas | `0300-3333333` | `gujrat123` |
| Sambrial | Nadeem Akhtar | `0300-4444444` | `sambrial123` |
| Pasrur | Zulfiqar Ali | `0300-5555555` | `pasrur123` |

Legacy `/apply` links redirect automatically to `/citizen`.

## Project scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run build` | Create a production build |
| `npm start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run the TypeScript compiler without emitting files |

## Security notes

- The Supabase service-role key is required only on the server and must not use a `NEXT_PUBLIC_` variable name.
- Public Fard verification returns masked CNIC values only. Full CNIC details appear only in the authenticated owner's Fard slip.
- Citizen applications and tracking are tied to the signed citizen session; applicant name and CNIC cannot be spoofed from the client.
- Officer sessions are signed, HTTP-only, same-site cookies and expire after eight hours. Officer actions are enforced server-side against the officer's assigned Tehsil.
- Configure strong secrets and review the access model and Supabase grants before deploying to production.
