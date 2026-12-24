/** Exact byte-level duplicate rejection after existing physical verification.
 * Hash uniqueness does not imply a license, content match or decoded media. */
export function distinctPhysicalMediaHashes(items,expectedCount=null){
 if(!Array.isArray(items)||(expectedCount!==null&&items.length!==expectedCount)||!items.length)return false;
 const hashes=items.map(item=>item?.sha256);
 return hashes.every(h=>typeof h==='string'&&/^[a-f0-9]{64}$/.test(h))&&new Set(hashes).size===hashes.length;
}
