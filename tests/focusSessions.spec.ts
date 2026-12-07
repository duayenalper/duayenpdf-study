import {test,expect} from '@playwright/test';
import {focusMinutes,focusMsForDay,formatClock,groupFocusByDay,makeFocusSession,workSecondsForPreset} from '../src/focusSessions';

test('focus session helpers',()=>{
 expect(workSecondsForPreset('25/5',10)).toBe(1500);
 expect(workSecondsForPreset('50/10',10)).toBe(3000);
 expect(workSecondsForPreset('custom',3)).toBe(180);
 expect(formatClock(65)).toBe('1:05');
 expect(formatClock(3661)).toBe('1:01:01');
 expect(focusMinutes(60_000)).toBe(1);
 const session=makeFocusSession({
  label:'Matematik',mode:'free',startedAt:1,endedAt:61_000,milliseconds:60_000,
 });
 expect(session.day).toMatch(/^\d{4}-\d{2}-\d{2}$/);
 expect(focusMsForDay([session],session.day)).toBe(60_000);
 expect(focusMsForDay([session],'1999-01-01')).toBe(0);
 const newer={...session,id:'n',day:'2026-12-06',label:'Matematik',endedAt:Date.parse('2026-12-06T12:00:00')};
 const older={
  ...makeFocusSession({
   label:'Fizik',mode:'pomodoro',preset:'25/5',workMinutes:25,
   startedAt:1,endedAt:Date.parse('2026-12-05T12:00:00'),milliseconds:25*60_000,
  }),
  day:'2026-12-05',
 };
 const groups=groupFocusByDay([newer,older]);
 expect(groups.map(g=>g.day)).toEqual(['2026-12-06','2026-12-05']);
 expect(groups[0].items.map(s=>s.label)).toEqual(['Matematik']);
 expect(groups[1].totalMs).toBe(25*60_000);
});
