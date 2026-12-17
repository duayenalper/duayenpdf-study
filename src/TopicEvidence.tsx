import React from 'react';
import {Star} from 'lucide-react';
import {topicStages,type TopicAssessment} from './topicEvidence';

const missingLabels={key:'Anahtar sürümü doğrulanamadı',mark:'İlk işaret veya zamanı eksik',help:'Yardım kaydı eksik',answer:'Yanıt veya eminlik bilgisi eksik'} as const;

export function TopicEvidence({assessment}:{assessment?:TopicAssessment}){
 const levels=assessment?.completed??[];
 return <section className="topic-evidence" aria-label="Konu değerlendirmesi">
  <p>{assessment?.verifiedFamilies??0} doğrulanmış soru ailesi</p>
  {levels.length>0?<ol>{levels.map(({stage,day})=><li key={stage}>
   <Star size={16} aria-hidden="true"/> <span>{stage}. yıldız · {topicStages[stage-1].label}</span> <time dateTime={day}>{day.split('-').reverse().join('.')}</time>
  </li>)}</ol>:<p>Konu değerlendirmesi için yeterli doğrulanmış soru yok</p>}
  {assessment&&Object.keys(missingLabels).map(key=>{
   const reason=key as keyof typeof missingLabels,count=assessment.missing[reason];
   return count>0?<p key={key}><small>{missingLabels[reason]} · {count} soru ailesi</small></p>:null;
  })}
 </section>;
}
