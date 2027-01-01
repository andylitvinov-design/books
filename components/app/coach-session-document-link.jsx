import Link from 'next/link'
import {isCoachSessionDocumentHref} from '@/lib/coaching/coach-session-document.mjs'
// The new document receives its own route-scoped Gemini WebSocket CSP.
// Ordinary cabinet/course destinations keep Next's normal navigation.
export default function CoachSessionDocumentLink({href,children,...props}){
 return isCoachSessionDocumentHref(href)
  ?<a href={href} {...props}>{children}</a>
  :<Link href={href} prefetch={false} {...props}>{children}</Link>
}
