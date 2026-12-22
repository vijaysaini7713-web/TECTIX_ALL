-- The Hub opens each project's own admin. The link can be changed from Links in the admin.
ALTER TABLE public.services ADD COLUMN admin_url text NOT NULL DEFAULT '' CHECK (admin_url = '' OR admin_url ~ '^https?://[^\s]+$');
UPDATE public.services SET admin_url = base_url || '/admin' WHERE base_url <> '';

-- Visitors see the buttons, not the admin addresses
REVOKE SELECT ON public.services FROM anon;
GRANT SELECT (key, name, live_url, phone_url, show_on_home, sort_order) ON public.services TO anon;
