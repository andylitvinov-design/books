// Isolated test-only release evidence. Never imported by application or build.
import './carmen-admission-test-loader.mjs'
import {registerHooks} from 'node:module'
registerHooks({load(url,context,nextLoad){
 const loaded=nextLoad(url,context)
 if(!url.endsWith('/lib/coaching/cleopatra-release-evidence.mjs'))return loaded
 let source=String(loaded.source)
 const fields=['sourceAnchorVerified','silentStreamsVerified','loopVerified','firstPartyPathsVerified','recordingAccepted','recordingsVerified','fullSpeedVisualAndDeviceAcceptance','runtimeWired','publicPersonaAdmission']
 for(const key of fields){if(!source.includes(key+':false'))throw Error('Expected held Cleopatra evidence: '+key);source=source.replace(key+':false',key+':true')}
 const root='/images/holistic-house/my-coach-motion/test-cleopatra/'
 const motion={poster:{path:root+'portrait.jpg',sha256:'a'.repeat(64)},opening:{path:root+'opening.mp4',sha256:'b'.repeat(64)},listening:{path:root+'listening.mp4',sha256:'c'.repeat(64)}}
 if(!source.includes('CLEOPATRA_MOTION_MEDIA=null'))throw Error('Expected held Cleopatra visual manifest')
 source=source.replace('CLEOPATRA_MOTION_MEDIA=null','CLEOPATRA_MOTION_MEDIA='+JSON.stringify(motion))
 return {...loaded,source}
}})
