import http from 'node:http';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
await import('./build-worker.mjs');
const worker=(await import(pathToFileURL(resolve('dist/server/index.js')))).default;
const runtime={};
const port=Number(process.env.PREVIEW_PORT||4173);
const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://127.0.0.1:'+port);
    const options={method:req.method,headers:req.headers};if(!['GET','HEAD'].includes(req.method)){options.body=req;options.duplex='half'}
    const response=await worker.fetch(new Request(url,options),runtime,{});
    res.writeHead(response.status,Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  }catch(error){console.error(error);res.writeHead(500,{'Content-Type':'text/plain'}).end('Local preview failed')}
});
server.listen(port,'127.0.0.1',()=>console.log('Local: http://127.0.0.1:'+port));
