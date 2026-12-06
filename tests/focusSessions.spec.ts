import {test,expect} from '@playwright/test';
import {focusMsForDay,formatClock,makeFocusSession,workSecondsForPreset} from '../src/focusSessions';

test('focus session helpers',()=>{
 expect(workSecondsForPreset('25/5',10)).toBe(1500);
 expect(workSecondsForPreset('50/10',10)).toBe(3000);
 expect(workSecondsForPreset('custom',3)).toBe(180);
 expect(formatClock(65)).toBe('1:05');
 expect(formatClock(3661)).toBe('1:01:01');
 const session=makeFocusSession({
  label:'Matematik',mode:'free',startedAt:1,endedAt:61_000,milliseconds:60_000,
 });
 expect(session.day).toMatch(/^\d{4}-\d{2}-\d{2}$/);
 expect(focusMsForDay([session],session.day)).toBe(60_000);
 expect(focusMsForDay([session],'1999-01-01')).toBe(0);
});
