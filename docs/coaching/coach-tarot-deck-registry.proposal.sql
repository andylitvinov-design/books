-- Nonpersonal editorial registry; review/apply via existing database lane.
BEGIN;
CREATE TABLE app_private.hh_coach_tarot_deck_releases (
 deck_id text NOT NULL CHECK(deck_id ~ '^[a-z0-9][a-z0-9-]{1,79}$'),
 release_version integer NOT NULL CHECK(release_version>0),
 manifest jsonb NOT NULL CHECK(jsonb_typeof(manifest)='object' AND manifest->>'id'=deck_id AND manifest->>'version'=release_version::text),
 enabled boolean NOT NULL DEFAULT false,
 is_default boolean NOT NULL DEFAULT false CHECK(NOT is_default OR enabled),
 sort_order integer NOT NULL DEFAULT 100,
 PRIMARY KEY(deck_id,release_version)
);
CREATE UNIQUE INDEX hh_coach_tarot_one_enabled_version ON app_private.hh_coach_tarot_deck_releases(deck_id) WHERE enabled;
CREATE UNIQUE INDEX hh_coach_tarot_one_default ON app_private.hh_coach_tarot_deck_releases(is_default) WHERE is_default;
ALTER TABLE app_private.hh_coach_tarot_deck_releases ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON app_private.hh_coach_tarot_deck_releases FROM PUBLIC,anon,authenticated,hh_app_backend;
GRANT SELECT ON app_private.hh_coach_tarot_deck_releases TO hh_app_backend;
GRANT SELECT,INSERT,UPDATE ON app_private.hh_coach_tarot_deck_releases TO service_role;
CREATE POLICY tarot_published_read ON app_private.hh_coach_tarot_deck_releases FOR SELECT TO hh_app_backend USING(app_private.account_active() AND enabled);
CREATE FUNCTION app_private.hh_coach_tarot_protect_release() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $body$
BEGIN
 IF TG_OP='DELETE' THEN RAISE EXCEPTION 'Retire a Tarot release; do not delete'; END IF;
 IF NEW.deck_id IS DISTINCT FROM OLD.deck_id OR NEW.release_version IS DISTINCT FROM OLD.release_version OR NEW.manifest IS DISTINCT FROM OLD.manifest THEN RAISE EXCEPTION 'Tarot release is immutable; insert a new edition'; END IF;
 RETURN NEW;
END;
$body$;
REVOKE ALL ON FUNCTION app_private.hh_coach_tarot_protect_release() FROM PUBLIC,anon,authenticated,hh_app_backend;
CREATE TRIGGER tarot_release_immutable BEFORE UPDATE OR DELETE ON app_private.hh_coach_tarot_deck_releases FOR EACH ROW EXECUTE FUNCTION app_private.hh_coach_tarot_protect_release();
INSERT INTO app_private.hh_coach_tarot_deck_releases(deck_id,release_version,manifest,enabled,is_default,sort_order) VALUES
('hh-symbolic-light',1,$json${"id":"hh-symbolic-light","version":1,"style":"light","title":{"ru":"Свет · символическое Таро","en":"Light · symbolic Tarot","es":"Luz · Tarot simbólico"},"licenseRef":"HH original symbolic vector design v1","artwork":null}$json$::jsonb,true,true,1),
('hh-symbolic-night',1,$json${"id":"hh-symbolic-night","version":1,"style":"night","title":{"ru":"Ночь · символическое Таро","en":"Night · symbolic Tarot","es":"Noche · Tarot simbólico"},"licenseRef":"HH original symbolic vector design v1","artwork":null}$json$::jsonb,true,false,2);
COMMIT;
