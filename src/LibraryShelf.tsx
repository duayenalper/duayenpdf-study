import React,{useState} from 'react'
import {ArrowRight,BookOpen,Camera,ChevronDown,ChevronLeft,ChevronRight,LibraryBig,Plus,Search,ArrowUpRight} from 'lucide-react'
import {Sheet,Future} from './Study'
import type {Attempt} from './storage'

type Book={id:string;title:string;subject:string;kind:string;pages?:string[];a?:Attempt}
const samples:Book[]=[
 ['Matematik','TYT Matematik','Soru bankası','2x + 6 = 14 ise x kaçtır?|2|3|4|5|6|C','12 ÷ 3 + 5 işleminin sonucu kaçtır?|9|8|7|6|5|A'],
 ['Matematik','Fonksiyonlar','Konu anlatımı','f(x) = 2x + 1 ise f(3) kaçtır?|1|3|5|7|9|D','g(x) = x + 4 ise g(2) kaçtır?|2|6|7|9|10|B'],
 ['Geometri','Geometri','Konu özetli banka','Bir üçgenin iç açılarının toplamı kaç derecedir?|90|180|270|360|45|B','Bir kenarı 5 cm olan karenin alanı kaç cm² olur?|5|10|15|20|25|E'],
 ['Fizik','AYT Fizik','Konu anlatımı','Kuvvetin SI birimi hangisidir?|Newton|Volt|Watt|Joule|Amper|A','Ortalama hızı bulmak için hangi büyüklükler gerekir?|Kütle ve ivme|Yer değiştirme ve zaman|Akım ve gerilim|İş ve enerji|Isı ve zaman|B'],
 ['Türkçe','Paragraf','Soru bankası','“Günler kısaldı. Ağaçlar sarardı. Sonbahar geldi.” Paragrafın konusu nedir?|Tatil|Mevsim değişimi|Saatler|Okul|Spor|B','“Yalnızca metinde yazılanları seç.” cümlesinde sınırlama bildiren söz hangisidir?|Yalnızca|Metinde|Yazılanları|Seç|Hiçbiri|A'],
 ['Biyoloji','Biyoloji','Konu anlatımı','Hangisi bir organeldir?|Doku|Organ|Ribozom|Protein|Enzim|C','Kalıtım birimi hangisidir?|Gen|Doku|Protein|Lipit|Organ|A'],
 ['Kimya','TYT Kimya','Konu özetli banka','Suyun kimyasal formülü hangisidir?|O₂|CO₂|H₂|H₂O|NaCl|D','Hangisi soy gazdır?|Helyum|Demir|Karbon|Azot|Klor|A']
].map(([subject,title,kind,...pages],i)=>({subject,title,kind,pages,id:'sample'+i}))
const colors=['#204cb2','#007064','#774ba1','#9d4d25','#277249','#a13f60']
const actions=['Oku','Test','Deneme']
function BookView({book,initial,close,resume}:{book:Book;initial:string;close:()=>void;resume:(a:Attempt)=>void}){
 const {pages=[],a}=book
 const [mode,set]=useState(initial),[page,go]=useState(0),[answers,mark]=useState<string[]>([]),[done,finish]=useState(false)
 const test=mode==='Test',show=done||test&&answers[page]
 const item=pages[page]?.split('|')
 const choose=(m:string)=>{set(m);go(0);mark([]);finish(false)}
 return <Sheet title={book.title} close={close}>
 <small>{book.subject} · {book.kind} · {a?a.bank.questions.length+' soru':'Örnek · Geçici çalışma'}</small>
 {a?<><button className="solid" onClick={()=>resume(a)}>{a.finished?'Sonucu incele':'Devam et'}<ArrowRight/></button>
 <div className="row"><Future name="Özgün PDF’yi bağla"/><Future name="Notlar ve kartlar"/><Future name="Düzenle"/><Future name="Arşivle"/></div>
 <p>Bu oturumun soru görselleri Study’de. Özgün dosyalar ve kalem araçları ayrı PDF kitaplığında.</p>
 <a href="https://library.duayenalper.com/" target="_blank" rel="noreferrer">PDF kitaplığını aç<ArrowUpRight/></a></>:
 <><div className="row">{actions.map(x=><button key={x} aria-pressed={x===mode} onClick={()=>choose(x)}>{x}</button>)}</div>
 {!mode?<p>Testte yanıtını hemen, denemede çalışmanın sonunda kontrol et.</p>:done?<><h3>{answers.filter((x,i)=>x===pages[i].split('|')[6]).length} / {pages.length} doğru</h3>
 {pages.map((x,i)=><article key={i}>{x.split('|')[0]}<small>Yanıtın {answers[i]||'—'} · Anahtar {x.split('|')[6]}</small></article>)}<button onClick={()=>choose(mode)}>Yeniden çöz</button></>:
 <><div className="between"><b>{mode==='Oku'?'Sayfa':'Soru'} {page+1} / {pages.length}</b><small>{mode==='Deneme'?'Sonuç en sonda':book.subject}</small></div>
 <article className="folio"><h3>{item[0]}</h3>{item.slice(1,6).map((x,i)=>{const l='ABCDE'[i];return mode==='Oku'?<p key={l}>{l}) {x}</p>:<button key={l} disabled={!!show} aria-pressed={answers[page]===l} onClick={()=>mark(Object.assign([...answers],{[page]:l}))}>{l} · {x}</button>})}</article>
 {show&&<b>{answers[page]===item[6]?'Doğru':'Tekrar düşün'} · Cevap {item[6]}</b>}
 <div className="between"><button aria-label="Önceki sayfa" disabled={!page} onClick={()=>go(page-1)}><ChevronLeft/></button>
 {page<pages.length-1?<button className="solid" onClick={()=>go(page+1)}>İleri <ChevronRight/></button>:mode!=='Oku'?<button className="solid" onClick={()=>finish(true)}>Sonuçları gör</button>:<button onClick={()=>choose('Test')}>Teste geç</button>}</div></>}
 <a href="https://library.duayenalper.com/#demo" target="_blank" rel="noreferrer">Kalemli PDF demosunu aç<ArrowUpRight/></a></>}
 </Sheet>
}
export function Books({attempts,uploads,resume,adding,setAdding,demo,toggle}:{attempts:Attempt[];uploads:React.ReactNode;resume:(a:Attempt)=>void;adding:boolean;setAdding:(x:boolean)=>void;demo:boolean;toggle:(x:boolean)=>void}){
 const [query,search]=useState(''),[subject,filter]=useState(''),[kind,select]=useState(''),[view,open]=useState<{book:Book;mode:string}>()
 const seen=new Set<string>()
 const personal:Book[]=attempts.filter(a=>!a.dailyDay&&a.bank.title!=='Tekrarlarım'&&!seen.has(a.bank.id)&&seen.add(a.bank.id)).map(a=>({a,id:a.bank.id,title:a.bank.title,subject:a.bank.questions[0]?.section||'Diğer',kind:'Soru bankası'}))
 const books=demo?samples:personal
 const list=books.filter(b=>(!subject||subject===b.subject)&&(!kind||kind===b.kind)&&[b.title,b.subject,b.kind].join(' ').toLocaleLowerCase('tr').includes(query.trim().toLocaleLowerCase('tr')))
 const subjects=[...new Set(list.map(b=>b.subject))]
 function change(next:boolean){search('');filter('');select('');toggle(next);setAdding(false)}
 return <><div className="ds between"><h1>Kitaplık</h1><button className="solid" aria-expanded={adding} onClick={()=>{if(demo)change(false);setAdding(!adding)}}><Plus/>Kaynak ekle</button></div>
 {adding&&<>{uploads}<div className="ds row"><Camera/><Future name="Tek soru tara"/></div></>}
 <section className="ds stack shelf">
 <div className="row"><button aria-pressed={!demo} onClick={()=>change(false)}>Kitaplarım</button><button aria-pressed={demo} onClick={()=>change(true)}>Örnek kitaplar</button></div>
 {!books.length?<div className="panel stack"><LibraryBig/><h2>İlk kaynağını seç</h2><p>PDF veya ZIP ile başlattığın çalışmalar derslerine göre burada toplanır.</p><div className="row"><button className="solid" onClick={()=>change(true)}>7 örnek kitabı gör <ArrowRight/></button></div></div>:<>
 {demo?<small>Örnek kitaplar · Yanıtlar kişisel geçmişine eklenmez.</small>:<button className="item" onClick={()=>resume(books[0].a!)}><BookOpen/><span><small>Son çalışma</small>{books[0].title}</span><ArrowRight/></button>}
 <div className="filters"><label className="search"><Search/><input value={query} onChange={e=>search(e.target.value)} type="search" aria-label="Kaynak ara" placeholder="Kitap veya ders ara"/></label>
 <select aria-label="Ders" value={subject} onChange={e=>filter(e.target.value)}><option value="">Tüm dersler</option>{[...new Set(books.map(b=>b.subject))].map(x=><option key={x}>{x}</option>)}</select>
 <select aria-label="Kitap türü" value={kind} onChange={e=>select(e.target.value)}><option value="">Tüm türler</option>{[...new Set(books.map(b=>b.kind))].map(x=><option key={x}>{x}</option>)}</select></div>
 <small>{subjects.length} ders · {list.length} kaynak</small>
 {!list.length&&<button onClick={()=>change(demo)}>Filtreleri temizle</button>}
 <div className="shelves">{subjects.map(s=><details key={s} open><summary><i style={{background:colors[[...new Set(books.map(b=>b.subject))].indexOf(s)%6]}}/>{s}<small>{list.filter(b=>b.subject===s).length}</small><ChevronDown/></summary>
 {list.filter(b=>b.subject===s).map(b=>{const a=b.a,verb=a?a.finished?'İncele':'Devam':b.kind==='Konu anlatımı'?'Çalış':b.kind==='Soru bankası'?'Çöz':'Seç'
 return <div className="bookrow" key={b.id}><div className="cover" style={{background:colors[[...new Set(books.map(b=>b.subject))].indexOf(s)%6]}}>{s.slice(0,2).toLocaleUpperCase('tr')}<BookOpen/></div>
 <button onClick={()=>open({book:b,mode:'Oku'})}>{b.title}<small>{b.kind} · {a?Object.values(a.answers).filter(Boolean).length+' / '+a.bank.questions.length+' soru':'2 sayfa'}</small></button>
 <button aria-label={b.title+' · '+verb} onClick={()=>a?resume(a):open({book:b,mode:verb==='Seç'?'':verb==='Çöz'?'Test':'Oku'})}>{verb}</button></div>})}</details>)}</div></>}
 <div className="row"><a href="https://library.duayenalper.com/" target="_blank" rel="noreferrer">PDF okuyucu ve notlar<ArrowUpRight/></a><a href="https://library.duayenalper.com/#demo" target="_blank" rel="noreferrer">Library demosu<ArrowUpRight/></a></div>
 {view&&<BookView book={view.book} initial={view.mode} close={()=>open(undefined)} resume={resume}/>}</section></>
}
