\set ON_ERROR_STOP 1
\set schema `cat /tmp/schema.json`
update settings set value = :'schema'::jsonb, updated_at=now() where key='application_schema';
update settings set value = to_jsonb('2027-03-03'::text), updated_at=now() where key='application_due_date';
update settings set value = 'true'::jsonb, updated_at=now() where key='applications_enabled';
select key, left(value::text,60) from settings where key in ('application_schema','application_due_date','applications_enabled');
