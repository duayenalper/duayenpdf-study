export type Formula={id:string;chapter:string;group:string;purpose:string;expression:string;condition:string;example:string;warning:string;page:number}
export type Question={id:string;num:number;kind:'open'|'mc';visual?:string|null;stem:string;answer:string;solution:string;hint:string;letter?:string;options?:{letter:string;value:string}[];acceptance?:string}
export type Lesson={id:string;chapter:string;title:string;teach:string;example:string;example_solution:string;support:string;support_answer:string;example_id:string;support_id:string;page:number;qs:Question[]}
export type Chapter={id:string;title:string;page:number;lessons:Lesson[];summary:{opening:string;visual:string;explanation:string;counter:string;self:string;answer:string;reminder:string}}
export type Test={id:string;level:string;page:number;qs:Question[]}
type Meta={id:string;title:string;pdfs?:Record<string,string>;formulas:Formula[];intro:[string,string,string][];expected:{chapters:number;lessons:number;practice:number;tests:number;test_items:number}}
export type Book=Meta&{chapters:Chapter[];tests:Test[]}
const modules=import.meta.glob('./books/*/*.json',{eager:true,import:'default'})
export const books:Book[]=Object.entries(modules).filter(([p])=>p.endsWith('/meta.json')).map(([p,m])=>{
 const root=p.slice(0,-'meta.json'.length)
 const read=<T,>(prefix:string)=>Object.entries(modules).filter(([k])=>k.startsWith(root+prefix)).sort(([a],[b])=>a.localeCompare(b)).map(([,v])=>v as T)
 return {...m as Meta,chapters:read<Chapter>('chapter-'),tests:read<Test>('test-')}
}).sort((a,b)=>a.id.localeCompare(b.id))
