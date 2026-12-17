import React,{useMemo,useState} from 'react';
import {calendarDate,validDay,weekStart,type WeeklyGoal,type studyCalendar} from './studyCalendar';
import {weeklyReport} from './weeklyReport';

type Report=ReturnType<typeof weeklyReport>;
type Props={calendar:ReturnType<typeof studyCalendar>;goal:WeeklyGoal|undefined;now:number;day:string;next:{label:string;go:()=>void}};
const dateLabel=new Intl.DateTimeFormat('tr-TR',{day:'numeric',month:'short',year:'numeric'});
const percent=new Intl.NumberFormat('tr-TR',{style:'percent',maximumFractionDigits:1});
const decimal=new Intl.NumberFormat('tr-TR',{maximumFractionDigits:1});
const formatDay=(day:string)=>dateLabel.format(calendarDate(day));

function Accuracy({metrics}:{metrics:Report['selectedMetrics']}){
 if(!metrics.keyed)return <p>Yanıt doğruluğu · Veri yok</p>;
 return <details className="week-accuracy">
  <summary>Yanıt doğruluğu · <strong>{percent.format(metrics.correct/metrics.keyed)}</strong></summary>
  <p>{metrics.correct} doğru / {metrics.keyed} anahtarlı yanıt</p>
 </details>;
}

function Period({range}:{range:Report['selected']}){
 return <p className="week-range">{formatDay(range.week)} – {formatDay(range.lastDay)}{range.clock?' · '+range.clock+' dahil':''}</p>;
}

function observation(report:Report){
 const {selectedMetrics:m,previousMetrics:p}=report;
 if(report.recovered)return `Bu dönemde ${report.recovered} eski yanlışı ilk işarette doğru çözdün.`;
 if(report.comparison==='comparable'){
  const delta=Math.round((m.correct/m.keyed-p.correct/p.keyed)*1000)/10;
  if(delta===0)return 'İki dönemin yanıt doğruluğu arasındaki fark 0,1 yüzde puandan az.';
  return `Yanıt doğruluğu bu dönemde ${decimal.format(Math.abs(delta))} yüzde puan ${delta>0?'daha yüksek':'daha düşük'}.`;
 }
 if(m.marked>m.unique)return `Bu dönemde ${m.marked-m.unique} yanıt, daha önce yanıtladığın sorulardaydı.`;
 return m.marked?'Bu dönemde işaretlediğin her yanıt farklı bir sorudaydı.':'Bu dönemde kayıtlı işaretli yanıt yok.';
}

function WeeklyReportBody({calendar,goal,now,day,next}:Props){
 const [selected,setSelected]=useState<string>();
 const thisWeek=weekStart(day),week=selected&&selected<=thisWeek?selected:thisWeek;
 // The report displays minutes. Include the current displayed minute so a
 // just-finished attempt appears as soon as its transaction completes.
 const minute=Math.floor(now/60000)*60000+59999;
 const report=useMemo(()=>weeklyReport(calendar,goal,week,minute),[calendar,goal,week,minute]);
 const {selectedMetrics:m}=report;
 return <div className="week-report-body">
  <label>Hafta seç <input type="date" value={week} max={day} onChange={event=>{
   const value=event.target.value;
   if(validDay(value)&&value<=day)setSelected(weekStart(value));
  }}/></label>
  <Period range={report.selected}/>
  <dl className="week-measures">
   <div><dt>Soru çalışılan gün</dt><dd>{m.days}{m.target!==null?` / ${m.target} hedef`:''}</dd></div>
   <div><dt>İşaretli yanıt</dt><dd>{m.marked}</dd></div>
   <div><dt>Farklı yanıtlanmış soru</dt><dd>{m.unique}</dd></div>
   <div><dt>Açık boş</dt><dd>{m.blank}</dd></div>
   <div><dt>Anahtarsız yanıt</dt><dd>{m.unkeyed}</dd></div>
   <div><dt>Şüpheli doğru</dt><dd>{m.uncertain}</dd></div>
   <div><dt>Emin doğru</dt><dd>{m.sure}</dd></div>
   <div><dt>Gecikmeli tekrarda doğru</dt><dd>{report.delayed}</dd></div>
  </dl>
  <Accuracy metrics={m}/>
  <section className="week-compare" aria-label="Önceki hafta karşılaştırması">
   <h3>Önceki hafta</h3><Period range={report.previous}/>
   {report.comparison==='time'?<p>Aynı saat aralığı doğrulanamadı.</p>:<>
    <Accuracy metrics={report.previousMetrics}/>
    {report.comparison==='sample'&&<small>Değişim yorumu için iki dönemde de en az 10 anahtarlı yanıt gerekir.</small>}
    {report.comparison==='scope'&&<small>Farklı soru kapsamı veya çalışma türü nedeniyle oran değişimi yorumlanmadı.</small>}
   </>}
  </section>
  <section className="week-records" aria-label="Kişisel rekorlar">
   <h3>Bu döneme kadarki kişisel rekorlar</h3>
   <dl className="week-measures">
    <div><dt>En uzun hedefli hafta dizisi</dt><dd>{report.bestStreak} hafta</dd></div>
    <div><dt>Bir haftada en çok çalışılan gün</dt><dd>{report.bestDays} gün</dd></div>
   </dl>
  </section>
  {report.undated&&<small>Bitiş günü kaydedilmemiş eski çalışmalar dönem sayımının dışında.</small>}
  <p className="week-observation">{observation(report)}</p>
  <button type="button" className="week-next" onClick={next.go}>{next.label}</button>
 </div>;
}

export function WeeklyReport({open,setOpen,...props}:Props&{open:boolean;setOpen:(open:boolean)=>void}){
 return <details className="g-panel week-report" open={open} onToggle={event=>setOpen(event.currentTarget.open)}>
  <summary>Kişisel haftalık rapor</summary>
  {open&&<WeeklyReportBody {...props}/>}
 </details>;
}
