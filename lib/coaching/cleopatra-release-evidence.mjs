// Release-owned evidence only; do not set true from editorial assets or synthetic tests.
export const CLEOPATRA_RELEASE_QA=Object.freeze({
 sourceAnchorVerified:false,silentStreamsVerified:false,loopVerified:false,firstPartyPathsVerified:false,
 recordingAccepted:false,recordingsVerified:false,fullSpeedVisualAndDeviceAcceptance:false,
 runtimeWired:false,publicPersonaAdmission:false,
})
// Remains null until original portrait, both silent clips and their hashes are verified.
export const CLEOPATRA_MOTION_MEDIA=null
