import {test,expect} from '@playwright/test';
import {enterStudent} from './helpers';

test('M3E light tokens use cobalt primary and tonal surfaces',async({page})=>{
 await enterStudent(page);
 const tokens=await page.evaluate(()=>{
  const s=getComputedStyle(document.documentElement);
  return {
   brand:s.getPropertyValue('--brand').trim(),
   bg:s.getPropertyValue('--bg').trim(),
   surface:s.getPropertyValue('--surface-container').trim()||s.getPropertyValue('--surface').trim(),
   line:s.getPropertyValue('--line').trim(),
   radius:s.getPropertyValue('--radius').trim(),
   secondary:s.getPropertyValue('--secondary').trim(),
  };
 });
 expect(tokens.brand.toLowerCase()).toBe('#1d4ed8');
 expect(tokens.bg.toLowerCase()).toBe('#f8fafc');
 expect(tokens.surface.toLowerCase()).toBe('#ffffff');
 expect(tokens.line.toLowerCase()).toBe('#e2e8f0');
 expect(tokens.radius).toBe('20px');
 expect(tokens.secondary.toLowerCase()).toBe('#0d9488');
 const card=page.locator('.card').first();
 await expect(card).toBeVisible();
 const border=await card.evaluate(el=>getComputedStyle(el).borderTopColor);
 expect(border).toMatch(/226|e2e8f0|rgb\(226,\s*232,\s*240\)/i);
});
