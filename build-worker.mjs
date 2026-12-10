import {readFile,mkdir,writeFile,readdir} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {createHash} from 'node:crypto';
const root=resolve(import.meta.dirname);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.txt':'text/plain; charset=utf-8','.json':'application/json','.gz':'application/gzip','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp'};
const assets=[];
async function collect(dir=''){
for(const entry of (await readdir(resolve(root,'web',dir),{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))){
  const name=dir?dir+'/'+entry.name:entry.name;
  if(entry.isDirectory()){await collect(name);continue}
  if(!mime[extname(name)])throw new Error(`Unexpected web asset: ${name}`);
  const binary=['.gz','.jpg','.png','.webp'].includes(extname(name));
  let content=await readFile(resolve(root,'web',name),binary?undefined:'utf8');
  if(binary)content=content.toString('base64');
  if(name==='fitting.html')content=content.replace('<!-- catalog-dialog -->',await readFile(resolve(root,'web/catalog-dialog.html'),'utf8'));
  assets.push(['/'+name,{type:mime[extname(name)],content,binary}]);
}
}
await collect();
// Changed scripts and styles get new URLs, even in browsers with an older cached response.
const revisions=new Map(assets.filter(([name])=>/\.(js|css)$/.test(name)).map(([name,asset])=>[name,createHash('sha256').update(asset.content).digest('hex').slice(0,12)]));
for(const [name,asset] of assets)if(name.endsWith('.html'))asset.content=asset.content.replace(/\b(src|href)=(['"])(\/[^'"?#]+\.(?:js|css))\2/g,(all,attr,quote,url)=>revisions.has(url)?`${attr}=${quote}${url}?v=${revisions.get(url)}${quote}`:all);
const server=await readFile(resolve(root,'worker/index.mjs'),'utf8');
const manifestSource=await readFile(resolve(root,'.openai/hosting.json'),'utf8').catch(error=>{
  if(error.code!=='ENOENT')throw error;
  return null;
});
await mkdir(resolve(root,'dist/server'),{recursive:true});
await writeFile(resolve(root,'dist/server/index.js'),`const SITE_ASSETS=new Map(${JSON.stringify(assets)});\n${server}`);
if(manifestSource!==null){
  const manifest=JSON.parse(manifestSource);
  if(manifest.static)throw new Error('Worker publication must not declare a static directory');
  await mkdir(resolve(root,'dist/.openai'),{recursive:true});
  await writeFile(resolve(root,'dist/.openai/hosting.json'),JSON.stringify(manifest,null,2)+'\n');
}
console.log(`Built Worker with ${assets.length} embedded assets`);
