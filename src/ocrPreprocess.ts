/** OCR-only transforms. Never alter source PDF pixels or student display crops. */
export function regionalUpscaleSize(width:number,height:number):{width:number;height:number}|undefined{
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return;
 const scale=Math.min(1.5,Math.sqrt(4_000_000/(width*height)),4096/width,4096/height);
 if(scale<1.1)return;
 return {width:Math.floor(width*scale),height:Math.floor(height*scale)}
}

/** Grayscale contrast stretch with 1% histogram clipping at either end.
 * All coordinates and dimensions remain unchanged. */
export function contrastStretchRGBA(pixels:Uint8ClampedArray):void{
 if(pixels.length%4!==0||pixels.length===0)return;
 const histogram=new Uint32Array(256);
 for(let i=0;i<pixels.length;i+=4){
  const gray=Math.round(.299*pixels[i]+.587*pixels[i+1]+.114*pixels[i+2]);
  pixels[i]=pixels[i+1]=pixels[i+2]=gray;histogram[gray]++
 }
 const cutoff=Math.floor(pixels.length/4*.01);
 let low=0,high=255,n=0;
 while(low<255&&n+histogram[low]<=cutoff){n+=histogram[low];low++}
 n=0;
 while(high>0&&n+histogram[high]<=cutoff){n+=histogram[high];high--}
 if(high<=low)return;
 for(let i=0;i<pixels.length;i+=4){
  const v=Math.max(0,Math.min(255,Math.floor((pixels[i]-low)*255/(high-low))));
  pixels[i]=pixels[i+1]=pixels[i+2]=v
 }
}
