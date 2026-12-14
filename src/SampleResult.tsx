import React,{useMemo,useState} from 'react'
import {ResultSheet,Reviews,type Row} from './Study'
import {Selection} from './ExamRequestPanel'
import {dailyBreakdown,dailyQuestions,latestQuestions,records,reviewGroup,codeOf} from './learning'
import {buildReviewSchedule,dueReviews} from './spacedRepetition'
import type {Attempt,Question} from './storage'
export {sampleBank,accessibleQuestion} from './sampleMath'

type Props={
 active:Attempt;previous:Attempt[];day:string
 open:(index:number)=>void;retry:(questions:Question[])=>void
 edit:React.ComponentProps<typeof Reviews>['edit']
 restart:()=>void;book:()=>void;home:()=>void
}
export function SampleResult({active,previous,day,open,retry,edit,restart,book,home}:Props){
 const [notes,setNotes]=useState(false)
 const [pdf,output]=useState<Row[]>()
 const attempts=useMemo(()=>[active,...previous],[active,previous])
 const rows=useMemo(()=>records(attempts,{}),[attempts])
 const due=dailyQuestions(dueReviews(latestQuestions(attempts),{},buildReviewSchedule(attempts),day),{})
 const qs=active.bank.questions
 const uncertain=qs.filter(q=>reviewGroup(active,q)===2).length
 const missed=qs.some(q=>[0,1].includes(reviewGroup(active,q)))
 const sure=qs.filter(q=>reviewGroup(active,q)===0&&codeOf(active,q)?.id==='sure').length
 const complete=qs.every(q=>active.answers[q.id])
 const next=<section className="card stack">
  <h2>Şimdi kendi kitabınla çalış</h2>
  <p>PDF’ni ekle, sorularını çöz ve tekrarlarını kendi çalışma geçmişinden oluştur.</p>
  <button className="solid" onClick={book}>Kitabımı ekle</button>
  <button onClick={home}>Bugüne dön</button>
 </section>
 return <div className="ds stack sample-results">
 {notes?<><div className="between"><h1>Örnek Defterim</h1><button onClick={()=>setNotes(false)}>Özete dön</button></div>
 <p>Buradaki işlemler yalnızca örnek çalışmaya aittir.</p>
 <Reviews sample attempts={attempts} rows={rows} edit={edit} repeat={retry}
  output={p=>output(p.rows)} checkLearning={list=>retry(list.map(r=>r.q))}
  coach={async()=>false} asked={()=>false} tools={null}
  request={<details className="extra"><summary>Özel deneme iste</summary><p>Kendi kitabında zorlandığın soruları seçerek sana özel bir deneme hazırlanmasını isteyebilirsin. Örnek çalışmadan talep gönderilmez.</p></details>}/>
 {pdf&&<Selection sample rows={pdf} day={day} attempts={attempts} close={()=>output(undefined)}/>}
 {!!due.length&&<section className="card stack"><h2>Günün Beşi</h2><strong>{dailyBreakdown(due)}</strong>
 <p>Tekrar zamanı gelen soruların burada karşına çıkar.</p>
 <button className="solid" onClick={()=>retry(due.map(e=>e.q))}>Tekrarı dene</button></section>}
 </>:<ResultSheet a={active} open={open} retry={retry} actions={<button onClick={restart}>Yeniden dene</button>}
 sample={<div className="stack">
 {!!uncertain&&<p>{uncertain} doğru cevabından emin değildin. Bu soruları da tekrar çalışabilirsin.</p>}
 {!!sure&&<p>{sure} soruyu emin olarak yanlış cevapladın.</p>}
 {missed?<p>Zorlandığın sorular Defterim’de bir araya gelir.</p>:!uncertain&&<p>{complete?'Bu çalışmada tekrar gerektiren bir sorun bulunmuyor.':'Yanıtsız sorular boş veya yanlış sayılmaz.'}</p>}
 {!!rows.length&&<button className="solid" onClick={()=>setNotes(true)}>Defterimi gör</button>}
 </div>}/>}
 {next}
 </div>
}
