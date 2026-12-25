import {test,expect} from '@playwright/test'
import {readFileSync,readdirSync} from 'node:fs'
import {enterStudent} from './helpers'

test('yirmi beş fasikülün kimlikleri, kaynak sırası ve cevapları eksiksiz',()=>{
 const root=new URL('../src/course/books/',import.meta.url)
 const ids=readdirSync(root).filter(n=>/^F\d\d$/.test(n))
 expect(ids).toEqual(expect.arrayContaining(['F01','F02','F03','F04','F05','F06','F07','F08','F09','F10','F11','F12','F13','F14','F15','F16','F17','F18','F19','F20','F21','F22','F23','F24','F25']))
 const read=(book:string,file:string)=>JSON.parse(readFileSync(new URL(book+'/'+file,root),'utf8'))
 for(const id of ids){
  const meta=read(id,'meta.json'),files=readdirSync(new URL(id+'/',root))
  const chapters=files.filter(f=>f.startsWith('chapter-')).sort().map(f=>read(id,f))
  const tests=files.filter(f=>f.startsWith('test-')).sort().map(f=>read(id,f))
  const lessons=chapters.flatMap(c=>c.lessons),qs=lessons.flatMap(l=>l.qs).concat(tests.flatMap(t=>t.qs))
  expect(lessons).toHaveLength(meta.expected.lessons)
  expect(qs.map(q=>q.num)).toEqual(Array.from({length:meta.expected.practice+meta.expected.test_items},(_,i)=>i+1))
  expect(new Set(qs.map(q=>q.id)).size).toBe(qs.length)
  expect(qs.every(q=>q.hint&&q.solution&&q.answer)).toBeTruthy()
  expect(meta.formulas.length).toBeGreaterThan(0)
 }
})
const open=async(page:any)=>{
 await page.locator('.tk-grid').getByRole('button',{name:'Matematik'}).click()
 await page.getByRole('button',{name:'TYT Matematik',exact:true}).click()
 await expect(page.getByRole('heading',{name:'Matematik fasikülleri'})).toBeVisible()
}
test('F01–F25, formüller, kalem ve test sonucu çevrimdışı çalışır',async({page,context})=>{
 test.setTimeout(300000)
 await page.addInitScript(()=>localStorage.setItem('duayen-study-track','yks'))
 await enterStudent(page)
 await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
 await context.setOffline(true)
 await open(page)
 for(const title of ['Sayılar ve Temel Kavramlar','Bölme ve Bölünebilme','Rasyonel Sayılar','Denklemler ve Eşitsizlikler','Mutlak Değer','Üslü ve Köklü İfadeler','Özdeşlikler ve Çarpanlara Ayırma','Oran ve Orantı','Problemler','Veri ve İstatistik','Mantık','Kümeler','Fonksiyonlar','Polinomlar','İkinci Dereceden Denklemler','Sayma ve Olasılık','Açılar ve Üçgenler','Üçgenlerde Eşlik ve Benzerlik','Üçgenin Yardımcı Elemanları','Dik Üçgen ve Trigonometri','Üçgende Alan','Çokgenler ve Dörtgenler','Çember ve Daire','Analitik Geometri ve Geometrik Dönüşümler','Katı Cisimler ve Ölçme']){
  await page.getByRole('button',{name:new RegExp(title)}).click()
  await expect(page.getByRole('heading',{name:title,exact:true})).toBeVisible()
  await page.getByRole('button',{name:/0\. Formüller/}).click()
  await expect(page.getByRole('heading',{name:'0. Formüller ve yöntemler'})).toBeVisible()
  await page.getByRole('button',{name:'Konu yolu'}).click()
  await page.getByRole('button',{name:'Fasiküller'}).click()
 }
 await page.getByRole('button',{name:/Sayılar ve Temel Kavramlar/}).click()
 await page.getByRole('button',{name:/Başlamadan önce/}).click()
 await expect(page.getByRole('button',{name:'Kalem'})).toHaveAttribute('aria-pressed','true')
 const ink=page.getByLabel('Çizim alanı')
 await expect(ink).toBeVisible()
 const rect=(await ink.boundingBox())!
 await page.mouse.move(rect.x+15,rect.y+rect.height-75);await page.mouse.down();await page.mouse.move(rect.x+70,rect.y+rect.height-15,{steps:8});await page.mouse.up()
 await expect(ink.locator('polyline')).toHaveCount(1)
 await page.getByRole('button',{name:'Denemeden çık, ilerlemeyi kaydet'}).click()
 await page.getByRole('button',{name:/Test 1 ·/}).click()
 await expect(page.getByRole('button',{name:'Çözümü gör'})).toHaveCount(0)
 await page.getByRole('radio',{name:'B',exact:true}).click()
 for(let i=0;i<12;i++)await page.getByRole('button',{name:'Sonraki →',exact:true}).click()
 await page.getByRole('button',{name:'Sonuçları gör',exact:true}).click()
 await expect(page.getByRole('heading',{name:'Deneme özeti'})).toBeVisible()
 await expect(page.locator('.paper-report .scores [data-grade="Boş"]')).toHaveText('11Boş')
})
test('YKS dışındaki hedeflerde TYT dersi gösterilmez',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('duayen-study-track','lgs'))
 await enterStudent(page)
 await expect(page.locator('.study-day')).toBeVisible()
 await expect(page.locator('.tk-shelf')).toHaveCount(0)
})
test('dar YKS ekranında kitap ve örnek ilk ekranda kalır',async({page})=>{
 await page.setViewportSize({width:320,height:640})
 await page.addInitScript(()=>localStorage.setItem('duayen-study-track','yks'))
 await enterStudent(page)
 const actions=page.getByRole('button',{name:/^(Kitabını ekle|Örnek soruları dene)$/})
 await expect(actions).toHaveCount(2)
 await expect(page.getByRole('region',{name:'Dersler',exact:true})).toBeVisible()
 const navigation=page.getByRole('navigation',{name:'Öğrenci menüsü'})
 const navTop=(await navigation.boundingBox())!.y
 for(const action of await actions.all()){
  const box=(await action.boundingBox())!
  expect(box.y).toBeGreaterThanOrEqual(0)
  expect(box.y+box.height).toBeLessThanOrEqual(navTop)
 }
})

test('F10 gerçek grafik veri sözleşmesi',()=>{
 const root=new URL('../src/course/books/F10/',import.meta.url)
 const data=readdirSync(root).filter(f=>f.startsWith('chapter-')||f.startsWith('test-')).map(f=>JSON.parse(readFileSync(new URL(f,root),'utf8')))
 const visuals=data.flatMap(c=>[c.summary?.visual,...(c.lessons??[]).flatMap(l=>l.qs.map(q=>q.visual)),...(c.qs??[]).map(q=>q.visual)]).filter(v=>v?.startsWith('VIS:STAT:'))
 expect(visuals).toHaveLength(26)
 expect(new Set(visuals.map(v=>v.split(':')[2]))).toEqual(new Set(['bar','hist','line','pie']))
 for(const v of visuals){const [,,kind,,raw]=v.split(':');const values=raw.split(',').map(p=>Number(p.split('=')[1]));expect(values.every(n=>n>0)).toBeTruthy();if(kind==='pie')expect(values.reduce((a,b)=>a+b,0)).toBe(360)}
})

test('F12 Venn bölgeleri kaynak verisi ile tutarlı',()=>{
 const root=new URL('../src/course/books/F12/',import.meta.url)
 const chapters=readdirSync(root).filter(f=>f.startsWith('chapter-')).map(f=>JSON.parse(readFileSync(new URL(f,root),'utf8')))
 const examples=chapters.flatMap(c=>c.lessons.flatMap((l:any)=>l.qs)).filter(q=>q.visual?.startsWith('VIS:VENN'))
 expect(examples).toHaveLength(10)
 expect(chapters.filter(c=>c.summary.visual.startsWith('VIS:VENN'))).toHaveLength(7)
 for(const q of examples){
  const parts=q.visual.split(':'),values=parts.slice(2).map(Number)
  expect(values.length).toBe(parts[1]==='VENN3'?8:4)
  expect(values.every(v=>Number.isInteger(v)&&v>=0)).toBeTruthy()
  const stem=q.stem
  if(parts[1]==='VENN3'){
   const result=stem.includes('yalnız A ve B')?values[3]:stem.includes('tam bir')?values[1]+values[2]+values[4]:values.reduce((a,b)=>a+b,0)
   expect(q.answer).toBe(String(result))
  }else{
   const [l,i,r,o]=values
   const result=stem.includes('yalnız B')?r:stem.includes('yalnız birinde')?l+r:stem.includes('hiçbirinde')?o:stem.includes('en az birinde')?l+i+r:i
   expect(q.answer).toBe(String(result))
  }
 }
})

test('F13 fonksiyon grafikleri kaynak noktalarıyla uyumlu',()=>{
 const root=new URL('../src/course/books/F13/',import.meta.url)
 const data=readdirSync(root).filter(f=>f.startsWith('chapter-')||f.startsWith('test-')).map(f=>JSON.parse(readFileSync(new URL(f,root),'utf8')))
 const visuals=data.flatMap(c=>[c.summary?.visual,...(c.lessons??[]).flatMap(l=>l.qs.map(q=>q.visual)),...(c.qs??[]).map(q=>q.visual)]).filter(v=>v?.startsWith('VIS:FUNC:'))
 expect(visuals).toHaveLength(16)
 for(const v of visuals){const pts=v.split(':')[2].split(';').map(p=>p.split(',').map(Number));expect(pts.length).toBeGreaterThanOrEqual(2);expect(pts.every((p,i)=>p.length===2&&p.every(Number.isInteger)&&(i===0||p[0]>pts[i-1][0]))).toBeTruthy()}
})

test('F14 polinom kapsamı, bölüm ve kalan',()=>{
 const root=new URL('../src/course/books/F14/',import.meta.url)
 const chapters=readdirSync(root).filter(f=>f.startsWith('chapter-')).map(f=>JSON.parse(readFileSync(new URL(f,root),'utf8')))
 expect(chapters).toHaveLength(15)
 expect(chapters.every(c=>c.summary.visual.startsWith('T:')&&c.lessons.length===2)).toBeTruthy()
 const titles=chapters.flatMap(c=>c.lessons.map(l=>l.title))
 expect(titles).toEqual(expect.arrayContaining(['Uzun bölme algoritması','Kökten katsayı belirleme','İki noktadan kalan çıkarma']))
})

test('F15 ikinci derece denklemler kapsamı',()=>{
 const root=new URL('../src/course/books/F15/',import.meta.url)
 const chapters=readdirSync(root).filter(f=>f.startsWith('chapter-')).map(f=>JSON.parse(readFileSync(new URL(f,root),'utf8')))
 expect(chapters).toHaveLength(15)
 expect(chapters.every(c=>c.summary.visual.startsWith('T:')&&c.lessons.length===2)).toBeTruthy()
 const titles=chapters.flatMap(c=>c.lessons.map(l=>l.title))
 expect(titles).toEqual(expect.arrayContaining(['Diskriminant hesabı','Negatif diskriminanttan kökler','Kökler toplamı','Verilen köklerden denklem kurma']))
})

test('F16 sayma ve olasılık kapsamı',()=>{
 const root=new URL('../src/course/books/F16/',import.meta.url)
 const chapters=readdirSync(root).filter(f=>f.startsWith('chapter-')).map(f=>JSON.parse(readFileSync(new URL(f,root),'utf8')))
 expect(chapters).toHaveLength(15)
 expect(chapters.every(c=>c.summary.visual.startsWith('T:')&&c.lessons.length===2)).toBeTruthy()
 const titles=chapters.flatMap(c=>c.lessons.map(l=>l.title))
 expect(titles).toEqual(expect.arrayContaining(['Toplama ilkesi','Faktöriyel hesabı','Kombinasyon hesabı','Koşullu olasılık','Geri koymadan çekim','Kombinasyonla olasılık']))
})

test('F17–F25 geometrik şekiller ve PDF bağlantıları',()=>{
 const root=new URL('../src/course/books/',import.meta.url)
 for(let i=17;i<=25;i++){
  const dir=new URL('F'+i+'/',root),meta=JSON.parse(readFileSync(new URL('meta.json',dir),'utf8'))
  expect(Object.keys(meta.pdfs)).toHaveLength(3)
  const chapters=readdirSync(dir).filter(f=>f.startsWith('chapter-')).map(f=>JSON.parse(readFileSync(new URL(f,dir),'utf8')))
  expect(chapters).toHaveLength(15)
  expect(chapters.every(c=>c.summary.visual.startsWith('VIS:GEO:')&&c.lessons.length===2)).toBeTruthy()
 }
})
