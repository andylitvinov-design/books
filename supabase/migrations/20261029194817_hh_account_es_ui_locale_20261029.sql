-- Restore the exact already-applied production migration (20261029194817).
-- No production migration is required for this change.
ALTER TABLE app.accounts DROP CONSTRAINT IF EXISTS accounts_ui_locale_check;
ALTER TABLE app.accounts ADD CONSTRAINT accounts_ui_locale_check CHECK (ui_locale IN ('en','ru','es'));
