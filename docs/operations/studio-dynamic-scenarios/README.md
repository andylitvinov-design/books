# Studio dynamic scenario registry — staged internal authoring (#6867)

This slice compiles a new scenario ID (no source registry edit) using the existing standard 20-minute engine. A verified admin reviews the immutable saved revision, registers the exact canonical protocol in the existing immutable protocol table, advances an owner-bound CAS pointer and can inspect or rollback/unpublish it without overwriting history. New IDs, titles, RU/EN/ES fields and edition all come from the same compiler; source-owned slugs are reserved. Registration does not create a protocol-template head, public catalogue entry, session admission or provider permission.

The feature flag `HH_STUDIO_DYNAMIC_SCENARIO_ENABLED` defaults off; admin actions are separate from the existing course authoring workflow. The admin panel explicitly labels internal registration and disables public publication until a verified safe transport and catalogue activation are implemented.

Release holds:
1. Review the CLI migration `supabase/migrations/20261226133706_hh_studio_scenario_registry.sql` with the independent security/RLS and browser checks before applying it. The migration only adds private authoring tables. Keep the flag off until the migration is verified. Disable the flag first to roll back access and retain the immutable history. Never drop populated tables or rewrite a pinned course.
2. Unite dynamic catalogue metadata and exact active/pinned runtime lookup with the existing coach/menu/Smart Start/course entry points. A trusted approval for the exact release and supported voice transport is a prerequisite; never inherit it from a client field, existing card, or registered template.
3. Preserve historical template pins and rollback/unpublish semantics. Paid course entitlements including the Personal Boundaries 3 free + 5 for USD 20 remain independent; this standard nonclinical registration accepts only the existing scenario compiler and cannot invent pricing or permissions.
4. Real free two-way microphone and mobile acceptance remain open.

Evidence: 5 focused unit/component checks and 53 local isolated PostgreSQL assertions using existing schema migrations plus this candidate. No actual production, provider, account, or customer data read or modified. Dedicated optional PostgreSQL integration can run only against an empty localhost `hh_studio_scenario_test` database.

The verified-admin catalogue enumerates active immutable registrations from the owner-scoped database pointers, not the static build-time index or editable drafts. An exact revision change refreshes the catalogue; rollback and removal are reflected without a rebuild. This is metadata-only internal discovery, not public or provider admission.

An on-demand owner preview resolves the active release by exact slug, release ID, head revision, session ID and template version. It returns only localized checkpoint presentation and duration; the preview never admits voice. Editing a draft, rollback, unpublish or a stale client selection cannot substitute a different runtime version.

## Editor validation (#7034)

The optional translation form loads only on demand in Studio. RJSF 6.11.1
(Apache-2.0) and Ajv 8.20.0 (MIT) use a fixed, closed schema. Keep upstream
license and notice files. The build precompiles only this schema for the
browser. The server validates new saves and registration independently.
The existing compiler still owns duplicate checks and stage ordering.
Preview never writes a draft. Changes require the original explicit save.
The admin registry does not activate a public course or a voice.

For a fresh local check, run `node scripts/compile-studio-schema.mjs`
before invoking Next directly. The normal build and dev scripts do this
automatically. The isolated PostgreSQL test reads the migration itself.
