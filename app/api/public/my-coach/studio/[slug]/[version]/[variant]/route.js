import {getAppConfig} from '@/lib/app/config'
import {PRIVATE_HEADERS} from '@/lib/app/http'
import {readCoachStudioCardPhoto} from '@/lib/app/my-coach-studio-public'
import {privateMediaObjectStream} from '@/lib/clients/session-delivery-storage'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET(request, {params}) {
  const {slug, version, variant} = await params
  try {
    const asset = await readCoachStudioCardPhoto(slug, version, variant)
    if (!asset) return new Response(null, {status: 404, headers: PRIVATE_HEADERS})
    return await privateMediaObjectStream(getAppConfig(), asset, request)
  } catch {
    return new Response(null, {status: 503, headers: PRIVATE_HEADERS})
  }
}
