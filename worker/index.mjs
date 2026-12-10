// Local assets only: no outbound requests or paid model calls.
const policy="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-src 'none'; object-src 'none'; base-uri 'self'; form-action 'self'";
const headers={'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':policy};
// Only the photo tool may download public model/runtime files. No image upload endpoint.
const photoPolicy=policy.replace("img-src 'self' data:","img-src 'self' data: blob:").replace("script-src 'self'","script-src 'self' 'wasm-unsafe-eval' https://cdn.jsdelivr.net").replace("connect-src 'self'","connect-src 'self' https://cdn.jsdelivr.net https://huggingface.co https://*.huggingface.co https://*.hf.co")+"; worker-src 'self' blob:";
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{...headers,'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
const pages={'/':'/index.html','/browse':'/browse.html','/today':'/today.html','/photo-search':'/today.html','/account':'/account.html','/signup':'/signup.html','/saved':'/saved.html','/partners':'/partners.html','/fitting-room':'/fitting.html'};
async function membership(request,env){
 const id=request.headers.get('oai-authenticated-user-id'),email=request.headers.get('oai-authenticated-user-email');
 if(!id||!email)return json({error:'먼저 ChatGPT 계정을 연결해 주세요.'},401);
 if(!['GET','POST'].includes(request.method))return json({error:'지원하지 않는 요청입니다.'},405);
 if(!env.DB)return json({error:'회원 저장 기능을 준비하고 있어요. 잠시 후 다시 시도해 주세요.'},503);
 try{
  const read=()=>env.DB.prepare('SELECT nickname, created_at AS createdAt FROM forme_members WHERE user_id = ?').bind(id).first();
  if(request.method==='GET')return json({member:await read()});
  if(request.headers.get('Origin')!==new URL(request.url).origin)return json({error:'이 사이트에서 다시 가입해 주세요.'},403);
  if(!request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'입력 형식을 확인해 주세요.'},415);
  const reader=request.body?.getReader();if(!reader)return json({error:'닉네임을 입력해 주세요.'},400);
  let size=0,text='',decoder=new TextDecoder();
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>2048){await reader.cancel();return json({error:'입력 내용이 너무 깁니다.'},413);}text+=decoder.decode(value,{stream:true});}text+=decoder.decode();
  let data;try{data=JSON.parse(text);}catch{return json({error:'입력 내용을 확인해 주세요.'},400);}
  const nickname=typeof data?.nickname==='string'?data.nickname.normalize('NFKC').trim().replace(/\s+/g,' '):'';
  if(!/^[\p{L}\p{N} _.-]{2,20}$/u.test(nickname))return json({error:'닉네임은 2~20자의 글자·숫자·공백·밑줄·마침표·하이픈으로 입력해 주세요.'},400);
  await env.DB.prepare('INSERT INTO forme_members (user_id, nickname, created_at) VALUES (?, ?, ?) ON CONFLICT(user_id) DO NOTHING').bind(id,nickname,new Date().toISOString()).run();
  return json({member:await read()});
 }catch(error){console.error('Membership storage unavailable:',error?.message);return json({error:'회원 정보를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.'},503);}
}
async function handle(request,env={}){
 const u=new URL(request.url);
 if(u.pathname==='/api/membership')return membership(request,env);
 if(u.pathname==='/api/style-recommendation')return json({error:'AI 스타일 추천은 연결된 데스크탑 미리보기에서 이용할 수 있어요.'},503);
 if(u.pathname==='/api/account'){if(!['GET','HEAD'].includes(request.method))return json({error:'지원하지 않는 요청입니다.'},405);const id=request.headers.get('oai-authenticated-user-id'),email=request.headers.get('oai-authenticated-user-email');let name='';if(request.headers.get('oai-authenticated-user-full-name-encoding')==='percent-encoded-utf-8')try{name=decodeURIComponent(request.headers.get('oai-authenticated-user-full-name')||'');}catch{}return json({user:id&&email?{name:name||email,email}:null});}
 if(u.pathname.startsWith('/api/'))return json({error:'외부 상품 수집과 유료 AI API를 사용하지 않는 버전입니다. 자체 샘플 검색을 이용해 주세요.'},410);
 if(!['GET','HEAD'].includes(request.method))return json({error:'지원하지 않는 요청입니다.'},405);
 const path=pages[u.pathname]||u.pathname;
 const signedIn=!!(request.headers.get('oai-authenticated-user-id')&&request.headers.get('oai-authenticated-user-email'));
 if(Object.values(pages).includes(path)&&!['/account.html','/signup.html'].includes(path)&&!signedIn){
  const returnTo=(u.pathname+u.search).slice(0,2048);
  return new Response(null,{status:302,headers:{...headers,'Location':'/account?next='+encodeURIComponent(returnTo),'Cache-Control':'no-store'}});
 }
 const asset=typeof SITE_ASSETS==='undefined'?null:SITE_ASSETS.get(path);if(!asset)return new Response('Not found',{status:404,headers});
 const content=request.method==='HEAD'?null:asset.binary?Uint8Array.from(atob(asset.content),c=>c.charCodeAt(0)):asset.content;
 return new Response(content,{headers:{...headers,'Content-Security-Policy':['/today.html','/photo-worker.js'].includes(path)?photoPolicy:policy,'Content-Type':asset.type,'Cache-Control':path.endsWith('.html')?'no-store':'no-cache'}});
}
export {handle};
export default {fetch:handle};
