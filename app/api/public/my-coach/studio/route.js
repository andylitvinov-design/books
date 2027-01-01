import {listCoachStudioCards} from '@/lib/app/my-coach-studio-public'

export const dynamic = 'force-dynamic'

export async function GET(request) {
  try {
    const cards = await listCoachStudioCards(new URL(request.url).searchParams.get('locale'))
    return Response.json({cards}, {headers: {'Cache-Control': 'no-store'}})
  } catch {
    return Response.json({cards: []}, {status: 503, headers: {'Cache-Control': 'no-store'}})
  }
}
