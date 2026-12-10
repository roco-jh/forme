import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {handle} from '../worker/index.mjs';

test('anonymous application entry redirects to login and retains the requested route and search',async()=>{
 for(const path of ['/','/browse?q=navy%20shirt','/fitting-room?import=1','/photo-search','/saved','/partners','/index.html','/browse.html','/fitting.html','/today.html']){
  const r=await handle(new Request('https://forme.test'+path));assert.equal(r.status,302,path);
  const redirect=new URL(r.headers.get('Location'),'https://forme.test');assert.equal(redirect.pathname,'/account');assert.equal(redirect.searchParams.get('next'),path);assert.equal(r.headers.get('Cache-Control'),'no-store');
 }
});
test('login page and its assets remain reachable, while native identity opens the requested page',async()=>{
 const previous=globalThis.SITE_ASSETS;
 globalThis.SITE_ASSETS=new Map(['/index.html','/account.html','/signup.html','/shop.css'].map(path=>[path,{content:'test asset',type:path.endsWith('.css')?'text/css':'text/html'}]));
 try{
  assert.equal((await handle(new Request('https://forme.test/account?next=%2F'))).status,200);
  assert.equal((await handle(new Request('https://forme.test/signup'))).status,200);
  assert.equal((await handle(new Request('https://forme.test/shop.css'))).status,200);
  const signed=await handle(new Request('https://forme.test/',{headers:{'oai-authenticated-user-id':'member','oai-authenticated-user-email':'member@example.com'}}));assert.equal(signed.status,200);assert.equal(signed.headers.get('Cache-Control'),'no-store');
  assert.equal((await handle(new Request('https://forme.test/',{headers:{'oai-authenticated-user-id':'incomplete'}}))).status,302);
 }finally{if(previous===undefined)delete globalThis.SITE_ASSETS;else globalThis.SITE_ASSETS=previous;}
});
const accountCode=await readFile(new URL('../web/account.js',import.meta.url),'utf8');
async function account(next,user=null){
 const nodes=Object.fromEntries(['accountSignIn','accountStart','accountStatus','accountSignedIn','accountSignedOut','accountName','accountEmail'].map(id=>[id,{hidden:id==='accountSignedIn',textContent:'',href:''}]));
 const ctx=vm.createContext({URL,URLSearchParams,location:{origin:'https://forme.test',search:'?next='+encodeURIComponent(next)},document:{getElementById:id=>nodes[id],querySelectorAll:()=>[]},fetch:async()=>({ok:true,json:async()=>({user})})});
 vm.runInContext(accountCode,ctx);await new Promise(resolve=>setImmediate(resolve));return nodes;
}
test('sign in returns to the original page and shows a working start link for signed-in visitors',async()=>{
 const nodes=await account('/browse?q=navy%20shirt',{name:'회원',email:'member@example.com'});
 assert.equal(new URL(nodes.accountSignIn.href,'https://forme.test').searchParams.get('return_to'),'/browse?q=navy%20shirt');
 assert.equal(nodes.accountStart.href,'/browse?q=navy%20shirt');assert.equal(nodes.accountSignedIn.hidden,false);assert.equal(nodes.accountSignedOut.hidden,true);
});
test('login return targets cannot navigate to external sites or authentication loops',async()=>{
 for(const next of ['https://evil.example/','//evil.example/','/\\evil.example/','/account','/signin-with-chatgpt','/%2f%2fevil.example/','/browse\nLocation:evil']){
  const nodes=await account(next);assert.equal(nodes.accountStart.href,'/',next);assert.equal(new URL(nodes.accountSignIn.href,'https://forme.test').searchParams.get('return_to'),'/',next);
 }
});
