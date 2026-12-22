-- Fresh production Hub only
with hosts(key,host,screen,phone) as (values
 ('photobooth','booth','/',''), ('entry','entry','/',''),
 ('mosaic','mosaic','/display','/capture'), ('slingshot','slingshot','/display','/mobile')
), apps as (select *, 'https://'||host||'.aiphotobooth4u.com' as url from hosts)
update public.services s set base_url=a.url,live_url=a.url||a.screen,
phone_url=case when a.phone='' then '' else a.url||a.phone end,
admin_url=a.url||'/admin' from apps a where a.key=s.key;