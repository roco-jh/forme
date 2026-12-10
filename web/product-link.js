(()=>{
const stores=[['musinsa.com','무신사'],['a-bly.com','에이블리'],['zigzag.kr','지그재그'],['29cm.co.kr','29CM'],['uniqlo.com','유니클로']];
function normalize(raw){
 if(typeof raw!=='string'||raw.length>4096)return null;
 const match=raw.trim().match(/https:\/\/[^\s<>"']+/);if(!match)return null;
 const safe=DiscoveryCatalog.safeUrl(match[0].replace(/[),。]+$/,''));if(!safe)return null;
 const u=new URL(safe),store=stores.find(([domain])=>u.hostname===domain||u.hostname.endsWith('.'+domain));
 if(/(^|\.)(local|localhost|internal)$/.test(u.hostname))return null;
 if(/(?:^|\/)(?:search|category|ranking|cart|login)(?:\/|$)/i.test(u.pathname))return null;
 if(store?.[0]==='musinsa.com'){
  const id=u.pathname.match(/^\/(?:products|goods|app\/goods)\/(\d+)\/?$/)?.[1];if(!id)return null;
  u.hostname='www.musinsa.com';u.pathname='/products/'+id;
 }
 for(const key of [...u.searchParams.keys()])if(/^utm_|^(?:gclid|fbclid)$/i.test(key))u.searchParams.delete(key);
 u.hash='';
 const id=u.pathname.match(/(?:products|goods)\/([A-Za-z0-9_-]+)/)?.[1]||[...u.searchParams].find(([key])=>/^(?:goodsNo|productId|itemId)$/i.test(key))?.[1]||'';
 if(u.pathname==='/'&&!id)return null;
 return {url:u.href,store:store?.[1]||u.hostname.replace(/^www\./,''),productNumber:/^[A-Za-z0-9_-]{1,64}$/.test(id)?id:''};
}
function create(raw,partners=[]){
 const parsed=normalize(raw);if(!parsed)return null;
 const known=[...partners,...DiscoveryCatalog.products].find(p=>normalize(p.url)?.url===parsed.url);
 if(known)return {...known,url:parsed.url,linkStore:parsed.store,productNumber:parsed.productNumber,requiresDetails:false,confirmedLink:true};
 return {...parsed,linkStore:parsed.store,title:parsed.store+' 상품'+(parsed.productNumber?' '+parsed.productNumber:''),brand:parsed.store,source:'link',requiresDetails:true,confirmedLink:false};
}
globalThis.ProductLink={normalize,create};
})();
