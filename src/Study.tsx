import React,{useEffect,useRef,useState} from 'react'
import {ArrowRight,ArrowUpRight,BookOpen,CalendarDays,ChevronRight,Check,CircleHelp,Clock3,FileText,Layers,LibraryBig,NotebookPen,Plus,RotateCcw,Search,X} from 'lucide-react'
import type {Attempt,Question} from './storage'
import {localDay,codeOf} from './learning'

export function Sheet({title,close,children}:{title:string;close:()=>void;children:React.ReactNode}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const d=ref.current!;d.showModal();return ()=>d.close()},[])
 return <dialog className="ds sheet" ref={ref} aria-label={title} onCancel={close} onClick={e=>{if(e.target===ref.current)close()}}>
 <div className="stack"><div className="between"><h2>{title}</h2><button aria-label="Kapat" onClick={close}><X/></button></div>{children}</div></dialog>
}
function Future({name}:{name:string}){
 const [open,set]=useState(false)
 return <><button onClick={()=>set(true)}>{name} <small>Yakında</small></button>{open&&<Sheet title={name} close={()=>set(false)}><p>Bu işlem sonraki sürümde açılacak. Kayıtların değişmedi.</p><button onClick={()=>set(false)}>Tamam</button></Sheet>}</>
}
const demo:[string,string[],number][]=[
 ['3x + 4 = 19 ise x kaçtır?',['3','4','5','6','7'],2],
 ['80’in %25’i kaçtır?',['15','20','25','30','35'],1],
 ['2, 5, 8, … dizisi üçer artıyor. Sıradaki sayı kaçtır?',['7','8','9','10','11'],4],
 ['Bir karenin çevresi 24 cm ise alanı kaç cm² olur?',['12','24','30','36','48'],3],
 ['İki sayının ortalaması 12. Biri 7 ise diğeri kaçtır?',['17','18','19','20','21'],0]
]
export function Mini({close}:{close:()=>void}){
 const [answers,set]=useState<number[]>([])
 const i=answers.length
 return <Sheet title="Matematik · Örnek test" close={close}><p>Bu alıştırma kişisel geçmişine eklenmez.</p><progress max={5} value={i}/>
 {i<5?<><small>Soru {i+1} / 5</small><h3>{demo[i][0]}</h3><div className="row">{demo[i][1].map((x,j)=><button key={j} onClick={()=>set([...answers,j])}>{'ABCDE'[j]} · {x}</button>)}</div></>:<><h3>{answers.filter((a,j)=>a===demo[j][2]).length} / 5 doğru</h3>{demo.map(([q,opts,k],j)=><div key={j}><b>{q}</b><p>Senin yanıtın {opts[answers[j]]} · Doğru yanıt {opts[k]}</p></div>)}<button onClick={()=>set([])}>Yeniden çöz</button></>}</Sheet>
}
export function Today({title,info,action,go,library,reviews,plan,count}:{title:string;info:string;action:string;go:()=>void;library:()=>void;reviews:()=>void;plan:()=>void;count:number}){
 return <div className="ds stack"><div className="hero"><div><small><NotebookPen/> {info}</small><h2>{title}</h2><button className="solid" onClick={go}>{action}<ArrowRight/></button></div>
 <svg viewBox="0 0 260 220" className="drawing" aria-hidden="true">
 <defs><pattern id="grid" width="13" height="13" patternUnits="userSpaceOnUse"><path d="M0 13V0H13" fill="none" stroke="#c9dcf7"/></pattern></defs>
 <circle cx="132" cy="114" r="98" fill="#c8ddff"/>
 <g transform="rotate(12 132 110)"><rect x="73" y="29" width="134" height="176" rx="9" fill="#19449f"/><rect x="65" y="23" width="134" height="176" rx="9" fill="#fff"/><path fill="url(#grid)" d="M78 30h116v164H78z"/>
 {Array.from({length:9},(_,i)=><path key={i} d={'M59 '+(42+i*17)+'h14'} stroke="#22478b" strokeWidth="5" strokeLinecap="round"/>)}
 <g stroke="#3163cc" fill="none" strokeWidth="3" strokeLinecap="round"><path d="M96 100l28-49 33 49Z" fill="#dfedff"/><path d="M124 52v48m-7-1v-7h7" strokeDasharray="4 4"/><path d="M97 122h64m-64 12h43m-43 12h53"/></g><path d="M108 167l8 7 18-20" stroke="#09a48e" strokeWidth="5" fill="none" strokeLinecap="round"/></g>
 <g transform="rotate(32 196 102)"><rect x="185" y="26" width="20" height="128" rx="5" fill="#ffb339"/><path d="M198 42h7v112h-7" fill="#e88120"/><path d="M185 154h20l-10 24Z" fill="#ffe2ab"/><path d="M191 168h8l-4 10Z" fill="#172942"/><path d="M185 42h20" stroke="#172942" strokeWidth="5"/></g>
 <path d="M30 49v24M18 61h24m180 94v18m-9-9h18" stroke="#4672d9" strokeWidth="4" strokeLinecap="round"/></svg></div>
 <div className="quick">{[[LibraryBig,'Kaynak ekle',library],[RotateCcw,'Tekrarlarım'+(count?' · '+count:''),reviews],[CalendarDays,'Planım',plan]].map(([Icon,label,onClick]:any)=><button key={label} onClick={onClick}><Icon/>{label}</button>)}</div></div>
}
export function Books({attempts,uploads,resume,mini,adding:add,setAdding:show}:{adding:boolean;setAdding:(x:boolean)=>void;attempts:Attempt[];uploads:React.ReactNode;resume:(a:Attempt)=>void;mini:()=>void}){
 const [query,set]=useState(''),[subject,filter]=useState(''),[book,choose]=useState<Attempt>()
 const all=attempts.filter((a,i)=>attempts.findIndex(b=>a.bank.id===b.bank.id)===i)
 const list=all.filter(a=>a.bank.title.toLocaleLowerCase('tr').includes(query.toLocaleLowerCase('tr'))&&(!subject||a.bank.questions.some(q=>q.section===subject)))
 return <><div className="ds between"><h1>Kitaplık</h1><button className="solid" onClick={()=>show(!add)}><Plus/>Kaynak ekle</button></div>
 {add&&uploads}
 <div className="ds stack"><div className="panel stack"><div className="row"><label className="search"><Search/><input type="search" placeholder="Kaynak ara" aria-label="Kaynak ara" value={query} onChange={e=>set(e.target.value)}/></label><select aria-label="Derse göre filtrele" value={subject} onChange={e=>filter(e.target.value)}><option value="">Tüm dersler</option>{[...new Set(all.flatMap(a=>a.bank.questions.map(q=>q.section)).filter(Boolean))].map(x=><option key={x}>{x}</option>)}</select></div>
 <h2>Çalıştığım kaynaklar</h2>
 {list.map(a=><button key={a.bank.id} className="item" onClick={()=>choose(a)}><BookOpen/><span>{a.bank.title}<small>{a.bank.questions.length} soru · {a.finished?'Tamamlandı':'Devam ediyor'}</small></span><ChevronRight/></button>)}
 {!list.length&&<p>{all.length?'Bu filtrelerle eşleşen kaynak yok.':'PDF veya soru paketiyle başladığın çalışmalar burada görünür.'}</p>}
 <div className="row"><a href="https://library.duayenalper.com/" target="_blank" rel="noreferrer"><LibraryBig/>PDF kitaplığını aç <ArrowUpRight/></a><Future name="Kartlarım"/></div></div>
 <h2>Kaynak keşfet</h2><div className="tiles"><button className="item" onClick={mini}><Layers/><span>Temel matematik<small>Duayen Study · 5 örnek soru</small></span><ChevronRight/></button><a className="item" href={import.meta.env.BASE_URL+'examples/metin.pdf'} target="_blank" rel="noreferrer"><FileText/><span>Örnek PDF<small>Tarayıcıda aç</small></span><ArrowUpRight/></a></div>
 {book&&<Sheet title={book.bank.title} close={()=>choose(undefined)}><p>{book.bank.questions.length} soru · {new Date(book.start).toLocaleDateString('tr')}</p><button className="solid" onClick={()=>resume(book)}>{book.finished?'Sonucu incele':'Devam et'}</button><div className="row">{['Kitapta aç','Test oluştur','Deneme oluştur','Notlar','Kaynağı düzenle','Arşivle'].map(x=><Future key={x} name={x}/>)}</div></Sheet>}</div></>
}
export const categories=['Yanlışlar','Boşlar','Emin olmadığım doğrular']
type Row={a:Attempt;q:Question;id:string;group:number;day:string;current:boolean}
export function records(attempts:Attempt[],archive:Record<string,string>){
 const rows:Row[]=[]
 for(const a of attempts)if(a.finished)for(const q of a.bank.questions){
  const choice=a.answers[q.id],code=codeOf(a,q)?.id
  const group=!choice?(code==='time'||code==='unknown'?1:-1):!q.answer?-1:choice!==q.answer?0:code==='guess'||code==='unsure'?2:-1
  if(group<0||archive[q.id]==='hidden')continue
  rows.push({a,q,id:a.id+'/'+q.id,day:localDay(new Date(a.finished)),group,current:!archive[q.id]&&a.reflections?.[q.id]?.understanding!=='understood'})
 }
 return rows.sort((x,y)=>y.a.finished!-x.a.finished!)
}
function meta({a,q}:Row){
 const s=Math.round((a.times[q.id]||0)/1000)
 return [a.answers[q.id]||'Boş',codeOf(a,q)?.label||'Eminlik belirtilmedi',Math.floor(s/60)+' dk '+s%60+' sn'].join(' · ')
}
function Dates({from,to,set}:{from:string;to:string;set:(v:[string,string])=>void}){
 const d=new Date(),day=(i:number)=>localDay(new Date(d.getFullYear(),d.getMonth(),d.getDate()+i)),m=-(d.getDay()+6)%7
 return <><div className="row">{[['Tüm tarihler','',''],['Bugün',day(0),day(0)],['Dün',day(-1),day(-1)],['Bu hafta',day(m),day(0)],['Geçen hafta',day(m-7),day(m-1)]].map(([s,a,b])=><button key={s} aria-pressed={a===from&&b===to} onClick={()=>set([a,b])}>{s}</button>)}</div>
 <div className="tiles"><label>Başlangıç<input type="date" value={from} onChange={e=>set([e.target.value,to])}/></label><label>Bitiş<input type="date" value={to} onChange={e=>set([from,e.target.value])}/></label></div>{from&&to&&from>to&&<p role="alert">Bitiş tarihi başlangıçtan önce olamaz.</p>}</>
}
type Pack={rows:Row[];scope:string;exact?:boolean}
export function Output({pack,close}:{pack:Pack;close:()=>void}){
 const [[from,to],set]=useState<[string,string]>(['',''])
 const [groups,change]=useState(pack.exact?[0,1,2]:[0]),[preview,show]=useState(false),[retry,toggle]=useState(false)
 const list=pack.rows.filter(r=>groups.includes(r.group)&&r.day>=from&&(!to||r.day<=to))
 return <Sheet title={preview?'PDF önizleme':'PDF hazırla'} close={close}><small>{pack.scope} · A4 dikey · Taslak</small>
 <div hidden={preview}><div className="stack"><Dates {...{from,to,set}}/>{categories.map((x,i)=><label key={i}><input type="checkbox" checked={groups.includes(i)} onChange={()=>change(groups.includes(i)?groups.filter(v=>v!==i):[...groups,i])}/> {x}</label>)}
 <div className="row"><button aria-pressed={!retry} onClick={()=>toggle(false)}>İnceleme</button><button aria-pressed={retry} onClick={()=>toggle(true)}>Yeniden çöz</button></div>
 <div className="row"><Future name="Çizimleri ekle"/><Future name="Notları ekle"/></div>
 <p>{list.length?list.length+' kayıt seçildi · '+list.filter(r=>r.current).length+' güncel':'Bu kapsamda soru yok. Tarih veya kategori seçimini değiştir.'}</p>
 <button className="solid" disabled={!list.length} onClick={()=>show(true)}>Önizle<ArrowRight/></button></div></div>
 {preview&&<><button onClick={()=>show(false)}>Seçime dön</button><p>Bu içerik önizlemesidir. Çıktı ve geçmişe taşıma henüz etkin değil.</p>{list.map((r,i)=><article key={r.id}><b>{i+1}. {r.a.bank.title} · Soru {r.q.sourceNumber||r.q.number}</b><small>{r.day} {!retry&&meta(r)}</small><Images q={r.q}/></article>)}<h3>Cevap anahtarı</h3>{list.map((r,i)=><p key={r.id}>{i+1}. {r.q.answer||'Anahtar yok'} {retry&&' · '+meta(r)}</p>)}<div className="row">{['Kaydet','Yazdır','Paylaş','Aldım, geçmişe taşı'].map(x=><Future name={x} key={x}/>)}</div></>}</Sheet>
}
function Images({q}:{q:Question}){return <>{q.images.length?q.images.map((src,i)=><img loading="lazy" key={i} src={src} alt={'Soru bölümü '+(i+1)}/>):<p>Soru görseli eksik</p>}</>}
export function Reviews({rows,output,repeat}:{rows:Row[];output:(p:Pack)=>void;repeat:(q:Question[])=>void}){
 const [history,h]=useState(false),[closed,c]=useState(true),[group,g]=useState(-1),[entry,view]=useState<Row>(),[source,s]=useState(''),[subject,t]=useState('')
 const [[from,to],set]=useState<[string,string]>(['',''])
 const [ids,select]=useState<string[]>([]),[choosing,choose]=useState(false)
 const base=rows.filter(r=>(history?(!closed||!r.current):r.current)&&r.day>=from&&(!to||r.day<=to)&&(!source||r.a.bank.title===source)&&(!subject||r.q.section===subject))
 const list=base.filter(r=>group===-1||r.group===group)
 const chosen=choosing?list.filter(r=>ids.includes(r.id)):list
 const unique=[...new Map(chosen.map(r=>[r.q.id,r.q])).values()]
 const reset=()=>{select([]);choose(false)}
 return <div className="ds stack panel"><div className="row"><button aria-pressed={!history} onClick={()=>{h(false);reset()}}>Güncel</button><button aria-pressed={history} onClick={()=>{h(true);reset()}}>Geçmiş</button></div>
 {history&&<div className="row"><button aria-pressed={closed} onClick={()=>{c(true);reset()}}>Kapananlar</button><button aria-pressed={!closed} onClick={()=>{c(false);reset()}}>Tüm dönem kayıtları</button><Future name="PDF paketleri"/></div>}
 <div className="row">{['Tümü',...categories].map((x,i)=><button key={x} aria-pressed={group===i-1} onClick={()=>{g(i-1);reset()}}>{x} · {i?base.filter(r=>r.group===i-1).length:base.length}</button>)}</div>
 <details><summary>Tarih, ders ve kaynak</summary><div className="stack"><Dates {...{from,to}} set={v=>{set(v);reset()}}/><div className="row"><select aria-label="Ders" value={subject} onChange={e=>{t(e.target.value);reset()}}><option value="">Tüm dersler</option>{[...new Set(rows.map(r=>r.q.section).filter(Boolean))].map(x=><option key={x}>{x}</option>)}</select><select aria-label="Kaynak" value={source} onChange={e=>{s(e.target.value);reset()}}><option value="">Tüm kaynaklar</option>{[...new Set(rows.map(r=>r.a.bank.title))].map(x=><option key={x}>{x}</option>)}</select></div></div></details>
 <div className="row"><button onClick={()=>choosing?reset():choose(true)}>{choosing?'Vazgeç':'Seç'}</button>{choosing&&<button onClick={()=>select(list.map(r=>r.id))}>Tümünü seç</button>}
 <button onClick={()=>output({rows:chosen,scope:choosing?'Seçilenler':history?'Geçmiş':'Güncel',exact:choosing||group!==-1})}><FileText/>PDF hazırla</button>
 <button className="solid" disabled={!unique.length} onClick={()=>repeat(unique)}>Tekrarı başlat · {unique.length}</button></div>
 {!list.length&&<p>{history?'Bu dönemde kayıt yok.':'Güncelde bu seçime uygun soru yok.'}</p>}
 {list.map(r=><button className="item" key={r.id} aria-pressed={choosing?ids.includes(r.id):undefined} onClick={()=>choosing?select(ids.includes(r.id)?ids.filter(x=>x!==r.id):[...ids,r.id]):view(r)}>{ids.includes(r.id)?<Check/>:<Clock3/>}<span>{r.a.bank.title} · Soru {r.q.sourceNumber||r.q.number}<small>{categories[r.group]} · {r.day} · {r.current?'Güncel':'Geçmiş'}</small><small>{meta(r)}</small></span><ChevronRight/></button>)}
 {entry&&<Sheet title="Soruyu incele" close={()=>view(undefined)}><b>{entry.a.bank.title} · {entry.day}</b><Images q={entry.q}/><p>İlk yanıt · {meta(entry)}<br/>Anahtar · {entry.q.answer||'Bulunamadı'}</p><h3>{['Nerede takıldın?','Neden boş bıraktın?','Bu cevabı açıklayabilir misin?'][entry.group]}</h3><select aria-label="Değerlendirme taslağı">{['Neden seç','Konu eksiği','Dikkat','İşlem','Yorum','Süre','Diğer'].map(x=><option key={x}>{x}</option>)}</select><textarea placeholder="Notun (taslak, kaydedilmez)"/><div className="row"><button className="solid" onClick={()=>repeat([entry.q])}>Yeniden çöz</button><Future name={entry.current?'Anladım':'Güncele geri al'}/><Future name="Kitapta aç"/><button onClick={()=>view(undefined)}>Kapat ve dön</button></div></Sheet>}</div>
}
export function SolveActions({library,mini}:{library:()=>void;mini:()=>void}){
 return <div className="ds row"><button onClick={library}><LibraryBig/>Kitaplıktan seç</button><button onClick={mini}><Layers/>Örnek test</button><a href="https://solve.duayenalper.com/" target="_blank" rel="noreferrer"><CircleHelp/>Çözüm iste<ArrowUpRight/></a><Future name="Fotoğraftan sor"/></div>
}
