// Trusted server-only store factory; tx resolves only after COMMIT.
// Existing owner settings and existing field-specific AES-GCM, no raw tokens.
import {randomUUID} from 'node:crypto';
const TABLE='app_private.owner_ai_provider_settings';
export function ownerDotOAuthStore({tx,seal,openSealed,practitionerId}){
 const ctx=field=>({accountId:practitionerId,recordId:practitionerId,field});
 const challengeCtx=ctx('owner_dots_oauth_challenge'),grantCtx=ctx('owner_dots_oauth_grant');
 return {
  async saveChallenge(c){
   if(c.practitionerId!==practitionerId)return false;
   const encrypted=seal(c,challengeCtx);
   return tx(async db=>Boolean((await db.query(
    'INSERT INTO '+TABLE+' (practitioner_id,dots_oauth_epoch,dots_oauth_state_hash,dots_oauth_challenge_ciphertext,dots_oauth_challenge_expires_at) VALUES($1,$2,$3,$4,to_timestamp($5/1000.0)) ON CONFLICT(practitioner_id) DO UPDATE SET dots_oauth_epoch=excluded.dots_oauth_epoch,dots_oauth_state_hash=excluded.dots_oauth_state_hash,dots_oauth_challenge_ciphertext=excluded.dots_oauth_challenge_ciphertext,dots_oauth_challenge_expires_at=excluded.dots_oauth_challenge_expires_at,updated_at=now() RETURNING practitioner_id',
    [practitionerId,c.epoch,c.stateHash,encrypted,c.expiresAt])).rows[0]));
  },
  async consumeChallenge(input){
   if(input.practitionerId!==practitionerId)return null;
   return tx(async db=>{
    const row=(await db.query('SELECT dots_oauth_epoch,dots_oauth_challenge_ciphertext FROM '+TABLE+
     ' WHERE practitioner_id=$1 AND dots_oauth_state_hash=$2 AND dots_oauth_challenge_expires_at>now() FOR UPDATE',
     [practitionerId,input.stateHash])).rows[0];
    if(!row)return null;
    const c=openSealed(row.dots_oauth_challenge_ciphertext,challengeCtx);
    if(c?.actorId!==input.actorId||c?.sessionHash!==input.sessionHash||c?.stateHash!==input.stateHash||
       c?.epoch!==row.dots_oauth_epoch||c?.expiresAt<=input.now)return null;
    const cleared=(await db.query('UPDATE '+TABLE+
     ' SET dots_oauth_state_hash=NULL,dots_oauth_challenge_ciphertext=NULL,dots_oauth_challenge_expires_at=NULL,updated_at=now() WHERE practitioner_id=$1 AND dots_oauth_epoch=$2 AND dots_oauth_state_hash=$3 RETURNING practitioner_id',
     [practitionerId,c.epoch,c.stateHash])).rows[0];
    return cleared?c:null;
   });
  },
  async saveGrant({practitionerId:id,epoch,grant,refreshToken}){
   if(id!==practitionerId||grant.ownerId!==id)return false;
   const encrypted=seal({grant,refreshToken},grantCtx);
   return tx(async db=>Boolean((await db.query('UPDATE '+TABLE+
    ' SET dots_oauth_grant_ciphertext=$3,dots_oauth_connected_at=now(),updated_at=now() WHERE practitioner_id=$1 AND dots_oauth_epoch=$2 AND dots_oauth_state_hash IS NULL RETURNING practitioner_id',
    [id,epoch,encrypted])).rows[0]));
  },
  // Trusted delivery invocation only. No public endpoint serializes this.
  async loadGrant(){
   return tx(async db=>{
    const row=(await db.query('SELECT dots_oauth_grant_ciphertext FROM '+TABLE+' WHERE practitioner_id=$1',[practitionerId])).rows[0];
    return row?.dots_oauth_grant_ciphertext?openSealed(row.dots_oauth_grant_ciphertext,grantCtx):null;
   });
  },
  async readiness(){
   return tx(async db=>{
    const row=(await db.query('SELECT dots_oauth_connected_at,dots_oauth_grant_ciphertext IS NOT NULL AS stored FROM '+TABLE+' WHERE practitioner_id=$1',[practitionerId])).rows[0];
    return {stored:row?.stored===true,connectedAt:row?.dots_oauth_connected_at||null};
   });
  },
  async disconnect(){
   return tx(async db=>Boolean((await db.query('UPDATE '+TABLE+
    ' SET dots_oauth_epoch=$2,dots_oauth_state_hash=NULL,dots_oauth_challenge_ciphertext=NULL,dots_oauth_challenge_expires_at=NULL,dots_oauth_grant_ciphertext=NULL,dots_oauth_connected_at=NULL,updated_at=now() WHERE practitioner_id=$1 RETURNING practitioner_id',
    [practitionerId,randomUUID()])).rows[0]));
  }
 };
}
