import {startNativeGoogleOAuth} from '@/lib/app/gemini-native-owner-oauth.js'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
export async function GET(request){return startNativeGoogleOAuth(request)}
