import React from 'react';
import {focusMinutes,formatClock,groupFocusByDay,type FocusSession} from './focusSessions';

type Props={sessions:FocusSession[];day:string};

function dayHeading(day:string,today:string){
 if(day===today)return 'Bugün';
 const [y,m,d]=day.split('-').map(Number);
 if(!y||!m||!d)return day;
 return new Date(y,m-1,d).toLocaleDateString('tr-TR',{weekday:'short',day:'numeric',month:'short'});
}

/** Saved focus sessions grouped by day — what the student logged and for how long. */
export function FocusHistory({sessions,day}:Props){
 const groups=groupFocusByDay(sessions).slice(0,21);
 return (
  <section className="focus-history" aria-label="Çalışma kayıtları">
   <h2>Çalışma kayıtların</h2>
   <p>Kronometreyi durdurup kaydedince etiket ve süre burada görünür.</p>
   {!groups.length&&<p className="focus-history-empty">Henüz kayıt yok. Sayaç çalışıyor; bitince “Durdur ve kaydet” ile ne çalıştığını seç.</p>}
   {groups.map(g=>(
    <div className="focus-history-day" key={g.day}>
     <header>
      <strong>{dayHeading(g.day,day)}</strong>
      <span className="tabular-nums">{focusMinutes(g.totalMs)} dk · {formatClock(Math.floor(g.totalMs/1000))}</span>
     </header>
     <ul>
      {g.items.map(s=>(
       <li key={s.id}>
        <span className="focus-history-label">{s.label}</span>
        <span className="focus-history-meta tabular-nums">
         {s.mode==='pomodoro'?'Pomodoro':'Kronometre'} · {focusMinutes(s.milliseconds)} dk
        </span>
       </li>
      ))}
     </ul>
    </div>
   ))}
  </section>
 );
}
