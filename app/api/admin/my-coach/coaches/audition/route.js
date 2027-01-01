import {NextResponse} from 'next/server'
import {getAppConfig} from '@/lib/app/config'
import {PRIVATE_HEADERS, safeError} from '@/lib/app/http'
import {prepareOwnerNativeDirectToken} from '@/lib/app/owner-native-direct-token'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const preferredRegion = 'yul1'

export async function POST(request) {
  try {
    const {auth, token} = await prepareOwnerNativeDirectToken(request, getAppConfig(), 'acquaintance', {studioAudition: true})
    return auth.apply(NextResponse.json(token, {headers: PRIVATE_HEADERS}))
  } catch (error) {
    const safe = safeError(error)
    return NextResponse.json({error: safe.code}, {status: safe.status, headers: PRIVATE_HEADERS})
  }
}
