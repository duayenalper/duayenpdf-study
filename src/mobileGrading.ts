import {setAnswerGrader} from './learning';

type StudyCore={
 memory:WebAssembly.Memory;
 study_grading_abi:()=>number;
 study_labels_allocate:(units:number)=>number;
 study_labels_free:(address:number,units:number)=>void;
 study_answer_result:(address:number,units:number,answerUnits:number)=>number;
};

export async function loadMobileGrading(){
 const [response,native]=await Promise.all([
  fetch(import.meta.env.BASE_URL+'study-core.wasm'),
  fetch(import.meta.env.BASE_URL+'native/grades.json'),
 ]);
 if(!response.ok)throw new Error('Study motoru açılamadı');
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer());
 const core=instance.exports as unknown as StudyCore;
 if(core.study_grading_abi()!==1)throw new Error('Study motor sürümü uyumsuz');
 const grades=['Anahtar yok','Doğru','Yanlış'] as const;
 let nativeGrades:number[][]|undefined;
 if(native.ok){
  const table=await native.json();
  if(table.abi!==1||!Array.isArray(table.grades)||table.grades.length!==6||
   !table.grades.every((row:unknown)=>Array.isArray(row)&&row.length===6&&row.every(value=>value===0||value===1||value===2)))
   throw new Error('Study puanlama sözleşmesi uyumsuz');
  nativeGrades=table.grades;
 }
 const standard=['','A','B','C','D','E'];
 setAnswerGrader((answer,key='')=>{
  const answerIndex=standard.indexOf(answer),keyIndex=standard.indexOf(key);
  if(nativeGrades&&answerIndex>=0&&keyIndex>=0)return grades[nativeGrades[answerIndex][keyIndex]];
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
