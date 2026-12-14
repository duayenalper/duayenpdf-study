import type {Bank} from './storage'

export const exercises=[
 {topic:'İşlem önceliği',stem:'24 ÷ (7 − 3) + 2 × 3',ask:'işleminin sonucu kaçtır?',
  choices:['6','8','12','18','24'],key:'C',
  solution:'Önce parantezi hesapla. 7 − 3 = 4. Bölme ve çarpmayı yapınca 24 ÷ 4 = 6 ve 2 × 3 = 6 bulursun. Toplam 12’dir.'},
 {topic:'Tek ve çift sayılar',stem:'a ve b tam sayıdır. 2a + 3b tek sayıdır.',
  ask:'Hangisi kesinlikle çifttir?',choices:['a + b','ab','a² + b','3a + b','b + 1'],key:'E',
  solution:'2a çifttir. Toplamın tek olması için 3b, dolayısıyla b tek olmalıdır. b + 1 her zaman çifttir. a’nın tek veya çift olması diğer seçenekleri değiştirir.'},
 {topic:'Yüzde problemleri',stem:'240 TL’lik bir çantaya önce %25 indirim uygulanıyor. Ardından indirimli fiyat %10 artırılıyor.',
  ask:'Çantanın son fiyatı kaç TL olur?',choices:['180','198','204','216','240'],key:'B',
  solution:'İndirim 240 × 0,25 = 60 TL. Yeni fiyat 180 TL olur. Artış 180 × 0,10 = 18 TL olduğundan son fiyat 198 TL’dir.'},
 {topic:'Tablo yorumlama',stem:'Sabah 50 bisiklet bulunan bir istasyonda gün boyunca yapılan işlemler aşağıdadır.',
  table:[['Dönem','Kiralama','İade'],['Sabah','18','7'],['Öğle','24','16'],['Akşam','21','8']],
  ask:'Başka işlem yapılmadığına göre akşam sonunda istasyonda kaç bisiklet kalır?',choices:['8','13','17','18','32'],key:'D',
  solution:'Toplam 18 + 24 + 21 = 63 kiralama ve 7 + 16 + 8 = 31 iade var. Bisiklet sayısı 32 azalır. Kalan sayı 50 − 32 = 18 olur.'},
 {topic:'Denklem kurma',stem:'Bir atölyede 62 rozet, her biri 4 veya 7 rozet alan toplam 11 kutuya yerleştiriliyor. Tüm kutular tam doluyor.',
  ask:'7 rozet alan kutulardan kaç tane kullanılmıştır?',choices:['6','3','5','7','9'],key:'A',
  solution:'Tüm kutular dörder rozet alsaydı 11 × 4 = 44 rozet sığardı. Kalan 18 rozet için her büyük kutu 3 ek yer sağlar. 18 ÷ 3 = 6 büyük kutu gerekir.'}
]
const letters='ABCDE'
export function accessibleQuestion(index:number){
 const e=exercises[index]
 return [e.stem,...(e.table??[]).map(row=>row.join(', ')),e.ask,...e.choices.map((x,i)=>letters[i]+') '+x)].join(' ')
}
function render(e:typeof exercises[number],index:number){
 const canvas=document.createElement('canvas')
 canvas.width=1080
 const c=canvas.getContext('2d')!
 // Measure before allocating the final drawing surface.
 function draw(){
  c.fillStyle='white';c.fillRect(0,0,1080,canvas.height)
  c.fillStyle='#2050bc';c.font='bold 35px sans-serif'
  c.fillText('0'+(index+1)+'    /    '+e.topic,42,62)
  c.fillStyle='#dbe5f6';c.fillRect(42,93,996,3)
  let y=166
  function paragraph(text:string,bold=false){
   c.fillStyle='#182235';c.font=(bold?'bold ':'')+'47px sans-serif'
   let line=''
   for(const word of text.split(' ')){
    if(c.measureText(line+' '+word).width>996){c.fillText(line,42,y);line='';y+=63}
    line+=(line?' ':'')+word
   }
   c.fillText(line,42,y);y+=80
  }
  paragraph(e.stem)
  if(e.table){
   e.table.forEach((row,j)=>{
    c.fillStyle=j===0?'#204888':j%2?'#edf3fc':'#f8faff'
    c.fillRect(42,y-28,996,66)
    c.fillStyle=j===0?'white':'#182235';c.font='bold 39px sans-serif';c.textAlign='center'
    row.forEach((cell,k)=>c.fillText(cell,208+332*k,y+18))
    c.textAlign='left';y+=68
   })
   y+=43
  }
  paragraph(e.ask,true)
  const wide=index===1
  e.choices.forEach((choice,i)=>{
   const x=42+(wide?i%3*338:i*202),baseline=y+(wide&&i>2?74:0)
   c.font='bold 41px sans-serif';c.fillStyle='#2050bc';c.fillText(letters[i]+')',x,baseline)
   c.font='44px sans-serif';c.fillStyle='#182235';c.fillText(choice,x+63,baseline)
  })
  return y+(wide?74:0)+50
 }
 canvas.height=draw()
 draw()
 const src=canvas.toDataURL('image/png')
 canvas.width=0
 return src
}
export const sampleId=(number:number)=>'example-tyt-v1-'+number
export function sampleBank():Bank{
 return {id:'example-tyt-v1',title:'Örnek çalışma',questions:exercises.map((e,i)=>({
  id:sampleId(i+1),number:i+1,section:'Matematik',objective:e.topic,
  labels:[...letters],answer:e.key,solution:e.solution,images:[render(e,i)]
 }))}
}
