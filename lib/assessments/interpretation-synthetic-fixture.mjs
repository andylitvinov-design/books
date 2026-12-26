// Build-time/export and test-only score-space witness. Do not use to infer
// actual responses from a saved result or reconstruct client data.
export function syntheticInterpretationPoint(definition,baseline,key,value,scoreAssessment) {
  if (definition.key === 'cdc-hrqol-4' && definition.scoringKey === 'configured' &&
      definition.scoringVersion === 'v1' && definition.resultVersion === 'v1') {
    const answers=Object.fromEntries(definition.questions.map(q=>[q.id,q.min??definition.answerScale.min]))
    switch(key){
      case 'function.hrqol4.general_health': answers['hrqol4.01']=value;break
      case 'symptoms.hrqol4.physically_unhealthy_days': answers['hrqol4.02']=value;break
      case 'symptoms.hrqol4.mentally_unhealthy_days': answers['hrqol4.03']=value;break
      case 'function.hrqol4.activity_limitation_days':
        answers['hrqol4.04']=value;answers['hrqol4.02']=value>0?1:0;break
      case 'symptoms.hrqol4.unhealthy_days_index': answers['hrqol4.02']=value;break
      case 'resources.hrqol4.healthy_days_index': answers['hrqol4.02']=30-value;break
      default: throw Error('Unknown CDC HRQOL-4 score dimension')
    }
    const result=scoreAssessment(definition,answers)
    const dimension=result.dimensions.find(d=>d.key===key)
    if(dimension?.value!==value)throw Error('Unattainable CDC HRQOL-4 score point')
    return {result,dimension}
  }
  const dimension={...baseline.dimensions.find(d=>d.key===key),value}
  return {dimension,result:{...baseline,dimensions:baseline.dimensions.map(d=>d.key===key?dimension:d)}}
}
