import React,{useState} from 'react';
import type {Attempt} from './storage';
import {download} from './storage';
import type {CoachQuestion,TopicStats} from './insights';

export function CoachQuestionPanel({items,attempts,edit}:{items:CoachQuestion[];attempts:Attempt[];edit:(id:string,patch:Partial<Pick<CoachQuestion,'note'|'state'>>)=>void}){
 const [showResolved,setShowResolved]=useState(false);
 const open=items.filter(x=>x.state==='open'),resolved=items.filter(x=>x.state==='resolved');
 const visible=showResolved?resolved:open;
 const exportList=()=>{const text=['Koçuma sor — '+open.length+' soru',...open.map(x=>[x.subject+' / '+x.topic,x.bankTitle+' · '+x.number+'. soru',x.note?'Not: '+x.note:'', 'Soru kimliği: '+x.questionId].filter(Boolean).join('\n'))].join('\n\n');download(new Blob([text],{type:'text/plain;charset=utf-8'}),'kocuma-sor.txt')};
 return <section className="card insights-card"><h2>Koçuma sor</h2><p>Takıldığın soruları biriktir, not ekle ve koçunla görüştüğünde çözüldü olarak işaretle.</p><div className="plan-nav"><button aria-pressed={!showResolved} onClick={()=>setShowResolved(false)}>Bekleyen ({open.length})</button><button aria-pressed={showResolved} onClick={()=>setShowResolved(true)}>Çözülen ({resolved.length})</button></div>
 {!visible.length&&<p>{showResolved?'Henüz çözülen soru yok.':'Soru çözümünden veya öğrenme geçmişinden soru ekleyebilirsin.'}</p>}
 {visible.map(x=>{const a=attempts.find(a=>a.id===x.attemptId),q=a?.bank.questions.find(q=>q.id===x.questionId);return <article className="plan-task coach-question" key={x.questionId}><strong>{x.bankTitle} · {x.number}. soru</strong><p>{x.subject} — {x.topic}</p>{q?.images[0]&&<details><summary>Soru görseli</summary>{q.images.map((img,i)=><img className="preview" key={i} src={img} alt={x.number+'. soru bölümü '+(i+1)}/>)}</details>}<label>Soru notu<textarea maxLength={2000} value={x.note} onChange={e=>edit(x.questionId,{note:e.target.value})} placeholder="Koçuna ne sormak istiyorsun?"/></label><button onClick={()=>edit(x.questionId,{state:x.state==='open'?'resolved':'open'})}>{x.state==='open'?'Çözüldü':'Tekrar aç'}</button></article>})}
 {!!open.length&&<button onClick={exportList}>Koçuma sor listesini indir</button>}<small>Notların cihazında saklanır; haftalık rapora otomatik eklenmez.</small></section>
}
export function TopicPanel({stats}:{stats:TopicStats[]}){
 const [expanded,setExpanded]=useState(false);
 return <section className="card insights-card"><h2>Konu bazında zorlanma</h2><p>Her sorunun son tamamlanmış çözümü değerlendirilir. Anahtarsız sorular puana katılmaz.</p>{!stats.length?<p>İlk denemeni tamamladığında konu analizi burada görünecek.</p>:<>{(expanded?stats:stats.slice(0,5)).map(s=><article className="topic-stat" key={JSON.stringify([s.subject,s.topic])}><div className="topic-stat-heading"><strong>{s.subject} · {s.topic}</strong><b>{s.eligible?'%'+Math.round(100*s.struggling/s.eligible):'—'}</b></div>{s.eligible>0?<progress aria-label={s.subject+' '+s.topic+' zorlanma oranı'} max={s.eligible} value={s.struggling}/>:<small>Doğrulanabilir veri yok</small>}<p>{s.total} soru · {s.correct} doğru · {s.wrong} yanlış · {s.blank} boş · {s.missingKey} anahtarsız</p><small>{s.uncertainCorrect} kararsız/tahmin doğru · {s.confidentWrong} emin olup yanlış</small></article>)}{stats.length>5&&<button onClick={()=>setExpanded(!expanded)}>{expanded?'Daha az göster':'Tüm konuları göster'}</button>}</>}<details><summary>Zorlanma oranı nasıl hesaplanır?</summary><p>Yanlış, boş ve kararsız/tahminle doğru cevaplanan anahtarlı soru sayısı, tüm anahtarlı farklı sorulara bölünür. Aynı soru tekrarlandığında yalnız son tamamlanmış sonuç sayılır. Az sayıda soru kesin bir seviye ölçümü değildir.</p></details></section>
}
