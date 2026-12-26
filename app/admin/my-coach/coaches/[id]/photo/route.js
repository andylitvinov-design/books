import {getAppConfig} from '@/lib/app/config'
import {PRIVATE_HEADERS} from '@/lib/app/http'
import {openCoachStudio} from '@/lib/app/my-coach-studio-drafts'
import {privateMediaObjectStream} from '@/lib/clients/session-delivery-storage'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request, {params}) {
  const {id} = await params
  const result = await openCoachStudio(id)
  if (result.status === 'forbidden') return new Response(null, {status: 403, headers: PRIVATE_HEADERS})

  const query = new URL(request.url).searchParams
  const variant = query.get('variant')
  const media = result.draft?.media
  if (!media || media.version !== query.get('version') || !['card', 'portrait'].includes(variant))
    return new Response(null, {status: 404, headers: PRIVATE_HEADERS})

  try {
    return await privateMediaObjectStream(getAppConfig(), {
      object_key: media.variants[variant].objectKey,
      bytes: media.variants[variant].bytes,
      mime: 'image/webp',
    }, request)
  } catch {
    return new Response(null, {status: 503, headers: PRIVATE_HEADERS})
  }
}
