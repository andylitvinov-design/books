'use client'
import DiscoveryGoldenFrame from './discovery-golden-frame'
import {v16NavigationTarget} from '@/lib/app/personality-v16-lesson-navigation.mjs'

// The server-owned V16 course controller supplies the same revision-bound navigation model
// for the lesson introduction, questions and results. Do not derive a second client curriculum.
export default function PersonalityV16LessonFrame({locale,title,navigation,onNavigate,children,footer,runner=false,stepKey=null,onExit,exitLabel,exitDisabled=false}){
 const select=stage=>{
  const target=v16NavigationTarget(navigation,stage)
  if(target)onNavigate?.(target)
 }
 return <DiscoveryGoldenFrame locale={locale} title={title} stage={navigation.stage} stageLabels={navigation.labels} completed={navigation.completed} namedSteps compactCourse runner={runner} onStageSelect={!runner&&onNavigate?select:undefined} selectableStages={runner?[]:navigation.selectableStages} stepKey={stepKey??navigation.revision+':'+navigation.lessonId+':'+navigation.stage} onExit={onExit} exitLabel={exitLabel} exitDisabled={exitDisabled} footer={footer}>{children}</DiscoveryGoldenFrame>
}
