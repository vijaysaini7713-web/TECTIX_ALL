-- Home page is now only buttons. Each button opens the live link set in the master admin.
ALTER TABLE public.services
  ADD COLUMN live_url text NOT NULL DEFAULT '' CHECK (live_url = '' OR live_url ~ '^https?://[^\s]+$'),
  ADD COLUMN phone_url text NOT NULL DEFAULT '' CHECK (phone_url = '' OR phone_url ~ '^https?://[^\s]+$');

UPDATE public.services SET live_url = 'https://aiphotobooth4u.com/', base_url = 'https://aiphotobooth4u.com' WHERE key = 'photobooth';
UPDATE public.services SET live_url = 'https://event-rover-pass.lovable.app/', base_url = 'https://event-rover-pass.lovable.app' WHERE key = 'entry';
UPDATE public.services SET live_url = 'https://pixel-tribute-wall.lovable.app/display', phone_url = 'https://pixel-tribute-wall.lovable.app/capture', base_url = 'https://pixel-tribute-wall.lovable.app' WHERE key = 'mosaic';
UPDATE public.services SET live_url = 'https://kinetic-event-joy.lovable.app/display', phone_url = 'https://kinetic-event-joy.lovable.app/mobile', base_url = 'https://kinetic-event-joy.lovable.app' WHERE key = 'slingshot';
UPDATE public.site_settings SET headline = 'Choose an activity' WHERE headline = 'Try every event activity before you book it';
