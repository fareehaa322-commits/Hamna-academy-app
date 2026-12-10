# HAMNA Web Panel (Vercel)

Static web panel for `app.hamnainternationalquranacademy.com`, connected to the
same Supabase backend as the mobile app (same accounts/data, RLS enforced).
Only the public anon key is in the page; never add service-role/secret keys.

## Deploy (user's Vercel account)
1. Push this folder to a GitHub repo (e.g. `hamna-web-panel`).
2. Vercel → Add New → Project → Import that repo. Framework preset: Other.
   Root directory: repo root (or `web-panel-deploy` if inside another repo).
   No build command, no output directory override.
3. Project → Settings → Domains → Add `app.hamnainternationalquranacademy.com`.
   Do NOT attach the root domain (main website).
4. Namecheap DNS already has: CNAME `app` → `cname.vercel-dns.com`.
5. Supabase → Authentication → URL Configuration: add
   `https://app.hamnainternationalquranacademy.com` to Redirect URLs
   (needed for Google sign-in return).
6. Open the subdomain and sign in with an app account.

## Notes
- Visibility is controlled by Supabase RLS + account role. Management
  (CEO/Admin/HR) accounts must exist in Supabase `profiles` to see admin data.
- Google sign-in is in testing mode until the Google OAuth app is published.
