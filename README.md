# EasyTypingJobs

A points-only typing practice platform using Supabase and a responsive Evergreen & Sage interface.

## Features
- Public landing page and Customer ID + password sign-in
- Dashboard, Company Research Papers, Results, Profile and role-restricted Admin pages
- Forgot Password help page plus Help, Privacy and Terms information pages
- 24 starter typing exercises and 3 original company-overview research papers
- Timed typing submissions, estimated WPM, character accuracy and review status
- Admin review queue and research-paper publishing
- Non-cash practice points; points cannot be withdrawn, transferred, or redeemed

## Page order
1. Landing
2. Login
3. Dashboard
4. Research Papers
5. Results
6. Profile
7. Admin Panel (admins only)
8. Forgot Password
9. Help & Support
10. Privacy Policy
11. Terms & Conditions

These are views in a single-page static app, not separate URL routes. Password resets are administrator-assisted because accounts use internal Customer ID login addresses.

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
