import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
const values=new Map(),ctx=vm.createContext({URL,localStorage:{getItem:key=>values.get(key)||null,setItem:(key,value)=>values.set(key,value)}});
for(const file of ['garment-fit.js','partner-data.js','chat-engine.js','discovery-data.js','fitting-wardrobe.js','product-link.js'])vm.runInContext(await readFile(new URL('../web/'+file,import.meta.url),'utf8'),ctx);
const links=ctx.ProductLink;
test('an unfamiliar product URL creates a source-labelled card without invented clothing information',()=>{
 const p=links.create('https://www.musinsa.com/products/6234015');assert(p);assert.equal(p.linkStore,'무신사');assert.equal(p.productNumber,'6234015');assert.equal(p.requiresDetails,true);assert.equal(p.confirmedLink,false);
 for(const key of ['type','category','color','image','price','width','length','size'])assert.equal(p[key],undefined,key);
 assert(p.title.includes('6234015'));
});
test('registered catalog facts are used only for a matching product and selected options are preserved',()=>{
 const p=links.create('https://www.musinsa.com/products/3765057?utm_source=share');assert(p.confirmedLink);assert.equal(p.type,'shirt');assert.equal(p.requiresDetails,false);assert(p.title.includes('그레이'));
 const option=links.create('https://www.musinsa.com/products/3765057?size=XL');assert.equal(option.confirmedLink,false);assert.equal(new URL(option.url).searchParams.get('size'),'XL');
 assert.equal(links.create('https://store.musinsa.com/app/goods/6234015').url,'https://www.musinsa.com/products/6234015');
 assert.equal(links.create('마음에 든 상품 https://www.musinsa.com/products/6234015').productNumber,'6234015');
});
test('invalid, private, executable and search-list addresses cannot become product cards',()=>{
 for(const url of ['javascript:alert(1)','http://example.com/item','https://user:pass@example.com/item','https://localhost/item','https://test.localhost/item','https://10.0.0.1/item','https://127.0.0.1/item','https://test.internal/item','https://www.musinsa.com/search/goods?keyword=셔츠','https://www.musinsa.com/','https://mobile.a-bly.com/search/search-result?query=셔츠','not a link'])assert.equal(links.create(url),null,url);
 assert(links.create('https://mobile.a-bly.com/goods/11831').confirmedLink);
});
test('an explicitly selected size enters the wardrobe with its source and estimated-pattern provenance',()=>{
 const p=links.create('https://www.musinsa.com/products/6234015');
 const initial={id:'browse:link-test',origin:'browse-import-v1',name:'내가 고른 바지',url:p.url,brand:p.brand,category:'bottom',kind:'wide',color:'#222222'};
 const g=ctx.FittingWardrobe.resize(initial,'XL');assert(g);assert.equal(g.size,'XL');assert.equal(g.url,p.url);assert.equal(g.sizeMode,'preset');assert.equal(g.provided.length,0);
 ctx.FittingWardrobe.save(g);const restored=ctx.FittingWardrobe.load()[0];assert.equal(restored.name,'내가 고른 바지');assert.equal(restored.category,'bottom');assert.equal(restored.url,p.url);assert.equal(restored.color,'#222222');values.clear();
});
