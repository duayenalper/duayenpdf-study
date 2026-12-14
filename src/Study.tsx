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
export function Future({name}:{name:string}){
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
 const [paper,preview]=useState(false)
 const mistakes=demo.map(([q,opts,k],j)=>({q,opts,k,j})).filter(({k,j})=>answers[j]!==k)
 const i=answers.length
 return <Sheet title="Matematik · Örnek test" close={close}><p>Bu alıştırma kişisel geçmişine eklenmez.</p><progress max={5} value={i}/>
 {i<5?<><small>Soru {i+1} / 5</small><h3>{demo[i][0]}</h3><div className="row">{demo[i][1].map((x,j)=><button key={j} onClick={()=>set([...answers,j])}>{'ABCDE'[j]} · {x}</button>)}</div></>:<><h3>{answers.filter((a,j)=>a===demo[j][2]).length} / 5 doğru</h3>{demo.map(([q,opts,k],j)=><div key={j}><b>{q}</b><p>Senin yanıtın {opts[answers[j]]} · Doğru yanıt {opts[k]}</p></div>)}{mistakes.length>0&&<><button className="solid" onClick={()=>preview(true)}>Yanlışlarım · PDF önizle</button>{paper&&<Sheet title="Örnek çıktı" close={()=>preview(false)}><small>Geçici örnek · A4 inceleme</small>{mistakes.map(({q,j,opts})=><article key={j}>{j+1}. {q}<p>{opts.join('　')}</p><small>Yanıtın {opts[answers[j]]}</small></article>)}<h3>Cevap anahtarı</h3>{mistakes.map(({j,opts,k})=><p key={j}>{j+1}. {opts[k]}</p>)}</Sheet>}</>}<button onClick={()=>set([])}>Yeniden çöz</button></>}</Sheet>
}
export function Today({title,info,action,go,library,reviews,plan,count}:{title:string;info:string;action:string;go:()=>void;library:()=>void;reviews:()=>void;plan:()=>void;count:number}){
 return <div className="ds stack"><div className="hero"><div><small><NotebookPen/> {info}</small><h2>{title}</h2><button className="solid" aria-label={action==='Devam et'?title+' · '+info+' · Devam et':undefined} onClick={go}>{action}<ArrowRight/></button></div>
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
export const categories=['Yanlışlar','Boşlar','Emin olmadığım doğrular']
export type Row={a:Attempt;q:Question;id:string;group:number;day:string;current:boolean}
export function explicitBlank(a:Attempt,q:Question){
 const code=codeOf(a,q)?.id
 return !a.answers[q.id]&&(code==='time'||code==='unknown'||(code!=='skip'&&a.answers[q.id]===''))
}
export function unanswered(a:Attempt,q:Question){
 if(explicitBlank(a,q))return 'Boş'
 if(codeOf(a,q)?.id==='skip')return 'Atlandı'
 return a.activity?.[q.id]||a.times[q.id]?'Yanıtlanmadı':'Kayıt yok'
}
export function records(attempts:Attempt[],archive:Record<string,string>){
 const rows:Row[]=[]
 const latest=new Set<string>()
 const closed=new Set<string>()
 for(const a of attempts.filter(x=>x.finished).sort((a,b)=>b.finished!-a.finished!||b.id.localeCompare(a.id)))for(const q of a.bank.questions){
  const id=q.id
  if(!a.answers[id]||latest.has(id))continue
  latest.add(id)
  if(a.answers[id]===q.answer&&codeOf(a,q)?.id==='sure')closed.add(id)
 }
 for(const a of attempts)if(a.finished)for(const q of a.bank.questions){
  const choice=a.answers[q.id],code=codeOf(a,q)?.id
  const group=!choice?(explicitBlank(a,q)?1:-1):!q.answer?-1:choice!==q.answer?0:code==='guess'||code==='unsure'?2:-1
  if(group<0||archive[q.id]==='hidden')continue
  rows.push({a,q,id:a.id+'/'+q.id,day:localDay(new Date(a.finished)),group,current:!closed.has(q.id)&&!archive[q.id]&&a.reflections?.[q.id]?.understanding!=='understood'})
 }
 return rows.sort((x,y)=>y.a.finished!-x.a.finished!)
}
function meta({a,q}:Row){
 const s=Math.round((a.times[q.id]||0)/1000)
 const reason=a.reflections?.[q.id]?.reason
 return [a.answers[q.id]||'Boş',codeOf(a,q)?.label||'Eminlik belirtilmedi',Math.floor(s/60)+' dk '+s%60+' sn',...(reason?[{concept:'Bilgi',attention:'Dikkat',calculation:'İşlem',interpretation:'Yorum',time:'Süre',other:'Diğer'}[reason]]:[])].join(' · ')
}
export function Dates({from,to,set}:{from:string;to:string;set:(v:[string,string])=>void}){
 const d=new Date(),day=(i:number)=>localDay(new Date(d.getFullYear(),d.getMonth(),d.getDate()+i)),m=-(d.getDay()+6)%7
 return <><div className="row">{[['Tüm tarihler','',''],['Bugün',day(0),day(0)],['Dün',day(-1),day(-1)],['Bu hafta',day(m),day(0)],['Geçen hafta',day(m-7),day(m-1)]].map(([s,a,b])=><button key={s} aria-pressed={a===from&&b===to} onClick={()=>set([a,b])}>{s}</button>)}</div>
 <div className="tiles"><label>Başlangıç<input type="date" value={from} onChange={e=>set([e.target.value,to])}/></label><label>Bitiş<input type="date" value={to} onChange={e=>set([from,e.target.value])}/></label></div>{from&&to&&from>to&&<p role="alert">Bitiş tarihi başlangıçtan önce olamaz.</p>}</>
}
export type Pack={rows:Row[];scope:string;exact?:boolean}
export function Output({pack,close}:{pack:Pack;close:()=>void}){
 const [[from,to],set]=useState<[string,string]>(['',''])
 const pref=pdfPrefs();const [groups,change]=useState(pack.exact?[0,1,2]:pref.groups),[preview,show]=useState(false),[retry,toggle]=useState(pref.retry)
 const list=pack.rows.filter(r=>groups.includes(r.group)&&r.day>=from&&(!to||r.day<=to))
 return <Sheet title={preview?'PDF önizleme':'PDF hazırla'} close={close}><small>{pack.scope} · A4 dikey · Taslak</small>
 <div hidden={preview}><div className="stack"><Dates {...{from,to,set}}/>{categories.map((x,i)=><label key={i}><input type="checkbox" checked={groups.includes(i)} onChange={()=>change(groups.includes(i)?groups.filter(v=>v!==i):[...groups,i])}/> {x}</label>)}
 <div className="row"><button aria-pressed={!retry} onClick={()=>toggle(false)}>İnceleme</button><button aria-pressed={retry} onClick={()=>toggle(true)}>Yeniden çöz</button></div>
 <div className="row"><Future name="Çizimleri ekle"/><Future name="Notları ekle"/></div>
 <p>{list.length?list.length+' kayıt seçildi · '+list.filter(r=>r.current).length+' güncel':'Bu kapsamda soru yok. Tarih veya kategori seçimini değiştir.'}</p>
 <button className="solid" disabled={!list.length} onClick={()=>show(true)}>Önizle<ArrowRight/></button></div></div>
 {preview&&<><button onClick={()=>show(false)}>Seçime dön</button><p>Bu içerik önizlemesidir. Çıktı ve geçmişe taşıma henüz etkin değil.</p>{list.map((r,i)=><article key={r.id}><b>{i+1}. {r.a.bank.title} · Soru {r.q.sourceNumber||r.q.number}</b><small>{r.day} {!retry&&meta(r)}</small><Images q={r.q}/></article>)}<h3>Cevap anahtarı</h3>{list.map((r,i)=><p key={r.id}>{i+1}. {r.q.answer||'Anahtar yok'} {retry&&' · '+meta(r)}</p>)}<div className="row">{['Kaydet','Yazdır','Paylaş'].map(x=><Future name={x} key={x}/>)}</div></>}</Sheet>
}
function Images({q}:{q:Question}){return <>{q.images.length?q.images.map((src,i)=><img loading="lazy" key={i} src={src} alt={'Soru bölümü '+(i+1)}/>):<p>Soru görseli eksik</p>}</>}
export type Scope={from:string;to:string;source:string;subject:string}
export function Reviews({rows,output,repeat,initial,scope}:{scope?:Scope;initial?:string;rows:Row[];output:(p:Pack)=>void;repeat:(q:Question[])=>void}){
 const [history,h]=useState(initial==='history'),[closed,c]=useState(false),[group,g]=useState(-1),[entry,view]=useState<Row>(),[source,s]=useState(scope?.source||''),[subject,t]=useState(scope?.subject||'')
 const [[from,to],set]=useState<[string,string]>([scope?.from||'',scope?.to||''])
 const [ids,select]=useState<string[]>([]),[choosing,choose]=useState(false)
 const [sure,trap]=useState(initial==='sure')
 const base=rows.filter(r=>(!sure||r.group===0&&codeOf(r.a,r.q)?.id==='sure')&&(history?(!closed||!r.current):r.current)&&r.day>=from&&(!to||r.day<=to)&&(!source||r.a.bank.title===source)&&(!subject||r.q.section===subject))
 const list=base.filter(r=>group===-1||r.group===group)
 const chosen=choosing?list.filter(r=>ids.includes(r.id)):list
 const unique=[...new Map(chosen.map(r=>[r.q.id,r.q])).values()]
 const reset=()=>{select([]);choose(false)}
 return <div className="ds stack panel"><div className="row"><button aria-pressed={!history} onClick={()=>{h(false);reset()}}>Güncel</button><button aria-pressed={history} onClick={()=>{h(true);reset()}}>Geçmiş</button><button aria-pressed={sure} onClick={()=>{trap(!sure);reset()}}>Emin olup yanıldıklarım</button></div>
 {history&&<div className="row"><button aria-pressed={closed} onClick={()=>{c(true);reset()}}>Kapananlar</button><button aria-pressed={!closed} onClick={()=>{c(false);reset()}}>Tüm dönem kayıtları</button><Future name="PDF paketleri"/></div>}
 <div className="row">{['Tümü',...categories].map((x,i)=><button key={x} aria-pressed={group===i-1} onClick={()=>{g(i-1);reset()}}>{x} · {i?base.filter(r=>r.group===i-1).length:base.length}</button>)}</div>
 <details><summary>{[from,to,subject,source].filter(Boolean).join(' · ')||'Tarih, ders ve kaynak'}</summary><div className="stack"><Dates {...{from,to}} set={v=>{set(v);reset()}}/><div className="row"><select aria-label="Ders" value={subject} onChange={e=>{t(e.target.value);reset()}}><option value="">Tüm dersler</option>{[...new Set(rows.map(r=>r.q.section).filter(Boolean))].map(x=><option key={x}>{x}</option>)}</select><select aria-label="Kaynak" value={source} onChange={e=>{s(e.target.value);reset()}}><option value="">Tüm kaynaklar</option>{[...new Set(rows.map(r=>r.a.bank.title))].map(x=><option key={x}>{x}</option>)}</select></div></div></details>
 <div className="row"><button onClick={()=>choosing?reset():choose(true)}>{choosing?'Vazgeç':'Seç'}</button>{choosing&&<button onClick={()=>select(list.map(r=>r.id))}>Tümünü seç</button>}
 <button onClick={()=>output({rows:chosen,scope:choosing?'Seçilenler':history?'Geçmiş':'Güncel',exact:choosing||group!==-1})}><FileText/>PDF hazırla</button>
 <button className="solid" disabled={!unique.length} onClick={()=>repeat(unique)}>Tekrarı başlat · {unique.length}</button></div>
 {!list.length&&<p>{history?'Bu dönemde kayıt yok.':'Güncelde bu seçime uygun soru yok.'}</p>}
 {list.map(r=><button className="item" key={r.id} aria-pressed={choosing?ids.includes(r.id):undefined} onClick={()=>choosing?select(ids.includes(r.id)?ids.filter(x=>x!==r.id):[...ids,r.id]):view(r)}>{ids.includes(r.id)?<Check/>:<Clock3/>}<span>{r.a.bank.title} · Soru {r.q.sourceNumber||r.q.number}<small>{categories[r.group]} · {r.day} · {r.current?'Güncel':'Geçmiş'}</small><small>{meta(r)}</small></span><ChevronRight/></button>)}
 {entry&&<Sheet title="Soruyu incele" close={()=>view(undefined)}><b>{entry.a.bank.title} · {entry.day}</b><Images q={entry.q}/><p>İlk yanıt · {meta(entry)}<br/>Anahtar · {entry.q.answer||'Bulunamadı'}</p><h3>{['Nerede takıldın?','Neden boş bıraktın?','Bu cevabı açıklayabilir misin?'][entry.group]}</h3><div className="row">{['Bilgi','İşlem','Dikkat','Süre'].map(x=><label key={x}><input type="radio" name="why"/>{x}</label>)}</div><textarea placeholder="Notun (taslak, kaydedilmez)"/><div className="row"><button className="solid" onClick={()=>repeat([entry.q])}>Yeniden çöz</button><Future name={entry.current?'Anladım':'Güncele geri al'}/><Future name="Kitapta aç"/><button onClick={()=>{output({scope:'Tek kayıt',rows:[entry],exact:true});view(undefined)}}>PDF hazırla</button><button onClick={()=>view(undefined)}>Kapat ve dön</button></div></Sheet>}</div>
}
export function SolveActions({library,mini}:{library:()=>void;mini:()=>void}){
 return <div className="ds row"><button onClick={library}><LibraryBig/>Kitaplıktan seç</button><button onClick={mini}><Layers/>Örnek test</button></div>
}

function pdfPrefs(){
 try{
  const saved=JSON.parse(localStorage.getItem('study-pdf-pref')||'null')
  if(Array.isArray(saved?.groups)&&saved.groups.includes(0))return {groups:saved.groups as number[],retry:!!saved.retry}
 }catch{}
 return {groups:[0],retry:false}
}
export function Privacy(){
 const [usage,set]=useState('Hesaplanıyor…'),[prefs,save]=useState(pdfPrefs),[error,fail]=useState(false)
 useEffect(()=>{(async()=>{
  try{
   const {usage}=await navigator.storage.estimate()
   const kept=await navigator.storage.persisted()
   set((usage==null?'Boyut bilinmiyor':(usage/1048576).toFixed(1)+' MB')+' · '+(kept?'Kalıcı depolama açık':'Tarayıcı verileri silebilir'))
  }catch{set('Bu tarayıcı depolama ayrıntısı sunmuyor.')}
 })()},[])
 function change(p:ReturnType<typeof pdfPrefs>){try{localStorage.setItem('study-pdf-pref',JSON.stringify(p));save(p);fail(false)}catch{fail(true)}}
 return <div className="ds panel stack"><h2>Bu cihaz</h2><small>{usage}</small><details><summary>PDF önizleme tercihleri</summary><p>Yanlışlara ek olarak göster</p>
 {categories.slice(1).map((x,i)=><label key={x}><input type="checkbox" checked={prefs.groups.includes(i+1)} onChange={e=>change({...prefs,groups:e.target.checked?[...prefs.groups,i+1]:prefs.groups.filter(n=>n!==i+1)})}/>{x}</label>)}
 <label><input type="checkbox" checked={prefs.retry} onChange={e=>change({...prefs,retry:e.target.checked})}/>İlk yanıtları en sonda göster</label>{error&&<p>Tercih kaydedilemedi.</p>}</details></div>
}
export function Growth({attempts,rows,open,output}:{attempts:Attempt[];rows:Row[];open:(kind:string,scope:Scope)=>void;output:(pack:Pack)=>void}){
 const [[from,to],set]=useState<[string,string]>(['',''])
 const [subject,pick]=useState(''),[source,choose]=useState('')
 const all=attempts.filter(a=>a.finished).flatMap(a=>a.bank.questions.map(q=>({q,a,day:localDay(new Date(a.finished!))})))
 const match=({a,q,day}:typeof all[number])=>day>=from&&(!to||day<=to)&&(!subject||q.section===subject)&&(!source||source===a.bank.title)
 const period=all.filter(match),answered=period.filter(({a,q})=>a.answers[q.id]),rated=answered.filter(({q})=>q.answer)
 const current=rows.filter(r=>r.current&&match(r)),traps=current.filter(r=>r.group===0&&codeOf(r.a,r.q)?.id==='sure')
 const topics=new Map<string,Row[]>()
 for(const r of current)if(r.group===0&&r.q.objective){const key=[r.q.section,r.q.objective].join(' · ');if(!topics.has(key))topics.set(key,[]);topics.get(key)!.push(r)}
 const top=[...topics].sort((a,b)=>b[1].length-a[1].length).slice(0,3)
 return <section className="ds panel stack"><details><summary>{from||to||source||subject?'Filtreleri düzenle':'Tüm dönemler · Ders ve kaynak seç'}</summary>
 <div className="stack"><Dates {...{from,to,set}}/><div className="row"><select aria-label="Gelişim dersi" value={subject} onChange={e=>pick(e.target.value)}><option value="">Tüm dersler</option>{[...new Set(all.map(x=>x.q.section).filter(Boolean))].map(x=><option key={x}>{x}</option>)}</select>
 <select aria-label="Gelişim kaynağı" value={source} onChange={e=>choose(e.target.value)}><option value="">Tüm kaynaklar</option>{[...new Set(all.map(x=>x.a.bank.title))].map(x=><option key={x}>{x}</option>)}</select></div></div></details>
 <small>{[from||'Başlangıç',to||'Bugün',subject,source].filter(Boolean).join(' · ')} · Tamamlanan oturumlar</small>
 <div className="metrics">{[[new Set(answered.map(x=>x.q.id)).size,'Farklı soru'],[answered.length,'Yanıt'],[rated.filter(({q,a})=>a.answers[q.id]===q.answer).length,'Doğru'],[rated.filter(({q,a})=>a.answers[q.id]!==q.answer).length,'Yanlış']].map(([n,label])=><div key={label}><b>{n}</b><small>{label}</small></div>)}</div>
 <small>{period.filter(({q,a})=>explicitBlank(a,q)).length} boş · {answered.length-rated.length} anahtar bekliyor</small>
 {top.length>0&&<><h2>Öncelikli konular</h2>{top.map(([name,rs])=><button className="item" key={name} onClick={()=>output({scope:name,rows:rs,exact:true})}><span>{name}<small>{rs.length} açık yanlış · PDF hazırla</small></span><ChevronRight/></button>)}</>}
 {traps.length>0&&<button className="item" onClick={()=>open('sure',{from,to,subject,source})}><RotateCcw/><span>Emin olup yanıldığın {traps.length} soru<small>Seçilen dönemde bu grubu incele</small></span><ChevronRight/></button>}
 <div className="row"><button className="solid" onClick={()=>output({scope:'Seçilen dönem',rows:rows.filter(match)})}><FileText/>Yanlışlarım PDF</button><button onClick={()=>open('history',{from,to,subject,source})}>Dönem geçmişi</button></div></section>
}
