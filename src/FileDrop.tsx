import React,{useState} from 'react';

type Props={
 accept:string;
 label:string;
 hint?:string;
 disabled?:boolean;
 onFile:(file:File)=>void;
 className?:string;
 'aria-label'?:string;
};

/** Native Choose File metnini gizleyen Türkçe dropzone. */
export function FileDrop({accept,label,hint='Dosya seç veya buraya sürükle',disabled,onFile,className, ...rest}:Props){
 const [over,setOver]=useState(false);
 return <label
  className={'file-drop'+(over?' is-drop':'')+(className?' '+className:'')}
  aria-label={rest['aria-label']||label}
  onDragEnter={e=>{e.preventDefault();if(!disabled)setOver(true)}}
  onDragOver={e=>e.preventDefault()}
  onDragLeave={()=>setOver(false)}
  onDrop={e=>{e.preventDefault();setOver(false);const f=e.dataTransfer.files?.[0];if(f&&!disabled)onFile(f)}}
 >
  <strong>{label}</strong>
  <span>{hint}</span>
  <input type="file" accept={accept} disabled={disabled} onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value='';if(f)onFile(f)}}/>
 </label>;
}
