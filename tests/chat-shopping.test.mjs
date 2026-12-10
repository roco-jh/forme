import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
const ctx=vm.createContext({URL});
for(const name of ['chat-engine.js','discovery-data.js','chat-shopping.js'])vm.runInContext(await readFile(new URL('../web/'+name,import.meta.url),'utf8'),ctx);
const {plan}=ctx.ChatShopping;
test('merchant buttons select the requested site while retaining the exact garment query',()=>{
 const all=plan({searchQuery:'그레이 와이드 팬츠'});assert.equal(all.links.length,5);
 for(const id of ['musinsa','ably','zigzag','cm29','naver']){const p=plan({searchQuery:'그레이 와이드 팬츠'},id);assert.equal(p.links.length,1);assert.equal(p.links[0].id,id);assert.equal(p.query,'그레이 와이드 팬츠');}
 assert.equal(plan({searchQuery:'셔츠'},'invalid').links.length,5);
});
test('budget remains a visible condition but does not pollute merchant keyword searches',()=>{
 const p=plan({searchQuery:'5만 원 이하 회색 와이드 팬츠',budget:50000},'musinsa');assert.equal(p.query,'회색 와이드 팬츠');assert.equal(new URL(p.links[0].url).searchParams.get('keyword'),p.query);assert(p.budgetNote.includes('가격 필터'));
 assert.equal(plan({searchQuery:'50,000원 이하 노란 운동화'},'ably').query,'노란 운동화');
 const conversation=plan({searchQuery:'네이비 셔츠',budget:50000});assert(conversation.budgetNote.includes('50,000'));assert.equal(conversation.query,'네이비 셔츠');
});
test('direct links encode unusual keywords and manual stores do not claim keyword delivery',()=>{
 const query='브랜드 A & B 블랙/화이트 셔츠';
 for(const item of plan({searchQuery:query}).links){assert.equal(new URL(item.url).protocol,'https:');if(item.manual){assert(['zigzag','cm29'].includes(item.id));assert.equal(new URL(item.url).search,'');}else assert.equal(new URL(item.url).searchParams.get(item.id==='musinsa'?'keyword':'query'),query);}
});
