import type {Region} from './storage';
import type {KeyCandidate} from './answerKey';
import type {SharedStem} from './pdfLayout';
type SequencePage={regions:Region[];shared?:SharedStem[];rejectedDuplicateRegions?:Region[]};
const keyId=(scope:string,n:number)=>JSON.stringify([scope,n]);

/** Resolve a duplicated printed number only when unique adjacent numbers
 * bracket exactly one occurrence in physical reading order. Keep all other
 * ambiguities for manual inspection, not automatic scoring. */
export function reconcileDuplicateAnchors(pages:SequencePage[],keys:KeyCandidate[]):void{
 const allowed=new Set(keys.filter(k=>k.validatedScope&&k.test).map(k=>keyId(k.test!,k.number)));
 const flat=pages.flatMap(p=>p.regions);
 const byIdentity=new Map<string,{region:Region;index:number}[]>();
 flat.forEach((region,index)=>{
  if(!region.test||region.number===undefined||!allowed.has(keyId(region.test,region.number)))return;
  const id=keyId(region.test,region.number),a=byIdentity.get(id)??[];a.push({region,index});byIdentity.set(id,a)
 });
 const remove=new Set<Region>();
 const maxByScope=new Map<string,number>();
 for(const k of keys)if(k.validatedScope&&k.test)maxByScope.set(k.test,Math.max(maxByScope.get(k.test)??0,k.number));
 for(const hits of byIdentity.values()){
  if(hits.length<2)continue;
  const {test,number}=hits[0].region;if(!test||number===undefined)continue;
  const before=byIdentity.get(keyId(test,number-1))??[],after=byIdentity.get(keyId(test,number+1))??[];
  let bracket:typeof hits=[];
  if(before.length===1&&after.length===1&&before[0].index<after[0].index){
   bracket=hits.filter(h=>h.index>before[0].index&&h.index<after[0].index)
  }else if(number===1&&after.length===1){
   // Boundary question: require a unique immediate same-scope neighbor.
   bracket=hits.filter(h=>h.index+1===after[0].index&&
    (h.index===0||flat[h.index-1].test!==test))
  }else if(number===maxByScope.get(test)&&before.length===1){
   bracket=hits.filter(h=>h.index-1===before[0].index&&
    (h.index===flat.length-1||flat[h.index+1].test!==test))
  }
  if(bracket.length!==1)continue;
  // A shared passage may be visually meaningful even when a number repeats.
  if(hits.some(h=>pages[h.region.page]?.shared?.some(s=>s.region.test===test&&number>=s.first&&number<=s.last)))continue;
  for(const h of hits)if(h!==bracket[0])remove.add(h.region)
 }
 for(const p of pages){
  const rejected=p.regions.filter(r=>remove.has(r));
  if(rejected.length){p.rejectedDuplicateRegions=[...(p.rejectedDuplicateRegions??[]),...rejected];p.regions=p.regions.filter(r=>!remove.has(r))}
 }
}

/** Only a unique, contiguous, explicitly keyed scope can be
 * reordered by printed question number. Mixed or ambiguous scopes retain
 * physical order and their diagnostic warnings. */
export function orderCompleteScopes(groups:Region[][],keys:KeyCandidate[]):Region[][]{
 const expected=new Map<string,Set<number>>();
 for(const k of keys){if(!k.validatedScope||!k.test)continue;const a=expected.get(k.test)??new Set<number>();a.add(k.number);expected.set(k.test,a)}
 const runs:{test?:string;groups:Region[][]}[]=[];
 for(const group of groups){
  const test=group[0]?.test,prev=runs[runs.length-1];
  if(prev&&prev.test===test)prev.groups.push(group);else runs.push({test,groups:[group]})
 }
 const counts=new Map<string,number>();
 for(const run of runs)if(run.test)counts.set(run.test,(counts.get(run.test)??0)+1);
 return runs.flatMap(run=>{
  if(!run.test||counts.get(run.test)!==1)return run.groups;
  const nums=expected.get(run.test);
  if(!nums||Math.max(...nums)!==nums.size||run.groups.length>nums.size)return run.groups;
  const actual=run.groups.map(g=>g[0]?.number);
  if(actual.some(n=>n===undefined||!nums.has(n))||new Set(actual).size!==actual.length)return run.groups;
  return [...run.groups].sort((a,b)=>a[0].number!-b[0].number!)
 })
}
