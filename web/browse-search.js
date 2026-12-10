(()=>{
const stores={all:'전체 사이트',musinsa:'무신사',uniqlo:'유니클로',ably:'에이블리',zigzag:'지그재그',cm29:'29CM',partner:'등록 외부 상품'};
function plan(state={},store='all',partners=[],order='relevance'){
 const selected=Object.hasOwn(stores,store)?store:'all',query=DiscoveryCatalog.links(state).query;
 const seen=new Set(),products=DiscoveryCatalog.matchSearch(state,selected==='partner'?'partner':'all',partners,order).filter(p=>{
  if(!['all','partner'].includes(selected)&&p.store!==stores[selected])return false;
  const url=DiscoveryCatalog.safeUrl(p.url);if(!url||seen.has(url))return false;seen.add(url);return true;
 });
 return {query,products,store:stores[selected],links:DiscoveryCatalog.links(state).items};
}
globalThis.BrowseSearch={plan,stores};
})();
