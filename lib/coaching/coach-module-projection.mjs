// Release-owned, immutable projections of authored persona content. No user text or I/O.
const own=(o,k)=>Object.hasOwn(o,k)
const plain=v=>v!==null&&typeof v==='object'&&[Object.prototype,null].includes(Object.getPrototypeOf(v))
function invariant(condition,code){if(!condition)throw Error(code)}
function snapshot(v){
 if(v===null||typeof v==='string'||typeof v==='boolean'||(typeof v==='number'&&Number.isFinite(v)))return v
 if(Array.isArray(v))return Object.freeze(v.map(snapshot))
 invariant(plain(v),'COACH_MODULE_CONTENT_INVALID')
 return Object.freeze(Object.fromEntries(Object.entries(v).map(([k,x])=>[k,snapshot(x)])))
}
export function createCoachContentProjection(registry,definitions,fields){
 invariant(registry&&Array.isArray(registry.ids)&&typeof registry.project==='function','COACH_MODULE_REGISTRY_INVALID')
 invariant(Array.isArray(fields)&&fields.length>0&&fields.every(k=>typeof k==='string'&&k.length>0)&&new Set(fields).size===fields.length,'COACH_MODULE_CONTENT_FIELDS_INVALID')
 invariant(plain(definitions)&&Object.keys(definitions).length===registry.ids.length&&registry.ids.every(id=>own(definitions,id)),'COACH_MODULE_CONTENT_ROSTER_INVALID')
 const rows=new Map(registry.ids.map(id=>{
  const row=definitions[id]
  invariant(plain(row)&&Object.keys(row).length===fields.length&&fields.every(k=>own(row,k)&&row[k]!==undefined&&row[k]!==null),'COACH_MODULE_CONTENT_INCOMPLETE:'+id)
  return [id,snapshot(row)]
 }))
 const fieldSet=new Set(fields)
 return Object.freeze({
  get:id=>typeof id==='string'?rows.get(id)??null:null,
  project:field=>{invariant(fieldSet.has(field),'COACH_MODULE_CONTENT_FIELD_INVALID');return registry.project(({id})=>rows.get(id)[field])}
 })
}
