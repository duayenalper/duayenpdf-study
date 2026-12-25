import assert from 'node:assert/strict';
import test from 'node:test';
import {appId,bundleId,latestBuild,selectBuildNumber} from './app_store.mjs';

test('build numbers are above both simple and dotted history',()=>{
 assert.equal(selectBuildNumber(['2','17','29.8.7','4']),'30');
 assert.equal(selectBuildNumber([]),'1');
 assert.throws(()=>selectBuildNumber(['invalid']));
});

test('only the existing App Store record can determine the build',async()=>{
 let pages=0;
 const build=await latestBuild(async path=>{
  if(path.startsWith('/v1/apps/'))return {data:{id:appId,attributes:{bundleId}}};
  if(++pages===1)return {data:[{attributes:{version:'3'}}],links:{next:'/second'}};
  assert.equal(path,'/second');
  return {data:[{attributes:{version:'8'}}]};
 });
 assert.equal(build,'9');
 await assert.rejects(latestBuild(async()=>({data:{id:appId,attributes:{bundleId:'some.other.app'}}})),/doğrulanamadı/);
});
