# Tectix Hub

Saare projects ke live links aur admin ek jagah. Projects khud badle nahi gaye hain; wo apne address par waise hi chalte hain.

- **Home page**: har project ka ek button, jo uska live link kholta hai.
- **Admin**: menu mein har project ka naam. Click karne par us project ka original admin wahin khulta hai.
- **Links**: kisi bhi project ka live link, phone link ya admin link badalne ke liye.

## Live karna

1. **Supabase**: naya project. SQL Editor mein `supabase/migrations/` ki teeno files date ke order mein chalayein.
2. `supabase functions deploy manage-client-login --no-verify-jwt`
3. **Admin login**: Authentication > Users > Add user, phir:
   ```sql
   insert into public.user_roles (user_id, role, email)
   select id, 'admin', email from auth.users where email = 'AAPKA-EMAIL';
   ```
   Public sign-ups off kar dein.
4. **Vercel**: repo import karein aur `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` daalein.
5. **Domain**: `yourdomain.com` aur `admin.yourdomain.com` jodein. Projects ko subdomain dena ho to unke address badal kar **Links** mein naya link daal dein.

Admin menu mein har project pehli baar apna purana PIN ya login maangega; browser phir use yaad rakhta hai.
