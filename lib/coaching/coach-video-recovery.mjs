// Pure recovery decision; no paid provider submit from this path.
export function recoveryAction(row,now){
 const created=Date.parse(row?.created_at),updated=Date.parse(row?.updated_at)
 if(!Number.isFinite(created)||!Number.isFinite(updated)||!Number.isFinite(now))return 'none'
 if(row.status==='deleting')return 'delete'
 if(row.status==='submitting'&&now-updated>=15*60000)return 'release_unknown'
 if(row.status==='generating'&&now-created>=75*60000)return 'expire'
 if(row.status==='generating'&&row.provider_id)return 'poll'
 if(row.status==='archiving'&&now-updated>=4*60000)return 'archive'
 return 'none'
}
