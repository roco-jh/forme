import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import {handle} from '../worker/index.mjs';
const schema=await readFile(new URL('../drizzle/0000_brainy_spencer_smythe.sql',import.meta.url),'utf8');
function database(){const db=new DatabaseSync(':memory:');db.exec(schema);return {db,env:{DB:{prepare(sql){const statement=db.prepare(sql);return {bind(...args){return {first:async()=>statement.get(...args)||null,run:async()=>{statement.run(...args);return {success:true};}};}};}}}};}
function request(method='GET',data,overrides={}){const headers={'oai-authenticated-user-id':'member-1','oai-authenticated-user-email':'member@example.com',...overrides};if(method==='POST'){headers.Origin??='https://forme.test';headers['Content-Type']??='application/json';}return new Request('https://forme.test/api/membership',{method,headers,...(data===undefined?{}:{body:JSON.stringify(data)})});}
test('membership persists in the database, is bound to native identity and does not expose identity keys',async()=>{
 const {db,env}=database();try{
  assert.equal((await (await handle(request(),env)).json()).member,null);
  const first=await handle(request('POST',{nickname:'포르메 회원',user_id:'another-user',email:'spoof@example.com'}),env);assert.equal(first.status,200);const {member}=await first.json();assert.equal(member.nickname,'포르메 회원');assert(!JSON.stringify(member).includes('member-1'));assert(!JSON.stringify(member).includes('@'));assert(!Number.isNaN(Date.parse(member.createdAt)));
  const stored=await handle(request(),env);assert.equal((await stored.json()).member.nickname,'포르메 회원');assert.equal(stored.headers.get('Cache-Control'),'no-store');
  assert.equal((await (await handle(request('GET',undefined,{'oai-authenticated-user-id':'member-2'}),env)).json()).member,null);
  await handle(request('POST',{nickname:'중복 요청'}),env);assert.equal(db.prepare('SELECT count(*) AS n FROM forme_members').get().n,1);assert.equal((await (await handle(request(),env)).json()).member.nickname,'포르메 회원');
 }finally{db.close();}
});
test('registration rejects missing authentication, cross-site writes, invalid names and oversized bodies',async()=>{
 const {db,env}=database();try{
  assert.equal((await handle(new Request('https://forme.test/api/membership',{method:'POST'}),env)).status,401);
  assert.equal((await handle(request('POST',{nickname:'회원'},{Origin:'https://evil.example'}),env)).status,403);
  for(const nickname of ['','한','가'.repeat(21),'<script>','!!!'])assert.equal((await handle(request('POST',{nickname}),env)).status,400,nickname);
  assert.equal((await handle(request('POST',{nickname:'가'.repeat(2200)}),env)).status,413);
  assert.equal((await handle(request('PATCH'),env)).status,405);
  assert.equal((await handle(request('POST',{nickname:'정상회원'},{'Content-Type':'text/plain'}),env)).status,415);
  assert.equal(db.prepare('SELECT count(*) AS n FROM forme_members').get().n,0);
 }finally{db.close();}
});
test('missing storage never reports a successful registration',async()=>{const response=await handle(request('POST',{nickname:'회원'}),{});assert.equal(response.status,503);assert.equal((await response.json()).member,undefined);});
