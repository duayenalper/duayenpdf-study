import React,{useEffect,useState} from 'react';

/** ISO `YYYY-MM-DD` ↔ görünen `GG.AA.YYYY` */
export function isoToTr(iso:string){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(iso))return iso;
 return iso.slice(8,10)+'.'+iso.slice(5,7)+'.'+iso.slice(0,4);
}
export function trToIso(tr:string){
 const m=tr.trim().match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
 if(!m)return '';
 const d=m[1].padStart(2,'0'),mo=m[2].padStart(2,'0'),y=m[3];
 if(+d<1||+d>31||+mo<1||+mo>12)return '';
 return `${y}-${mo}-${d}`;
}

export function TrDateInput({
 value,
 onChange,
 label,
 disabled,
}:{
 value:string;
 onChange:(iso:string)=>void;
 label:string;
 disabled?:boolean;
}){
 const [text,setText]=useState(()=>isoToTr(value));
 useEffect(()=>{setText(isoToTr(value))},[value]);
 return <label>{label}
  <input
   type="text"
   inputMode="numeric"
   placeholder="GG.AA.YYYY"
   aria-label={label}
   disabled={disabled}
   value={text}
   onChange={e=>{
    const v=e.target.value;
    setText(v);
    const iso=trToIso(v);
    if(iso)onChange(iso);
   }}
   onBlur={()=>{
    const iso=trToIso(text);
    if(iso){onChange(iso);setText(isoToTr(iso))}
    else setText(isoToTr(value));
   }}
  />
 </label>;
}
