import {carmenInstagramAccountMatches,eligibleCarmenEditorialAssets,pinnedInstagramDestination,validateCarmenEditorialFields} from './carmen-instagram-campaign.mjs'
import {isSavedGrowthPost,normalizePostFields} from './model.mjs'
import {sealEditorialApproval,startQueueRecord} from './instagram-native-queue.mjs'

export function buildCarmenDraft(input){
 const {target,assetId,title,caption,scheduledAt}=input??{}
 const route=pinnedInstagramDestination(target)
 const asset=eligibleCarmenEditorialAssets(target).find(item=>item.id===assetId)
 if(!route||!asset||typeof caption!=='string'||[...caption].length>2200)return null
 return normalizePostFields({brand:route.project,channel:'instagram',socialAccountId:target,locale:route.locale,
   title,caption,sourceUrl:'',campaign:'',scheduledAt,mediaUrl:asset.url,mediaAlt:'',placement:'reel'})
}

// Dry run only. No credentials, Redis writes, provider calls, or queue admission.
// accountId would come from the verified server-side connection on the sending path.
export function prepareCarmenQueuePreview({post,accountId,env=process.env,now=Date.now()}={}){
 if(!isSavedGrowthPost(post)||post.status!=='approved')return null
 const asset=validateCarmenEditorialFields(post)
 const scheduleAt=Date.parse(post.scheduledAt)
 if(!asset||!carmenInstagramAccountMatches(post.socialAccountId,accountId,env)||!Number.isSafeInteger(scheduleAt)||scheduleAt<now)return null
 const sealed=sealEditorialApproval({target:post.socialAccountId,accountId,project:post.brand,locale:post.locale,
  format:'reel',assets:[asset],caption:post.caption,ai:true,scheduleAt,sourceId:post.id,
  sourceRevision:post.revision,approvalId:'editorial-'+post.id+'-'+post.revision})
 return startQueueRecord(sealed,{now})
}
