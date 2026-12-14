// Owner-only editorial calendar. No provider calls or auto-publishing occur here.
import {GROWTH_PUBLICATION_NETWORKS} from './channel-capabilities.mjs'
import {GROWTH_INSTAGRAM_ACCOUNT_TARGETS} from './instagram-accounts.mjs'
import {pinnedInstagramDestination,validateCarmenEditorialFields} from './carmen-instagram-campaign.mjs'
const CARMEN_SOURCE_ORIGIN='https://holistichouse.vercel.app'
export const GROWTH_BRANDS = Object.freeze({
  holistic_house: 'https://holistichouse.vercel.app',
  toronto_tantra: 'https://torontotantra.vercel.app',
  psitrends: 'https://psitrends.com',
})
export const GROWTH_CHANNELS = GROWTH_PUBLICATION_NETWORKS
export const GROWTH_LANGUAGES = Object.freeze(['en', 'ru', 'es'])
export const GROWTH_STATES = Object.freeze(['draft', 'approved', 'planned_manual', 'archived', 'sending', 'published', 'delivery_unknown', 'manual_done'])
const POST_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const CAMPAIGN = /^[a-z0-9](?:[a-z0-9_-]{0,62}[a-z0-9])?$/
const POST_KEYS = new Set(['brand', 'channel', 'socialAccountId', 'locale', 'title', 'caption', 'sourceUrl', 'campaign', 'scheduledAt', 'mediaUrl', 'mediaAlt', 'placement'])
// Historical IDs remain readable if an account is removed from the active registry.
// They are not automatically valid destinations for new or edited posts.
const HISTORICAL_INSTAGRAM_ACCOUNT_IDS = new Set(['my_coach_ai','my_couch_ai','wizards_secrets','andy_therapist'])
// Fail closed for private account, assessment, payment and report route families.
// Applied to EVERY URL path segment, after canonical URL parsing; query and encoded
// paths are rejected separately. Even a public marketing draft must never contain
// client Cabinet, test-result or checkout routes for a social preview.
const PRIVATE_ROUTES = /(?:^|\/)(?:api|admin|app|auth|callback|client|clients|client-cabinet|account|accounts|settings|profile|profiles|dashboard|dashboards|test|tests|test-results|test-result|assessment|assessments|result|results|report|reports|my-tests|my-reports|documents|document-preview|prescriptions|prescription|myspace|private|checkout|payment|payments|orders|order|invoices|invoice|login|logout|register|signup|signin)(?:\/|$)/i

export class GrowthStudioError extends Error {
  constructor(code) { super(code); this.name = 'GrowthStudioError'; this.code = code }
}
const reject = () => { throw new GrowthStudioError('invalid_post') }
function shortText(value, max, required = false) {
  if (typeof value !== 'string' || value.length > max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)) reject()
  const text = value.trim()
  if (required && !text) reject()
  return text
}
export function normalizePublicSource(value, brand) {
  if (!Object.hasOwn(GROWTH_BRANDS, brand)&&brand!=='carmen') reject()
  const origin=brand==='carmen'?CARMEN_SOURCE_ORIGIN:GROWTH_BRANDS[brand]
  const text = shortText(value, 500)
  if (!text) return ''
  if (text.startsWith('//') || text.startsWith('\\') || /[\s\\]/.test(text)) reject()
  let url
  try { url = new URL(text, origin) } catch { return reject() }
  if (url.protocol !== 'https:' || url.username || url.password || url.port || url.hash || url.search ||
      url.origin !== origin) reject()
  let path
  try { path = decodeURIComponent(url.pathname) } catch { return reject() }
  // Reject encoded paths, including double-encoded private route and slash tricks.
  if (url.pathname.includes('%') || path.includes('\\') || path.includes('//') || PRIVATE_ROUTES.test(path)) reject()
  return url.origin + url.pathname
}
function normalizeFields(value, allowHistoricalAccount = false) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      Object.keys(value).some(key => !POST_KEYS.has(key))) reject()
  const brand = value.brand
  const socialAccountId = shortText(value.socialAccountId ?? '', 80)
  const native=pinnedInstagramDestination(socialAccountId)
  const exactNativeAsset=native?validateCarmenEditorialFields(value):null
  if(native&&!exactNativeAsset)reject()
  if (!native&&socialAccountId && (!['instagram','facebook'].includes(value.channel) ||
      !GROWTH_INSTAGRAM_ACCOUNT_TARGETS.some(account => account.id === socialAccountId) &&
      !(value.channel==='instagram'&&allowHistoricalAccount &&
        HISTORICAL_INSTAGRAM_ACCOUNT_IDS.has(socialAccountId)))) reject()
  if ((!native&&!Object.hasOwn(GROWTH_BRANDS, brand)) || !GROWTH_CHANNELS.includes(value.channel) ||
      !GROWTH_LANGUAGES.includes(value.locale)) reject()
  const title = shortText(value.title, 120, true)
  const caption = shortText(value.caption, 3500)
  const campaign = shortText(value.campaign, 64).toLowerCase()
  if (campaign && !CAMPAIGN.test(campaign)) reject()
  const sourceUrl = normalizePublicSource(value.sourceUrl, brand)
  const mediaUrl = exactNativeAsset?.url??normalizePublicSource(value.mediaUrl ?? '', brand)
  if (mediaUrl && !/\.(?:png|jpe?g|webp|gif|mp4)$/i.test(new URL(mediaUrl).pathname)) reject()
  const mediaAlt = shortText(value.mediaAlt ?? '', 240)
  // Historical posts always remain Feed unless the owner explicitly edits them.
  const placement=value.placement??'feed'
  if(!['feed','story','reel'].includes(placement) ||
     (placement!=='feed'&&value.channel!=='instagram')||
     (placement==='reel'&&mediaUrl&&!/\.mp4$/i.test(new URL(mediaUrl).pathname)))reject()
  if (mediaUrl && /\.(?:png|jpe?g|webp|gif)$/i.test(new URL(mediaUrl).pathname) && !mediaAlt) reject()
  const scheduledAt = shortText(value.scheduledAt, 35)
  if (scheduledAt && (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(scheduledAt) ||
      !Number.isFinite(Date.parse(scheduledAt)) || new Date(scheduledAt).toISOString() !== scheduledAt)) reject()
  return {brand, channel:value.channel, socialAccountId, locale:value.locale, title, caption, campaign, sourceUrl, scheduledAt, mediaUrl, mediaAlt, placement}
}
export function normalizePostFields(value) { return normalizeFields(value) }
export function isSavedGrowthPost(value) {
  try {
    if (!value || typeof value !== 'object' || !POST_ID.test(value.id) || !GROWTH_STATES.includes(value.status) ||
        !Number.isSafeInteger(value.revision) || value.revision < 1 ||
        typeof value.createdAt !== 'string' || !Number.isFinite(Date.parse(value.createdAt)) ||
        typeof value.updatedAt !== 'string' || !Number.isFinite(Date.parse(value.updatedAt))) return false
    if(pinnedInstagramDestination(value.socialAccountId)&&!['draft','approved','archived'].includes(value.status))return false
    const fields = normalizeFields(Object.fromEntries([...POST_KEYS].map(key => [key, value[key]])), true)
    if ((value.status === 'planned_manual' || value.status === 'approved') && !fields.caption) return false
    if (['planned_manual','manual_done'].includes(value.status) && !fields.scheduledAt) return false
    if(value.status === 'manual_done') {
      if(!fields.caption || typeof value.manualDoneAt !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value.manualDoneAt) ||
        !Number.isFinite(Date.parse(value.manualDoneAt)) ||
        new Date(value.manualDoneAt).toISOString()!==value.manualDoneAt ||
        value.manualDoneAt!==value.updatedAt ||
        value.manualDoneAt < value.createdAt || value.delivery || value.attemptId)return false
    } else if(Object.hasOwn(value,'manualDoneAt'))return false
    if (['sending','delivery_unknown'].includes(value.status)&&
        (typeof value.attemptId!=='string'||!POST_ID.test(value.attemptId))) return false
    if (value.status === 'published') {
      const delivery=value.delivery
      const validTime=typeof delivery?.publishedAt==='string'&&Number.isFinite(Date.parse(delivery.publishedAt))
      const telegram=delivery?.provider==='telegram'&&Number.isSafeInteger(delivery.messageId)&&
        delivery.messageId>0&&validTime&&(!delivery.url||/^https:\/\/t\.me\/[A-Za-z0-9_]{5,32}\/\d+$/.test(delivery.url))
      const instagramIdentity=delivery?.provider==='meta_graph_api'&&delivery.accountId===fields.socialAccountId&&
        typeof delivery.providerPostId==='string'&&/^\d{5,40}$/.test(delivery.providerPostId)&&
        validTime&&typeof delivery.containerId==='string'&&/^\d{5,40}$/.test(delivery.containerId)
      const instagramFeed=instagramIdentity&&fields.placement==='feed'&&typeof delivery.url==='string'&&
        /^https:\/\/www\.instagram\.com\/(?:p|reel)\/[A-Za-z0-9_-]+\/?$/.test(delivery.url)
      // Meta Stories can have no public permalink. A verified provider ID and
      // media_product_type are required, not a fabricated URL or UI success.
      const storyUrl=delivery?.url===null||delivery?.url===undefined||
        (typeof delivery.url==='string'&&/^https:\/\/www\.instagram\.com\/stories\/[a-z0-9._]+\/\d+\/?(?:\?.*)?$/i.test(delivery.url))
      const instagramStory=instagramIdentity&&fields.placement==='story'&&
        delivery.mediaProductType==='STORY'&&storyUrl
      const instagramReel=instagramIdentity&&fields.placement==='reel'&&
        delivery.mediaType==='VIDEO'&&delivery.mediaProductType==='REELS'&&
        typeof delivery.url==='string'&&
        /^https:\/\/www\.instagram\.com\/reel\/[A-Za-z0-9_-]+\/?$/.test(delivery.url)
      const instagram=instagramFeed||instagramStory||instagramReel
      // Only an exact Meta Page + confirmed provider readback can become a
      // Facebook published receipt. A local manual checkbox is not evidence.
      const facebookId=/^(\d{5,40})_(\d{5,40})$/.exec(delivery?.providerPostId||'')
      const facebook=fields.channel==='facebook'&&
        delivery?.provider==='meta_graph_api'&&
        delivery.accountId===fields.socialAccountId&&validTime&&
        delivery.mediaProductType==='PAGE_POST'&&
        /^\d{5,40}$/.test(String(delivery.pageId||''))&&
        facebookId?.[1]===String(delivery.pageId)&&
        (delivery.url===null||delivery.url===undefined||
          (typeof delivery.url==='string'&&
            /^https:\/\/(?:www\.|m\.)?facebook\.com\/[a-z0-9._~/%?&=+-]+$/i.test(delivery.url)))
      if(!telegram&&!instagram&&!facebook)return false
    }
    return true
  } catch { return false }
}
export function nextGrowthPost({current = null, fields = null, action, id, now = new Date()}) {
  if (!['save', 'approve', 'plan', 'archive', 'reopen', 'complete_manual', 'undo_manual'].includes(action)) throw new GrowthStudioError('invalid_action')
  const time = now.toISOString()
  const original = current
  if (current && !isSavedGrowthPost(current)) reject()
  if (action !== 'save' && !current) throw new GrowthStudioError('not_found')
  if (action === 'save' && (!POST_ID.test(id) || (current && current.id !== id))) reject()
  if (action === 'save') {
    if (current && ['sending','published','delivery_unknown','manual_done'].includes(current.status))
      throw new GrowthStudioError('invalid_transition')
    const normalized = normalizePostFields(fields)
    return { ...normalized, id, revision:(original?.revision ?? 0)+1,
      createdAt:original?.createdAt ?? time, updatedAt:time, status:'draft' }
  }
  if(action==='complete_manual'){
    if(current.status!=='planned_manual')throw new GrowthStudioError('invalid_transition')
    return {...current,status:'manual_done',manualDoneAt:time,
      revision:current.revision+1,updatedAt:time}
  }
  if(action==='undo_manual'){
    if(current.status!=='manual_done')throw new GrowthStudioError('invalid_transition')
    const {manualDoneAt,...rest}=current
    return {...rest,status:'planned_manual',revision:current.revision+1,updatedAt:time}
  }
  const native=pinnedInstagramDestination(current.socialAccountId)
  if(native&&action==='plan')throw new GrowthStudioError('invalid_transition')
  if (!native&&['approve','plan'].includes(action) && ['instagram','facebook'].includes(current.channel) &&
      current.socialAccountId &&
      !GROWTH_INSTAGRAM_ACCOUNT_TARGETS.some(account => account.id === current.socialAccountId))
    throw new GrowthStudioError('invalid_transition')
  let status
  if (action === 'approve') {
    if (current.status !== 'draft' || !current.caption.trim()) throw new GrowthStudioError('invalid_transition')
    status = 'approved'
  } else if (action === 'plan') {
    if (current.status !== 'approved' || !current.scheduledAt ||
        Date.parse(current.scheduledAt) < now.getTime()+60_000) throw new GrowthStudioError('invalid_transition')
    status = 'planned_manual'
  } else if (action === 'archive') {
    if (['archived','sending','published','delivery_unknown','manual_done'].includes(current.status)) throw new GrowthStudioError('invalid_transition')
    status = 'archived'
  } else {
    if (!['approved', 'planned_manual', 'archived'].includes(current.status)) throw new GrowthStudioError('invalid_transition')
    status = 'draft'
  }
  return {...current, status, revision:current.revision+1, updatedAt:time}
}
export function publicCampaignLink(post) {
  const fields = normalizeFields(Object.fromEntries([...POST_KEYS].map(key => [key, post?.[key]])), true)
  if (!fields.sourceUrl) return ''
  const url = new URL(fields.sourceUrl)
  url.searchParams.set('utm_source', fields.channel)
  url.searchParams.set('utm_medium', 'organic_social')
  url.searchParams.set('utm_campaign', fields.campaign || 'hh_growth')
  url.searchParams.set('utm_content', fields.locale)
  return url.toString()
}
export function orderGrowthPosts(records) {
  return [...records].sort((a,b) => b.updatedAt.localeCompare(a.updatedAt) || a.id.localeCompare(b.id))
}
