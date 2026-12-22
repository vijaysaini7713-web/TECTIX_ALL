# Tectix Hub

Saare projects ke live links aur admin ek jagah. Projects khud badle nahi gaye hain; wo apne address par waise hi chalte hain.

- **Home page**: har project ka ek button, jo uska live link kholta hai.
- **Admin**: menu mein har project ka naam. Click karne par us project ka original admin wahin khulta hai.
- **Links**: kisi bhi project ka live link, phone link ya admin link badalne ke liye.

## Live karna

1. **Supabase**: naya project. SQL Editor mein `supabase/migrations/` ki chaaron files date ke order mein chalayein.
2. `supabase functions deploy manage-client-login --no-verify-jwt`
3. **Admin login**: Authentication > Users > Add user, phir:
   ```sql
   insert into public.user_roles (user_id, role, email)
   select id, 'admin', email from auth.users where email = 'AAPKA-EMAIL';
   ```
   Public sign-ups off kar dein.
4. **Vercel**: repo import karein aur `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` daalein.
5. **Domain**: `yourdomain.com` aur `admin.yourdomain.com` jodein. Projects ko subdomain dena ho to unke address badal kar **Links** mein naya link daal dein.

Admin menu mein har project pehli baar apna purana PIN ya login maangega. Session ka duration us project par depend karta hai.

## Local desktop

Use Node 26. Run Start-Tectix.cmd on the configured PC. It serves only 127.0.0.1 on port 4189. Local changes are stored in .tectix/data.json, separate from Supabase. Keep this directory private and back it up before moving the installation. A new checkout needs npm ci and an initial account. Pipe the password from a secure prompt to node desktop.mjs --init EMAIL, then run npm run desktop.

## Social Wall

Open /submit to send a text post, /admin/open/social to approve, hide or delete posts, and /wall to show the latest 100 approved messages. The screen refreshes every five seconds. The wall is shared across the installation. Use a public HTTPS deployment for phone QR codes. Apply the fourth migration to existing Supabase installations. Configure rate limits for public submissions before large events.
