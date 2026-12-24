// Auth can accept the verified new hostname before making it the public canonical.
export const legacyHolisticHouseOrigin = 'https://holistichouse.vercel.app'
export const proHolisticHouseOrigin = 'https://holistichouse.pro'
export const canonicalSiteUrl = process.env.NEXT_PUBLIC_HH_CANONICAL_PRO === 'true'
  ? proHolisticHouseOrigin : legacyHolisticHouseOrigin
const fallbackSiteUrl = canonicalSiteUrl

export function canonicalPublicOrigin(value = canonicalSiteUrl) {
  try {
    const origin = new URL(value || fallbackSiteUrl)
    if (origin.protocol !== 'https:' || origin.pathname !== '/' || origin.search || origin.hash || origin.username || origin.password || origin.port) throw new Error('Invalid canonical origin')
    return origin
  } catch {
    return new URL(fallbackSiteUrl)
  }
}

export function metadataBaseFor(siteUrl = canonicalSiteUrl) {
  return canonicalPublicOrigin(siteUrl)
}
