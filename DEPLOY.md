# Tectix production

The main origin is https://aiphotobooth4u.com. Point social.aiphotobooth4u.com to the same Hub build. The other hosts are booth, entry, mosaic and slingshot. Bring up each host with TLS before changing the apex record. Preserve mail records and redirect legacy event paths to the booth host.

Run all Hub migrations in filename order on a fresh Supabase database. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY on the Hub build. Disable public signups. Create a verified owner account with a new private password and grant the admin role as in README.

Deploy manage-client-login and project-access on the Hub. Both validate the user server-side. Set HUB_ORIGIN to the main HTTPS origin and HUB_OWNER_ID to the verified owner UUID. Set TECTIX_PROJECTS as a server-only JSON object keyed by photobooth, entry, mosaic and slingshot. Each value has origin (exact HTTPS app origin), url (child Supabase URL), serviceKey (server-only role key) and adminId (dedicated verified account UUID). Never put credentials in VITE variables or Git.

Deploy each companion build with its own backend. Apply its migrations, assign the dedicated account app_metadata.tectix_project matching the key via Admin API, and grant its admin role where user_roles exists. Restrict frame-ancestors to the Hub. The embedded admin exchanges a single-use email code for an in-memory project session. Direct standalone pages do not inherit the Hub session. Reopen a project from the Hub after expiry.

Test each project from a fresh Hub login and verify that client accounts cannot mint an admin session. Test moderation, event registration, uploads and device access before switching DNS. The desktop preview uses independent local data and cannot issue production sign-ins.
