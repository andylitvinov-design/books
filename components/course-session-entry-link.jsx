import Link from 'next/link'
import {isCoachSessionDocumentHref} from '@/lib/coaching/session-document-entry.mjs'

// Keep ordinary learning/discovery navigation soft. A live-session entry
// must load its own document CSP without widening the source page's policy.
export default function CourseSessionEntryLink({href,forceDocument=false,prefetch=false,...props}){
 return forceDocument||isCoachSessionDocumentHref(href)
  ? <a href={href} {...props}/>
  : <Link href={href} prefetch={prefetch} {...props}/>
}
