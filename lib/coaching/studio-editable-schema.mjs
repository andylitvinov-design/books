// The Studio draft has no authority over prices, coach identity or publication.
const closed=(properties,required=Object.keys(properties))=>({type:'object',additionalProperties:false,properties,required})
export const forbiddenStudioText={pattern:'[<>]|(?:[jJ][aA][vV][aA][sS][cC][rR][iI][pP][tT]|[dD][aA][tT][aA]|[fF][iI][lL][eE])\\s*:|://'}
const labels=maxLength=>closed(Object.fromEntries(['ru','en','es'].map(locale=>[locale,{
  type:'string',maxLength,minLength:1,pattern:'\\S',
  not:forbiddenStudioText
}])))
const id={type:'string',pattern:'^[a-z][a-z0-9_]{1,35}$'}
const field=closed({key:id,label:labels(160),question:labels(600)})
const stage=closed({id:{type:'string',enum:['situation','method','insight','support','integration']},label:labels(160),fields:{type:'array',minItems:1,maxItems:4,items:field}})
export const schema=closed({
 slug:id,edition:{type:'integer',minimum:1,maximum:999},published:{type:'boolean',const:false,readOnly:true},
 title:labels(160),description:labels(600),
 stages:{type:'array',minItems:5,maxItems:5,items:stage},
 interactions:{type:'array',minItems:1,maxItems:1,items:closed({kind:{type:'string',const:'tarot-selection-v1'},field:id})}
},['slug','edition','published','title','description','stages'])
