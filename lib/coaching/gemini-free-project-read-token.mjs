const tokenType = 'urn:ietf:params:oauth:token-type:'
const id = value => typeof value === 'string' && /^[a-z][a-z0-9-]{3,31}$/.test(value)
const googleProjectNumber = value => typeof value === 'string' && /^\d{6,20}$/.test(value)

// Use Vercel's workload identity, exchanged for a short-lived Google token.
// Google requires billing on the project that hosts the identity pool. The
// Gemini key is verified against a separate unbilled project by the cost guard.
export function createGoogleFreeProjectReadToken({oidc, wifProjectNumber, geminiProjectNumber, pool, provider, fetcher = globalThis.fetch}, errorCode = 'ACQUAINTANCE_FREE_PROJECT_UNVERIFIED') {
  if (typeof oidc !== 'string' || !oidc || oidc.length > 8192 || !googleProjectNumber(wifProjectNumber) ||
      !googleProjectNumber(geminiProjectNumber) || wifProjectNumber === geminiProjectNumber || !id(pool) || !id(provider)) return null
  const audience = `//iam.googleapis.com/projects/${wifProjectNumber}/locations/global/workloadIdentityPools/${pool}/providers/${provider}`
  let token, expiresAt = 0
  return async ({signal}) => {
    if (signal?.aborted) throw Error(errorCode)
    if (token && expiresAt > Date.now() + 30000) return token
    const body = new URLSearchParams({audience, grant_type:'urn:ietf:params:oauth:grant-type:token-exchange',
      requested_token_type:tokenType+'access_token', subject_token_type:tokenType+'jwt', subject_token:oidc,
      scope:'https://www.googleapis.com/auth/cloud-platform'})
    try {
      const response = await fetcher('https://sts.googleapis.com/v1/token', {method:'POST',redirect:'error',cache:'no-store',body,signal})
      if (!response.ok) throw Error()
      const data = await response.json()
      if (typeof data.access_token !== 'string' || !data.access_token || data.access_token.length > 8192 || /\s/.test(data.access_token) ||
          !Number.isFinite(data.expires_in) || data.expires_in <= 0 || signal?.aborted) throw Error()
      token = data.access_token
      expiresAt = Date.now() + Math.min(3600, data.expires_in) * 1000
      return token
    } catch { throw Error(errorCode) }
  }
}

export function googleFreeProjectReaderForRequest(request, env = process.env) {
  if (env.VERCEL !== '1') return null
  return createGoogleFreeProjectReadToken({
    oidc:request.headers.get('x-vercel-oidc-token'),
    wifProjectNumber:env.HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_WIF_PROJECT_NUMBER,
    geminiProjectNumber:env.HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_NUMBER,
    pool:env.HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_WIF_POOL,
    provider:env.HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_WIF_PROVIDER,
  })
}
