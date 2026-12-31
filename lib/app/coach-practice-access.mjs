// Accept only the server actor returned by auth.verified(). Access to published
// practices is independent of site management and unlimited voice time.
export function registeredCoachAccount(actor){
 return Boolean(actor?.id&&actor.claims?.sub===actor.id&&actor.claims.session_id&&
   actor.claims.role==='authenticated'&&actor.isAnonymous===false)
}
