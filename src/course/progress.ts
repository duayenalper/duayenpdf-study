import type {Stroke} from '../storage';

export const COURSE_PREFIX='course:yks:tyt:math:';
export const courseProgressKey=(bookId:string)=>COURSE_PREFIX+bookId+':v2';
export const courseInkKey=(key:string,id:string)=>key+':ink:'+id;

export type CourseProgress={
 step:string;seen:string[];marks:Record<string,string>;submitted:string[];
 testPositions?:Record<string,string>;blanked?:string[];
};
export type CourseRecords=Record<string,CourseProgress|Stroke[]>;
export const initialCourseProgress:CourseProgress={step:'formulas',seen:[],marks:{},submitted:[]};

const courseKey=/^course:yks:tyt:math:F\d{2,}:v2(?::ink:([A-Za-z0-9_-]+))?$/;
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const id=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9_-]+$/.test(v);
const ids=(v:unknown)=>Array.isArray(v)&&v.every(id)&&new Set(v).size===v.length;
const keyed=(v:unknown,valid:(value:unknown)=>boolean)=>record(v)&&Object.entries(v).every(([key,value])=>id(key)&&valid(value));

export function courseRecords(values:Record<string,unknown>):CourseRecords|undefined{
 const entries=Object.entries(values).filter(([key])=>courseKey.test(key));
 if(!entries.length)return undefined;
 const result=Object.fromEntries(entries);
 if(!validCourseRecords(result))throw Error('Yerel fasikül kayıtlarından biri okunamadı.');
 return result;
}

export function validCourseRecords(value:unknown):value is CourseRecords{
 return record(value)&&Object.entries(value).every(([key,v])=>{
  const match=courseKey.exec(key);
  if(!match)return false;
  if(match[1])return Array.isArray(v)&&v.every(s=>record(s)&&typeof s.part==='number'&&Number.isSafeInteger(s.part)&&s.part>=-1
   &&Array.isArray(s.points)&&s.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(n=>typeof n==='number'&&Number.isFinite(n))));
  return record(v)&&id(v.step)&&ids(v.seen)&&ids(v.submitted)&&keyed(v.marks,x=>typeof x==='string'&&/^[A-E]?$/.test(x))
   &&(v.blanked===undefined||ids(v.blanked)&&Array.isArray(v.blanked)&&v.blanked.every(questionId=>record(v.marks)&&v.marks[questionId]===''))
   &&(v.testPositions===undefined||keyed(v.testPositions,id));
 });
}

export function mergeCourseRecords(local?:CourseRecords,incoming?:CourseRecords):CourseRecords|undefined{
 if(!incoming)return local;
 if(!local)return incoming;
 const merged={...local};
 for(const [key,source] of Object.entries(incoming)){
  const existing=local[key];
  if(!existing){merged[key]=source;continue;}
  // A drawing is a single editable snapshot. An empty local array records an erasure.
  if(Array.isArray(existing)||Array.isArray(source))continue;
  const testPositions=existing.testPositions||source.testPositions?{...source.testPositions,...existing.testPositions}:undefined;
  const blanked=[...(existing.blanked??[]),...(source.blanked??[]).filter(id=>!Object.hasOwn(existing.marks,id))];
  merged[key]={...existing,seen:[...new Set([...existing.seen,...source.seen])],
   submitted:[...new Set([...existing.submitted,...source.submitted])],marks:{...source.marks,...existing.marks},
   ...(testPositions?{testPositions}:{}),...(blanked.length?{blanked}:{})};
 }
 return merged;
}
