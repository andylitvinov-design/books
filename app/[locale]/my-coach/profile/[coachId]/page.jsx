import {profileMeditations} from '@/lib/coaching/coach-profile-meditations.mjs'
import {archivedProfileMeditation} from '@/lib/coaching/coach-profile-meditation-archive.mjs'
import {notFound} from 'next/navigation'
import MyCoachSocialProfile from '@/components/my-coach-social-profile'
import {getPublicCoachProfile} from '@/lib/coaching/coach-profile-data.mjs'
import {coachProfileHref} from '@/lib/coaching/coach-profile-navigation.mjs'
import {metadataBaseFor} from '@/data/site-metadata'
export async function generateMetadata({params}){
 const {locale,coachId}=await params
 const p=getPublicCoachProfile(locale,coachId)
 if(!p)return {title:'Not found',robots:{index:false,follow:false}}
 return {metadataBase:metadataBaseFor(),title:p.name+' · My Coach | Holistic House',description:p.description,
  alternates:{canonical:coachProfileHref(locale,coachId),languages:{en:coachProfileHref('en',coachId),ru:coachProfileHref('ru',coachId),es:coachProfileHref('es',coachId),'x-default':coachProfileHref('en',coachId)}}}
}
export default async function CoachProfilePage({params,searchParams}){
 const {locale,coachId}=await params
 const query=await searchParams
 const p=getPublicCoachProfile(locale,coachId,query?.coachFormat)
 if(!p)notFound()
 return <MyCoachSocialProfile key={locale+':'+coachId} locale={locale} profile={{...p,
  meditations:profileMeditations(locale,coachId),archivedMeditation:archivedProfileMeditation(locale,coachId)}}/>
}
