import type {Attempt,Bank} from './storage';
import type {Program,ProgramData} from './program';

export type StoredAttempt=Omit<Attempt,'bank'>&{bankRef:string};
export type StoredProgram=Omit<Program,'materials'>&{materialRefs:string[]};
export type StoredPrograms=Omit<ProgramData,'drafts'|'received'>&{drafts:StoredProgram[];received:StoredProgram[]};
export type AttemptIndex={id:string;rev:string;dailyDay?:string};
export const INDEX='attemptIndex:v2', PROGRAMS='programs:v2';
export function equal(a:unknown,b:unknown):boolean{
 if(a===b)return true;
 if(!a||!b||typeof a!=='object'||typeof b!=='object')return false;
 if(Array.isArray(a)||Array.isArray(b))return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>equal(v,b[i]));
 const left=a as Record<string,unknown>,right=b as Record<string,unknown>;
 const keys=Object.keys(left).filter(k=>left[k]!==undefined);
 return keys.length===Object.keys(right).filter(k=>right[k]!==undefined).length&&keys.every(k=>Object.prototype.hasOwnProperty.call(right,k)&&equal(left[k],right[k]));
}
export const stableJson=(value:unknown)=>JSON.stringify(value,(_key,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);

// Fast deterministic content locator, not a security checksum. Exact content is
// compared before reusing a key; collisions are stored under a separate suffix.
export function fingerprint(text:string){
 let a=2166136261,b=0x9e3779b9;
 for(let i=0;i<text.length;i++){const c=text.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b^c,0x85ebca6b)}
 return text.length.toString(36)+'-'+(a>>>0).toString(36)+'-'+(b>>>0).toString(36);
}
export function withoutBank(a:Attempt){const {bank,...state}=a;return state}
export function sameAttempt(a:Attempt|undefined,b:Attempt|undefined){
 return a===b||!!a&&!!b&&equal(withoutBank(a),withoutBank(b))&&equal(a.bank,b.bank);
}
