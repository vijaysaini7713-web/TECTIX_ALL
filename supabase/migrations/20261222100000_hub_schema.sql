-- Tectix Hub: home page content, clients, which services each client gets, and logins.

CREATE TABLE public.site_settings (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  headline text NOT NULL DEFAULT 'Try every event activity before you book it',
  intro text NOT NULL DEFAULT 'Pick an activity, scan it on your phone and watch it land on the big screen.',
  contact_phone text NOT NULL DEFAULT '',
  contact_email text NOT NULL DEFAULT '',
  whatsapp text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.services (
  key text PRIMARY KEY CHECK (key ~ '^[a-z0-9-]+$'),
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  guest_does text NOT NULL DEFAULT '',
  screen_shows text NOT NULL DEFAULT '',
  base_url text NOT NULL DEFAULT '' CHECK (base_url = '' OR base_url ~ '^https?://[^\s]+$'),
  guest_path text NOT NULL DEFAULT '',
  screen_path text NOT NULL DEFAULT '',
  admin_path text NOT NULL DEFAULT '/admin',
  client_guest_path text NOT NULL DEFAULT '',   -- {code} is replaced by the client's event code
  client_screen_path text NOT NULL DEFAULT '',
  show_on_home boolean NOT NULL DEFAULT true,
  sort_order int NOT NULL DEFAULT 0
);

CREATE TABLE public.clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(trim(name)) > 0),
  logo_url text NOT NULL DEFAULT '',
  primary_color text NOT NULL DEFAULT '#214397' CHECK (primary_color ~ '^#[0-9a-fA-F]{6}$'),
  accent_color text NOT NULL DEFAULT '#d2232a' CHECK (accent_color ~ '^#[0-9a-fA-F]{6}$'),
  contact_name text NOT NULL DEFAULT '',
  contact_phone text NOT NULL DEFAULT '',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.client_services (
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  service_key text NOT NULL REFERENCES public.services(key) ON DELETE CASCADE,
  enabled boolean NOT NULL DEFAULT false,
  event_name text NOT NULL DEFAULT '',
  event_code text NOT NULL DEFAULT '' CHECK (event_code ~ '^[A-Za-z0-9_-]*$'),
  custom_domain text NOT NULL DEFAULT '' CHECK (custom_domain = '' OR custom_domain ~ '^[a-z0-9.-]+\.[a-z]{2,}$'),
  PRIMARY KEY (client_id, service_key)
);

CREATE TABLE public.user_roles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('admin', 'client')),
  client_id uuid REFERENCES public.clients(id) ON DELETE CASCADE,
  email text NOT NULL DEFAULT '',
  CHECK ((role = 'admin' AND client_id IS NULL) OR (role = 'client' AND client_id IS NOT NULL))
);

CREATE FUNCTION public.is_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin')
$$;

-- The client this login belongs to; NULL when the client is switched off
CREATE FUNCTION public.my_client_id() RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT c.id FROM user_roles r JOIN clients c ON c.id = r.client_id
  WHERE r.user_id = auth.uid() AND c.is_active
$$;

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.site_settings, public.services, public.clients, public.client_services, public.user_roles FROM anon, authenticated;
GRANT SELECT ON public.site_settings, public.services TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.site_settings, public.services, public.clients, public.client_services TO authenticated;
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.site_settings, public.services, public.clients, public.client_services, public.user_roles TO service_role;

CREATE POLICY "Everyone reads site" ON public.site_settings FOR SELECT USING (true);
CREATE POLICY "Admins manage site" ON public.site_settings FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Everyone reads public services" ON public.services FOR SELECT USING (show_on_home);
CREATE POLICY "Clients read their services" ON public.services FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.client_services cs
    WHERE cs.service_key = services.key AND cs.client_id = public.my_client_id() AND cs.enabled));
CREATE POLICY "Admins manage services" ON public.services FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Clients read themselves" ON public.clients FOR SELECT TO authenticated USING (id = public.my_client_id());
CREATE POLICY "Admins manage clients" ON public.clients FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Clients read their activities" ON public.client_services FOR SELECT TO authenticated USING (client_id = public.my_client_id() AND enabled);
CREATE POLICY "Admins manage activities" ON public.client_services FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Roles are only written by the manage-client-login function or the SQL editor
CREATE POLICY "Users read own role" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_admin());

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('client-logos', 'client-logos', true, 2097152, ARRAY['image/png','image/jpeg','image/webp'])
ON CONFLICT (id) DO NOTHING;
CREATE POLICY "Admins manage client logos" ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'client-logos' AND public.is_admin()) WITH CHECK (bucket_id = 'client-logos' AND public.is_admin());

INSERT INTO public.site_settings (id) VALUES (1);
INSERT INTO public.services (key, name, description, guest_does, screen_shows, guest_path, screen_path, client_guest_path, client_screen_path, sort_order) VALUES
('photobooth', 'AI Photobooth', 'Guests choose a look, take one photo and get an AI portrait in your event frame.', 'Picks a style and takes a photo', 'A finished portrait with a QR code to save it', '/', '', '/{code}', '', 1),
('entry', 'QR Registration and Entry', 'Guests register online, get a QR pass and are checked in at the gate with one scan.', 'Registers and shows a QR pass', 'Name, badge and check-in at the gate', '/', '', '/event/{code}/register', '/event/{code}/scan', 2),
('mosaic', 'Live Mosaic Wall', 'Every guest photo becomes one tile, and together they build your logo.', 'Takes a selfie', 'The photo flies into your logo as a tile', '/capture', '/display', '', '', 3),
('slingshot', 'Selfie Slingshot', 'Guests pull back and launch their selfie from their phone onto the stage screen.', 'Pulls back and launches a selfie', 'Selfies land on the wall one after another', '/mobile', '/display', '', '', 4),
('social', 'Social Wall', 'Posts with your event hashtag and photos uploaded at the venue, approved by you and shown live.', 'Posts with the hashtag or uploads a photo', 'Approved posts in a moving wall', '/submit', '/wall', '', '', 5);
