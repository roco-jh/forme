// Local QA only. This file is outside the published checkout and never shipped.
import http from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {readFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
await import('./build-worker.mjs');
const worker=(await import('./dist/server/index.js')).default;
await mkdir(new URL('./.sites-runtime/',import.meta.url),{recursive:true});
const db=new DatabaseSync(fileURLToPath(new URL('./.sites-runtime/local-preview.sqlite',import.meta.url)));
if(!db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='forme_members'").get())db.exec(await readFile(new URL('./drizzle/0000_brainy_spencer_smythe.sql',import.meta.url),'utf8'));
const runtime={DB:{prepare(sql){const stmt=db.prepare(sql);return {bind(...values){return {first:async()=>stmt.get(...values)||null,run:async()=>{stmt.run(...values);return {success:true};}};}};}}};
async function serve(req,res){try{
 const port=req.socket.localPort,headers=new Headers(req.headers);
 if(port===4204){headers.set('oai-authenticated-user-id','local-signup-qa');headers.set('oai-authenticated-user-email','qa@example.test');}
 const options={method:req.method,headers};if(!['GET','HEAD'].includes(req.method)){options.body=req;options.duplex='half';}
 const response=await worker.fetch(new Request('http://127.0.0.1:'+port+req.url,options),runtime,{});
 res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
}catch(error){console.error(error);res.writeHead(500).end('QA failed');}}
for(const port of [4203,4204])http.createServer(serve).listen(port,'127.0.0.1',()=>console.log('Signup QA '+(port===4203?'anonymous':'authenticated')+': http://127.0.0.1:'+port+'/signup'));
