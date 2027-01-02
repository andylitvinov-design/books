// Private owner-only Dots intake. Called exclusively inside routerTx,
// after signed webhook + verified numeric owner pairing. No transport calls.
const TABLE='app_private.telegram_owner_router_drafts';
const REF=/^HH-DOT-[A-F0-9]{32}$/;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// Explicit queue-only admission, not a Gmail delivery flag. Metadata only;
 // avoid querying the new column or bothering the database while disabled.
export async function ownerDotQueueReady(env,query){
 if(env?.HH_OWNER_TELEGRAM_DOTS_QUEUE_ONLY!=='true')return false;
 try{
  const {rows}=await query(`SELECT EXISTS (
   SELECT 1 FROM pg_catalog.pg_class c
   WHERE c.oid=to_regclass($1) AND c.relrowsecurity AND c.relforcerowsecurity
   AND EXISTS(SELECT 1 FROM pg_catalog.pg_attribute a WHERE a.attrelid=c.oid
    AND a.attname='dot_reference' AND a.atttypid='text'::regtype AND NOT a.attisdropped)
   AND (SELECT count(*) FROM pg_catalog.pg_constraint g WHERE g.conrelid=c.oid
    AND g.convalidated AND g.conname IN ('owner_router_dot_reference_unique','owner_router_dot_queue_shape'))=2
  ) AS ready`,[TABLE]);
  return rows[0]?.ready===true;
 }catch{return false;}
}

export async function queueOwnerDotTask(db,{draftId,updateId,practitionerId},{createTask,randomUUID}){
 if(!UUID.test(draftId)||!UUID.test(practitionerId)||!Number.isSafeInteger(updateId)||updateId<0)
  throw Error('INVALID_DOT_INTAKE');
 const row=(await db.query(
  'SELECT id,kind,status,chosen_target,task_id,dot_reference,payload_ciphertext,expires_at<=now() AS expired FROM '+TABLE+
  ' WHERE id=$1 AND practitioner_id=$2 FOR UPDATE',[draftId,practitionerId])).rows[0];
 if(!row)return {status:'missing'};
 if(row.status==='queued'&&row.chosen_target==='dots'&&REF.test(row.dot_reference||''))
  return {status:'queued',reference:row.dot_reference,duplicate:true,kind:row.kind};
 if(row.status!=='pending')return {status:row.status};
 if(row.expired){
  await db.query("UPDATE "+TABLE+" SET status='expired',payload_ciphertext=NULL,settled_at=now() WHERE id=$1 AND practitioner_id=$2",[draftId,practitionerId]);
  return {status:'expired'};
 }
 if(!row.payload_ciphertext||!['text','voice'].includes(row.kind))return {status:'missing'};
 const reference='HH-DOT-'+randomUUID().replaceAll('-','').toUpperCase();
 if(!REF.test(reference))throw Error('INVALID_DOT_REFERENCE');
 // Existing private task store; the task has only an opaque public-safe
 // correlation reference. Original text/voice metadata remains encrypted
 // in the router row until an authorized future delivery is confirmed.
 const created=await createTask(db,{title:'Dots · '+reference,
  description:'Зарегистрированное поручение Dots. Ожидается подключение email; исходное сообщение хранится в защищённой очереди.',
  kind:'product_spec',projectId:null,sourceRef:null,priority:65,autoAllowed:false},draftId);
 if(created.status!=='created'||!UUID.test(created.task?.id||''))throw Error('DOT_TASK_NOT_SAVED');
 const written=await db.query("UPDATE "+TABLE+
  " SET status='queued',chosen_target='dots',claimed_update_id=$3,task_id=$4,dot_reference=$5,settled_at=now()"+
  " WHERE id=$1 AND practitioner_id=$2 AND status='pending' RETURNING dot_reference",
  [draftId,practitionerId,updateId,created.task.id,reference]);
 if(written.rows[0]?.dot_reference!==reference)throw Error('DOT_QUEUE_NOT_SAVED');
 return {status:'queued',reference,kind:row.kind,duplicate:false};
}

export async function readOwnerDotTasks(db,practitionerId,{includeExecution=false}={}){
 if(!UUID.test(practitionerId))throw Error('INVALID_DOT_OWNER');
 const rows=(await db.query(
  "SELECT d.dot_reference,d.kind,d.created_at,d.task_id IS NOT NULL AS task_linked,"+
  "COALESCE(p.pr_number,w.pr_number) AS pr_number,w.stage,w.last_checked_at"+
  (includeExecution?",d.dot_private_admitted_at IS NOT NULL AS private_admitted,d.dot_started_at IS NOT NULL AS started,d.dot_start_notice":"")+
  " FROM "+TABLE+" d"+
  " LEFT JOIN LATERAL (SELECT pr_number FROM app_private.cc_pm_pr_links WHERE task_id=d.task_id ORDER BY linked_at DESC LIMIT 1) p ON true"+
  " LEFT JOIN app_private.cc_pr_watch w ON w.task_id=d.task_id AND (p.pr_number IS NULL OR w.pr_number=p.pr_number)"+
  " WHERE d.practitioner_id=$1 AND d.chosen_target='dots' AND d.status='queued'"+
  " ORDER BY d.created_at DESC,d.id DESC LIMIT 10",[practitionerId])).rows;
 const count=(await db.query("SELECT count(*)::int AS total FROM "+TABLE+
  " WHERE practitioner_id=$1 AND chosen_target='dots' AND status='queued'",[practitionerId])).rows[0];
 return {total:Number(count?.total)||0,rows};
}

const CONTROL_URL='https://github.com/andylitvinov-design/books/issues/6799';
export function formatOwnerDotReceipt(result){
 if(result.status==='queued'&&REF.test(result.reference||''))return [
  result.duplicate?'✅ Это поручение уже зарегистрировано.':'✅ Поручение зарегистрировано для Dots.',
  'Номер: '+result.reference,
  'Статус: ожидает подключения email. Dots ещё не получил поручение.',
  result.kind==='voice'?'Голосовое сохранено без распознавания.':'',
  'Проверить очередь: /dots_status',
  'Контроль PR → Merge → LIVE: '+CONTROL_URL
 ].filter(Boolean).join('\n');
 if(result.status==='expired')return 'Срок выбора истёк. Отправьте поручение заново.';
 if(result.status==='missing')return 'Поручение не найдено. Отправьте сообщение заново.';
 return 'Поручение уже обрабатывается или выбрано другое направление. Повторной задачи не будет.';
}

const STAGES=Object.freeze({unknown:'PR: проверка не подтверждена',in_progress:'PR: открыт',
 ci_running:'PR: CI выполняется',needs_fix:'PR: нужны исправления',
 ready_for_merge:'PR: ожидает защищённого merge',closed_without_merge:'PR: закрыт без merge',
 merged_control:'PR: merge control-plane; LIVE не применим к этому PR',
 merged_waiting_live:'PR: merge подтверждён; LIVE ожидается',
 on_live_unverified:'PR: код на production; функциональный LIVE не подтверждён'});
export function formatOwnerDotStatus(snapshot){
 const lines=['Dots · очередь поручений','Зарегистрировано: '+snapshot.total];
 for(const row of snapshot.rows){
  if(!REF.test(row.dot_reference||''))continue;
  const n=Number(row.pr_number);
  const stage=row.last_checked_at?(STAGES[row.stage]||'PR: проверка не подтверждена'):'PR привязан; проверка ожидается';
  const detail=!row.task_linked?'Требуется восстановить связь с задачей':
   Number.isSafeInteger(n)&&n>0&&n<=99999999?'#'+n+' · '+stage:'PR не привязан; email не подключён';
  const execution=row.started===true
   ?'Взято в работу'+(['unknown','posting'].includes(row.dot_start_notice)?' · доставка уведомления не подтверждена':'')
   :row.private_admitted===true?'Ожидает начала работы':null;
  lines.push(row.dot_reference+'\n'+(execution?execution+'\n':'')+
   (execution&&!(Number.isSafeInteger(n)&&n>0)?'PR не привязан':detail));
 }
 if(snapshot.total>snapshot.rows.length)lines.push('Показаны последние '+snapshot.rows.length+' поручений.');
 lines.push('Независимый контроль и подтверждённые результаты: '+CONTROL_URL);
 return lines.join('\n\n');
}
