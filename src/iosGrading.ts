import {setAnswerGrader} from './learning';

type StudyCore={
 memory:WebAssembly.Memory;
 study_grading_abi:()=>number;
 study_labels_allocate:(units:number)=>number;
 study_labels_free:(address:number,units:number)=>void;
 study_answer_result:(address:number,units:number,answerUnits:number)=>number;
};

export async function loadIosGrading(){
 const response=await fetch(import.meta.env.BASE_URL+'study-core.wasm');
 if(!response.ok)throw new Error('Study motoru açılamadı');
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer());
 const core=instance.exports as unknown as StudyCore;
 if(core.study_grading_abi()!==1)throw new Error('Study motor sürümü uyumsuz');
 const grades=['Anahtar yok','Doğru','Yanlış'] as const;
 setAnswerGrader((answer,key='')=>{
  const length=answer.length+key.length;
  const address=core.study_labels_allocate(length);
  try{
   const units=new Uint16Array(core.memory.buffer,address,length);
   for(let i=0;i<answer.length;i++)units[i]=answer.charCodeAt(i);
   for(let i=0;i<key.length;i++)units[answer.length+i]=key.charCodeAt(i);
   const grade=grades[core.study_answer_result(address,length,answer.length)];
   if(!grade)throw new Error('Study motoru geçersiz sonuç üretti');
   return grade;
  }finally{core.study_labels_free(address,length)}
 });
}
