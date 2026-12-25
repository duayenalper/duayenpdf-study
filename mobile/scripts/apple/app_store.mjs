import {createPrivateKey,sign} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

export const appId='6846630549';
export const bundleId='com.duayenalper.study';
export const apiOrigin='https://api.appstoreconnect.apple.com';

export function selectBuildNumber(numbers){
 let highest=0;
 for(const value of numbers){
  if(typeof value!=='string'||!/^\d+(?:\.\d+){0,2}$/.test(value))throw new Error('App Store Connect build numarası okunamadı.');
  const major=Number(value.split('.')[0]);
  if(!Number.isSafeInteger(major))throw new Error('Build numarası geçersiz.');
  highest=Math.max(highest,major);
 }
 return String(highest+1);
}

export function connect({keyId,issuerId,keyPath},request=fetch){
 const privateKey=createPrivateKey(readFileSync(keyPath));
 const encode=value=>Buffer.from(JSON.stringify(value)).toString('base64url');
 const token=()=>{
  const now=Math.floor(Date.now()/1000);
  const fields=encode({alg:'ES256',kid:keyId,typ:'JWT'})+'.'+encode({iss:issuerId,iat:now,exp:now+600,aud:'appstoreconnect-v1'});
  return fields+'.'+sign('sha256',Buffer.from(fields),{key:privateKey,dsaEncoding:'ieee-p1363'}).toString('base64url');
 };
 return async path=>{
  const url=new URL(path,apiOrigin);
  if(url.origin!==apiOrigin)throw new Error('App Store Connect sayfalama adresi geçersiz.');
  const response=await request(url,{headers:{Authorization:`Bearer ${token()}`},redirect:'error'});
  if(!response.ok)throw new Error(`App Store Connect okuma hatası (${response.status}).`);
  return response.json();
 };
}

export async function latestBuild(read){
 const app=await read(`/v1/apps/${appId}?fields[apps]=bundleId`);
 if(app.data?.id!==appId||app.data?.attributes?.bundleId!==bundleId)throw new Error('Mevcut Duayen Study App Store kaydı doğrulanamadı.');
 const numbers=[];
 let path=`/v1/builds?filter[app]=${appId}&fields[builds]=version&limit=200`;
 while(path){
  const page=await read(path);
  numbers.push(...page.data.map(build=>build.attributes.version));
  path=page.links?.next;
 }
 return selectBuildNumber(numbers);
}

async function pollBuild(read,version,build){
 const params=new URLSearchParams({'filter[app]':appId,'filter[preReleaseVersion.version]':version,'filter[version]':build,'filter[preReleaseVersion.platform]':'IOS','fields[builds]':'version,processingState','limit':'10'});
 // Apple may not expose an accepted upload immediately.
 for(let check=0;check<22;check++){
  const result=await read(`/v1/builds?${params}`);
  const record=result.data.find(entry=>entry.attributes.version===build);
  if(record){
   const state=record.attributes.processingState;
   console.log(`TestFlight build ${version} (${build}): ${state}`);
   if(state==='VALID')return;
   if(state==='FAILED'||state==='INVALID')throw new Error('Apple yüklenen build’i işleyemedi.');
  }
  if(check<21)await new Promise(resolve=>setTimeout(resolve,45000));
 }
 throw new Error('Yükleme kabul edildi. Apple işleme sonucu bekleniyor; aynı build numarasıyla yüklemeyi tekrarlamayın.');
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [command,version,build]=process.argv.slice(2);
 const read=connect({keyId:process.env.ASC_KEY_ID,issuerId:process.env.ASC_ISSUER_ID,keyPath:process.env.ASC_KEY_PATH});
 if(command==='next-build')console.log(await latestBuild(read));
 else if(command==='status'&&version&&build)await pollBuild(read,version,build);
 else throw new Error('Kullanım: next-build | status SÜRÜM BUILD');
}
