// Existing in-memory nativeWindow remains the sole session owner.
// Never extend a provider deadline or mint a new credential from a browser close.
export function canResumeNativePractice(r,now=Date.now()){
 return Boolean(r?.canResume&&r.started&&r.token&&typeof r.resumeHandle==='string'&&r.resumeHandle.length>0&&r.resumeHandle.length<=8192&&
  Number.isSafeInteger(r.expiresAtMs)&&r.expiresAtMs-now>=5000&&Number.isInteger(r.reconnects)&&r.reconnects>=0&&r.reconnects<4)
}
