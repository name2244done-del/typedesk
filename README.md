# EasyTypingJobs

A points-only typing practice platform using Supabase and a responsive Evergreen & Sage interface.

## Features
- Customer ID + password sign-in (administrator-provisioned accounts)
- 24 starter typing exercises, with timer and text submission
- Accuracy estimate and submission status
- Admin review queue and task publishing
- Non-cash points ledger; points cannot be withdrawn, transferred, or redeemed

## Supabase
Project: `easytypingjobs` (Mumbai / ap-south-1)

The live database schema and RLS policies are provisioned. The matching SQL is in `supabase/schema.sql`.

### Provisioning users
1. In Supabase Authentication, create a user with an email in the form `<customer-id>@easytypingjobs.invalid`, set a password, and mark the email confirmed.
2. Insert a matching row into `public.profiles` with that Auth user's UUID, a unique customer code (for example `ETJ-1001`), and display name.
3. For the administrator only, set `raw_app_meta_data` role claim to admin using the SQL editor:
   `update auth.users set raw_app_meta_data = coalesce(raw_app_meta_data,'{}'::jsonb) || '{"role":"admin"}'::jsonb where id = '<AUTH_USER_UUID>';`
4. Also set that user's `public.profiles.role` to `admin`. Never grant admin privileges through user-editable metadata.

## Security notes
- RLS is enabled on every exposed table.
- Authorization uses the trusted JWT `app_metadata` role claim, not user-editable metadata.
- The browser uses only the Supabase publishable key. Never put a service-role or secret key in frontend code.
- Admin review awards points atomically through `review_submission`.
- This application does not offer cash earnings, cash conversion, withdrawals, bank/UPI collection, or payment processing.

## Deploy
Static site: open `index.html` or deploy it to Vercel. Configure the project with the Supabase URL and publishable key already present in the frontend. The publishable key is intended for browser use and must always be paired with RLS.
