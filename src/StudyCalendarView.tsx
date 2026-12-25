import React,{useId,useState} from 'react';
import {Check,ChevronLeft,ChevronRight} from 'lucide-react';
import {calendarDate,goalAt,shiftCalendarDay,studyCalendar,weekDays,weekStart,weeklyProgressText,weeklyStreak,type WeeklyGoal} from './studyCalendar';
import {localDay} from './learning';
import './studyCalendar.css';

const quickDays=[3,5,6];
const dayOptions=Array.from({length:7},(_,i)=>i+1);
const weekdayLabels=['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'];
const weekdayFormat=new Intl.DateTimeFormat('tr-TR',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const dateLabel=(day:string)=>weekdayFormat.format(calendarDate(day));

export function WeeklyGoalControl({goal,day,busy,save}:{goal:WeeklyGoal|undefined;day:string;busy:boolean;save:(days:number|null)=>void}){
 const id=useId();
 const week=weekStart(day);
 const next=shiftCalendarDay(week,7);
 const current=goalAt(goal,week);
 const upcoming=goal?.changes.find(change=>change.week>week);
 const selected=goalAt(goal,next);
 return <section className="weekly-goal" aria-labelledby={id}>
  <h2 id={id}>Haftalık soru çalışma hedefi</h2>
  <p role="status">{current===null?'Bu hafta hedefin yok.':`Bu haftaki hedefin ${current} gün.`}
   {upcoming&&` ${dateLabel(upcoming.week)} haftasından itibaren ${upcoming.days===null?'hedef yok':upcoming.days+' gün'}.`}
  </p>
  <div className="weekly-goal-options" role="group" aria-label="Hızlı haftalık hedef seçimi">
   {quickDays.map(days=><button type="button" key={days} disabled={busy} aria-pressed={selected===days} onClick={()=>save(days)}>{days} gün</button>)}
   <label>Haftalık hedef gün sayısı <select disabled={busy} value={selected??''} onChange={e=>save(Number(e.target.value))}>
    <option value="" disabled>Seç</option>
    {dayOptions.map(days=><option key={days} value={days}>{days} gün</option>)}
   </select></label>
  </div>
  {selected!==null&&<button type="button" disabled={busy} onClick={()=>save(null)}>Haftalık hedefi kaldır</button>}
 </section>;
}

function monthAnchor(day:string){
 return day.slice(0,8)+'01';
}

function shiftMonth(day:string,offset:number){
 const date=calendarDate(monthAnchor(day));
 date.setMonth(date.getMonth()+offset);
 return localDay(date);
}

type CalendarProps={
 day:string;
 goal:WeeklyGoal|undefined;
 data:ReturnType<typeof studyCalendar>;
 controls:React.ReactNode;
 renderDay:(selected:string)=>React.ReactNode;
};

export function StudyCalendar({day,goal,data,controls,renderDay}:CalendarProps){
 const id=useId();
 const [monthly,setMonthly]=useState(false);
 const [month,setMonth]=useState<string>();
 const [selected,select]=useState<string>();
 const currentMonth=monthAnchor(day);
 const shownMonth=month&&month<currentMonth?month:currentMonth;
 const days=monthly?Array.from({length:calendarDate(shiftCalendarDay(shiftMonth(shownMonth,1),-1)).getDate()},(_,i)=>shiftCalendarDay(shownMonth,i)):weekDays(day);
 const firstColumn=monthly?(calendarDate(shownMonth).getDay()+6)%7+1:1;
 const streak=weeklyStreak(data.studied,goal,day);
 return <section className="g-panel study-calendar" aria-labelledby={id}>
  <h2 id={id}>Soru çalışma takvimi</h2>
  <p>{weeklyProgressText(data.studied,goal,day)}</p>
  {streak>0&&<p>{streak===1?'Bir haftalık hedefini tamamladın.':`${streak} hafta üst üste hedefini tutturdun.`}</p>}
  <div className="calendar-options" role="group" aria-label="Takvim görünümü">
   <button type="button" aria-pressed={!monthly} onClick={()=>setMonthly(false)}>Hafta</button>
   <button type="button" aria-pressed={monthly} onClick={()=>setMonthly(true)}>Ay</button>
  </div>
  {monthly&&<div className="calendar-month">
   <button type="button" aria-label="Önceki ay" onClick={()=>setMonth(shiftMonth(shownMonth,-1))}><ChevronLeft aria-hidden/></button>
   <strong aria-live="polite">{calendarDate(shownMonth).toLocaleDateString('tr-TR',{month:'long',year:'numeric'})}</strong>
   <button type="button" aria-label="Sonraki ay" disabled={shownMonth===currentMonth} onClick={()=>setMonth(shiftMonth(shownMonth,1))}><ChevronRight aria-hidden/></button>
  </div>}
  <div className="calendar-grid">
   {weekdayLabels.map(label=><span key={label} aria-hidden="true">{label}</span>)}
   {days.map((date,i)=>{
    const studied=data.studied.has(date)&&date<=day;
    const status=date>day?'Gelecek gün':studied?'Soru çözüldü':'Soru çalışması yok';
    return <button type="button" key={date} style={i===0?{gridColumnStart:firstColumn}:undefined}
     aria-label={dateLabel(date)+' · '+status} aria-current={date===day?'date':undefined}
     aria-pressed={selected===date} disabled={date>day} onClick={()=>select(date===selected?undefined:date)}>
     <span>{Number(date.slice(8))}</span>{studied&&<Check aria-hidden/>}
    </button>;
   })}
  </div>
  {selected&&days.includes(selected)&&selected<=day&&<section className="calendar-day" aria-label={dateLabel(selected)}>
   <h3>{dateLabel(selected)}</h3>
   {renderDay(selected)}
  </section>}
  {data.undated&&<small>Bitiş günü bilinmeyen eski çalışmalar takvim dışında.</small>}
  {controls}
 </section>;
}
