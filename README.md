# ZameenVerify — Online Land Record (Fard) & Property Ownership Verification Portal

ZameenVerify is a web portal for checking issued Fard records, requesting a new Fard, and reviewing applications. It brings verification and application tracking into one straightforward workflow for citizens and revenue officers.

## The problem

Land-record requests and document checks can be difficult to follow, and verifying a Fard often requires a manual process. ZameenVerify provides a single place to confirm an issued record, see its key ownership and parcel details, and track a request from submission through review.

## Features

- **Public Fard verification:** Search by Fard ID and view the recorded owner, masked CNIC, tehsil, mouza, Khewat/Khasra numbers, area, and issue date. A verification badge and QR code link back to the same record.
- **Citizen application and tracking:** Submit applicant and parcel details with a Sale, Loan, or Personal purpose. Receive a tracking ID and use it to check the current status and any officer remarks.
- **Revenue officer dashboard:** Sign in with an officer passcode, review submitted applications, approve and issue a Fard, or raise an objection with remarks. Approval creates an issued Fard and updates the application together.
- **Role-based access control:** Public routes are limited to verification, submission, and tracking operations. Officer actions require a signed, HTTP-only session. Supabase service-role credentials are used only by server-side routes; direct client access to the database tables is revoked.
- **Privacy-conscious results:** CNIC numbers are masked in public verification results. Application tracking uses an unguessable tracking ID rather than exposing applicant details.

## Technology

- **Next.js 15** with the App Router and API route handlers
- **TypeScript**
- **Tailwind CSS 4**
- **Supabase PostgreSQL** with row-level security, constrained tables, and transactional database functions
- **Lucide React** icons and **qrcode.react** for verification QR codes

## Database schema

The complete schema, database functions, indexes, access controls, and sample data are in [`supabase/schema.sql`](./supabase/schema.sql).

| Table | Purpose |
| --- | --- |
| `users` | Citizen profiles and role classification |
| `land_parcels` | Recorded ownership and parcel location/area details |
| `fard_applications` | Citizen requests, tracking IDs, review status, and objection remarks |
| `issued_fards` | Issued Fard identifiers, linked applications and parcels, and issue dates |

Database functions submit applications and approve requests transactionally. Sample records cover Daska, Sialkot, and Gujrat.

## Local setup

1. Create a Supabase project.
2. Open the Supabase SQL Editor and run [`supabase/schema.sql`](./supabase/schema.sql) to create the tables, functions, access controls, and sample records.
3. Copy `.env.example` to `.env.local` and set each value:

   ```text
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
   SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
   OFFICER_PASSCODE=choose-a-strong-officer-passcode
   OFFICER_SESSION_SECRET=use-at-least-32-random-characters
   ```

   Get the Supabase URL and keys from your project's API settings. Keep the service-role key and `.env.local` private; never expose or commit them. Choose a long, unique officer passcode and a random session secret.

4. Install dependencies:

   ```bash
   npm install
   ```

5. Start the development server:

   ```bash
   npm run dev
   ```

6. Visit [http://localhost:3000](http://localhost:3000).

The included sample Fards can be checked on the home page:

- `ZV-2026-1001` — Daska, Mouza Kotli Nawab
- `ZV-2026-1002` — Sialkot, Mouza Rangpura
- `ZV-2026-1003` — Gujrat, Mouza Kunjah

Use the configured `OFFICER_PASSCODE` to sign in at `/officer`.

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
- Public Fard and tracking endpoints return only the details needed for their respective workflows; tracking IDs should be treated as private.
- Officer sessions are signed, HTTP-only, same-site cookies and expire after eight hours.
- Configure strong secrets and review the access model before deploying to production.
