function integerText(value){return String(value).trim().replace('−','-')}
const root = document.querySelector('#app');
const key = 'duayen:kpss-lis:k01:pilot:v1';
const units = [
  ['İşlem önceliği','Önce parantezi çöz. Çarpma ve bölmeyi soldan sağa yap. En son toplama ve çıkarmaya geç.','18 ÷ 3 × 2 = 6 × 2 = 12. Parantez ekleyince sonuç değişir. 18 ÷ (3 × 2) = 3.'],
  ['Tam sayılar','Sayı doğrusunda sağa giderken ekle, sola giderken çıkar. İki nokta arasındaki uzaklık her zaman sıfır veya pozitiftir.','−2 ile 2 arasında 4 adım var. Uçları da sayarsan −2, −1, 0, 1, 2 olmak üzere 5 tam sayı var.']
];
let state = {runs:[],active:null};
function warn(){document.querySelector('#warn').textContent='Kayıt kullanılamıyor. Bu sekmeyi kapatırsan ilerleme kaybolabilir.'}
try {
  const saved = JSON.parse(localStorage.getItem(key));
  if(saved && Array.isArray(saved.runs)) state=saved;
} catch {warn()}
function save(){try{localStorage.setItem(key,JSON.stringify(state))}catch{warn()}}
const hits = r => r.results.filter(a=>a.ok).length;
const topic = r => r.ids[0]<5?0:1;
function next(){
  const last=state.runs.at(-1);
  if(last && !last.review && hits(last)<4) return {ids:last.ids.filter((_,i)=>!last.results[i].ok),review:true};
  const start=state.runs.filter(r=>!r.review).length*5;
  return start>=10?null:{ids:[0,1,2,3,4].map(i=>start+i),review:false};
}
function plan(){
  const last=state.runs.at(-1), upcoming=next();
  const title=upcoming?units[topic(upcoming)][0]:'İki dersi de tamamladın';
  const reason=!last?'İlk dersinde işlemlerin sırasını keşfet. Kısa örneği incele, ardından beş soruda kendini dene.':
    upcoming?.review?'Son derste dört doğruya ulaşamadın. Bir sonraki çalışmanda yalnızca yanlış ve boş sorularını tekrar dene.':
    last.review && hits(last)<last.ids.length?'Tekrarda zorlandığın soruların çözümleri aşağıda. Örneği yeniden inceleyebilirsin.':
    upcoming?'Bir sonraki konuya hazırsın. Bugün bırakıp tekrar geldiğinde buradan başlayabilirsin.':'Yanlış ve boş bıraktığın soruları aşağıda inceleyebilirsin.';
  root.innerHTML='<section><small>'+(last?'SONRAKİ ADIM':'BUGÜN · K01')+'</small><h1>'+title+'</h1><p>'+reason+'</p>'+(upcoming?'<button id="start">'+(upcoming.review?'Tekrara başla':'Derse başla')+' · '+upcoming.ids.length+' soru →</button>':'')+'</section><aside><h2>Bu haftanın planı</h2>'+units.map(([name],i)=>{
    const r=state.runs.find(r=>!r.review&&topic(r)===i);
    return '<div class="row step"><b>0'+(i+1)+'　'+name+'</b><span class="tag">'+(r?hits(r)+'/5 doğru':upcoming&&topic(upcoming)===i?'Sıradaki':'5 soru')+'</span></div>';
  }).join('')+'</aside>'+[...state.runs].reverse().map(r=>'<aside><h2>'+units[topic(r)][0]+(r.review?' · Tekrar':'')+'</h2><p>'+hits(r)+' doğru · '+r.results.filter(a=>!a.ok&&a.value!=='').length+' yanlış · '+r.results.filter(a=>a.value==='').length+' boş</p>'+r.results.map((a,i)=>'<details><summary>'+(i+1)+'. '+(a.ok?'Doğru':a.value===''?'Boş':'Yanlış')+' · '+bank[r.ids[i]].stem+'</summary><p>'+bank[r.ids[i]].solution+'</p></details>').join('')+'</aside>').join('');
  if(upcoming) document.querySelector('#start').onclick=()=>{state.active={...upcoming,results:[],draft:''};save();lesson()};
  window.scrollTo(0,0);
}
function lesson(){
  const r=state.active, idx=topic(r), [name,summary,example]=units[idx];
  root.innerHTML='<div class="grid"><aside><span class="tag">K01 · '+(r.review?'TEKRAR':'KONU ÖZETİ')+'</span><h1>'+name+'</h1><p>'+summary+'</p><div class="note">'+example+'</div>'+(idx===0?'<details><summary>Video desteği · Şenol Hoca</summary><p>İşlem önceliği · Start Matematik, 3. ders</p><button id="play" class="light">YouTube oynatıcısını aç</button><div id="player"></div><a href="https://www.youtube.com/watch?v=ksOZz9hVaJk" target="_blank" rel="noopener noreferrer">YouTube’da izle ↗</a><p><small>İsteğe bağlı. Oynatıcı açılmazsa bağlantıyı kullan veya örnekle devam et.</small></p></details>':'')+'</aside><aside id="work" tabindex="-1"></aside></div><button class="light" id="pause">Kaydet ve ara ver</button>';
  const play=document.querySelector('#play');
  if(play)play.onclick=()=>{
    const el=document.querySelector('#player');
    el.innerHTML=el.children.length?'':'<iframe title="Şenol Hoca · İşlem önceliği" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen src="https://www.youtube-nocookie.com/embed/ksOZz9hVaJk"></iframe>';
    play.textContent=el.children.length?'Oynatıcıyı kapat':'YouTube oynatıcısını aç';
  };
  document.querySelector('#pause').onclick=()=>{save();resume()};
  question();
}
function resume(){
  const r=state.active;
  root.innerHTML='<section><small>KALDIĞIN YER</small><h1>'+units[topic(r)][0]+'</h1><button id="go">Devam et · '+(r.results.length+1)+'. soru →</button></section>';
  document.querySelector('#go').onclick=lesson;
  window.scrollTo(0,0);
}
function question(){
  const r=state.active, i=r.results.length, q=bank[r.ids[i]], work=document.querySelector('#work');
  work.innerHTML='<span class="tag">SORU '+(i+1)+' / '+r.ids.length+'</span><progress value="'+i+'" max="'+r.ids.length+'"></progress><h2>'+q.stem+'</h2><form><label>Cevabın<input required inputmode="text" maxlength="9" autocomplete="off" placeholder="Tam sayı yaz"></label><div class="row"><button>Kontrol et</button><button type="button" class="light" id="skip">Boş bırak</button></div></form><details><summary>İpucu</summary><p>'+q.hint+'</p></details><div id="result" role="status"></div>';
  const input=work.querySelector('input');
  input.value=r.draft;
  input.oninput=()=>{input.setCustomValidity('');r.draft=input.value;save()};
  function grade(value){
    const ok=value!==''&&Number(value)===Number(integerText(q.answer));
    r.checked=value;save();
    input.disabled=true;
    work.querySelectorAll('button').forEach(b=>b.disabled=true);
    work.querySelector('#result').innerHTML='<div class="note '+(ok?'':'miss')+'"><strong>'+(ok?'Doğru':value===''?'Boş bıraktın':'Doğru cevap '+q.answer)+'</strong><p>'+q.solution+'</p></div><button id="next">'+(i+1===r.ids.length?'Sonucumu gör':'Sonraki soru →')+'</button>';
    document.querySelector('#next').onclick=()=>{
      delete r.checked;r.results.push({value,ok});r.draft='';
      if(r.results.length===r.ids.length){state.runs.push(r);state.active=null;save();plan()}
      else {save();question();work.focus()}
    };
  }
  work.querySelector('form').onsubmit=e=>{
    e.preventDefault();const v=integerText(input.value);
    if(!/^[+-]?\d+$/.test(v)){input.setCustomValidity('Tam sayı gir veya boş bırak.');input.reportValidity();return}
    grade(v);
  };
  document.querySelector('#skip').onclick=()=>grade('');
  if(typeof r.checked==='string')grade(r.checked);
}
document.querySelector('#reset').onclick=()=>{
  if(confirm('Yalnız bu KPSS denemesindeki ilerlemeyi silmek istiyor musun?')){state={runs:[],active:null};save();plan()}
};
if(state.active)resume();else plan();
