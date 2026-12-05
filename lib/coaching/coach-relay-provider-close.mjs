const CONNECTING=0,OPEN=1,CLOSED=3,CLOSE_GRACE_MS=1500

// Start once, before awaiting any database write. A missing close handshake
// must not leave the provider socket open or count as a verified normal close.
export function coachRelayProviderCloser(provider,providerClosed){
 let shutdown
 return ()=>shutdown??=(async()=>{
  try{
   if(provider.readyState===OPEN||provider.readyState===CONNECTING)provider.close(1000,'session closed')
  }catch{}
  if(provider.readyState===CLOSED)return
  let timeout
  try{
   await Promise.race([providerClosed,new Promise(resolve=>{timeout=setTimeout(resolve,CLOSE_GRACE_MS)})])
  }finally{clearTimeout(timeout)}
  if(provider.readyState!==CLOSED){
   try{provider.terminate?.()}catch{}
  }
 })()
}
