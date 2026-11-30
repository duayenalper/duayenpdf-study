import type {Program,Task} from './program';

type TemplateTask={day:number;subject:string;topic:string;title:string;description:string;minutes:number};
export type ProgramTemplate={key:string;title:string;description:string;grade:string;exam:string;tasks:TemplateTask[]};
const task=(day:number,subject:string,topic:string,title:string,minutes:number,description:string):TemplateTask=>({day,subject,topic,title,minutes,description});
export const templates:ProgramTemplate[]=[
 {key:'tyt',title:'TYT dengeli hafta',description:'Türkçe, matematik, fen ve sosyal için düzenli çalışma; hafta sonunda genel tekrar.',grade:'12 / Mezun',exam:'TYT',tasks:[
  task(0,'Türkçe','Paragraf','Paragraf pratiği',30,'Seçtiğin kaynaktan paragraf soruları çöz, zorlandığın soruları not al.'),
  task(0,'Matematik','Temel kavramlar','Konu tekrarı',40,'Temel kavramları çalış ve örneklerini incele.'),
  task(1,'Fen','Fizik','Fizik çalışması',35,'Ders notlarını incele ve kısa bir özet çıkar.'),
  task(2,'Matematik','Problemler','Problem çözme pratiği',45,'Kendi kaynağından problemler çöz.'),
  task(3,'Sosyal','Tarih ve coğrafya','Sosyal tekrar',35,'Konu notlarından kısa tekrar yap.'),
  task(4,'Türkçe','Dil bilgisi','Dil bilgisi tekrarı',35,'Eksiklerini belirle ve alıştırma yap.'),
  task(5,'Genel','Deneme','Haftalık deneme',90,'Kendi denemeni çöz; sonuçlarını incele.'),
  task(6,'Genel','Tekrar','Haftanın değerlendirmesi',30,'Yanlış ve boş bıraktığın soruları yeniden incele.')]},
 {key:'lgs',title:'LGS düzenli çalışma',description:'Matematik, Türkçe, fen ve sözel derslere yayılan yedi günlük taslak.',grade:'8',exam:'LGS',tasks:[
  task(0,'Matematik','Kazanım','Konu ve örnek çalışma',35,'Güncel kazanımından örnekler çöz.'),
  task(1,'Türkçe','Okuduğunu anlama','Paragraf okuma',30,'Metinleri oku, ana fikir ve çıkarımları çalış.'),
  task(2,'Fen Bilimleri','Kazanım','Fen tekrarı',35,'Ders notlarını özetle ve örnek sorularla pekiştir.'),
  task(3,'Matematik','Yeni nesil sorular','Problem pratiği',40,'Kendi kaynağından yeni nesil sorular çöz.'),
  task(4,'Sosyal / İngilizce / Din','Sözel tekrar','Sözel ders çalışması',35,'Bu haftaki ders kazanımlarını gözden geçir.'),
  task(5,'Genel','Deneme','Deneme uygulaması',75,'Kendi denemeni seç, süre tutarak çöz.'),
  task(6,'Genel','Tekrar','Yanlışları incele',25,'Hafta boyunca zorlandığın konuları not al.')]},
 {key:'repeat',title:'Eksik konu ve tekrar haftası',description:'Her sınıf ve sınav için uyarlanabilir; eksik tespiti, tekrar ve haftalık değerlendirme.',grade:'',exam:'',tasks:[
  task(0,'Genel','Eksik tespiti','Eksik konu listesi',25,'Önceki test ve denemelerden üç eksik konu belirle.'),
  task(1,'Genel','Konu 1','İlk eksik konuyu öğren',40,'Kendi ders kaynağınla çalış, kısa not çıkar.'),
  task(2,'Genel','Konu 1','İlk konuyu pekiştir',35,'Kendi soru kaynağından alıştırma çöz.'),
  task(3,'Genel','Konu 2','İkinci eksik konuyu çalış',40,'Konu anlatımını çalış ve örnek çöz.'),
  task(4,'Genel','Konu 3','Üçüncü eksik konuyu çalış',40,'Konu notlarını ve örnek soruları gözden geçir.'),
  task(5,'Genel','Karışık tekrar','Karışık alıştırma',45,'Üç konudan karışık sorular çöz.'),
  task(6,'Genel','Değerlendirme','Haftayı değerlendir',25,'Kalan eksikleri gelecek haftaya aktar.')]}
];
const DAY=86400000;
function dateNumber(value:string){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value))throw Error('Geçerli bir başlangıç tarihi seçin.');
 const n=Date.parse(value+'T00:00:00Z');
 if(!Number.isFinite(n)||new Date(n).toISOString().slice(0,10)!==value)throw Error('Geçerli bir başlangıç tarihi seçin.');
 return n;
}
export function shiftDate(value:string,days:number){
 const date=new Date(dateNumber(value)+days*DAY).toISOString().slice(0,10);
 dateNumber(date);return date;
}
export function copyProgram(source:Program,start:string,newId:()=>string,now:number):Program{
 const delta=(dateNumber(start)-dateNumber(source.start))/DAY;
 const end=shiftDate(source.end,delta);
 if(end<start)throw Error('Kaynak programın tarih aralığı geçersiz.');
 const tasks=source.tasks.map(t=>({...structuredClone(t),id:newId(),date:shiftDate(t.date,delta)}));
 if(tasks.some(t=>t.date<start||t.date>end))throw Error('Kaynak programda tarih aralığı dışında görev var.');
 return {...structuredClone(source),id:newId(),version:1,title:source.title+' — Yeni hafta',start,end,createdAt:now,tasks};
}
export function createTemplate(template:ProgramTemplate,start:string,coach:string,student:string,newId:()=>string,now:number):Program{
 dateNumber(start);
 const tasks:Task[]=template.tasks.map((t,order)=>({id:newId(),date:shiftDate(start,t.day),subject:t.subject,topic:t.topic,title:t.title,description:t.description,order,kind:'general',target:0,minutes:t.minutes}));
 return {id:newId(),version:1,title:template.title,coach:coach.trim(),student:student.trim(),start,end:shiftDate(start,6),grade:template.grade,exam:template.exam,createdAt:now,tasks,materials:[]};
}
