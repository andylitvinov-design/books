// CSP is a document-level transport allowlist, never authorization to mint.
// Session documents can change coach locally; actual owner/voice/consent and
// Caesar identity remain enforced by the existing client and server gates.
// No directory, messages, API, admin, private report or Spanish voice changes.
export function ownerCaesarDialogueCsp(pathname, env=process.env) {
  return /^\/(en|ru)\/coaching\/sessions\/?$/.test(pathname) &&
    env.VERCEL_ENV==='production' &&
    env.HH_MY_COACH_GEMINI_LIVE_FREE_ENABLED==='true' &&
    env.NEXT_PUBLIC_HH_SIMLI_OWNER_DIALOGUE_PILOT==='true' &&
    env.HH_SIMLI_OWNER_DIALOGUE_PILOT==='owner-caesar-non-sensitive-only' &&
    env.HH_SIMLI_DIALOGUE_PRIVACY_APPROVED==='true' &&
    env.HH_COACH_AVATAR_PILOT==='owner-free-only' &&
    env.HH_SIMLI_FREE_ACCOUNT_VERIFIED==='true'
}
