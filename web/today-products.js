(()=>{
function select(palette,temperature,partners=[]){
 return [['top','상의'],['bottom','하의']].map(([category,label])=>{
  const browse=ColorStylist.search(palette[category],category,temperature),query=new URL(browse,'https://forme.example').searchParams.get('q');
  const normalize=s=>s.toLowerCase().replace(/\s+/g,''),shade=normalize(palette[category].name);
  const seen=new Set(),products=DiscoveryCatalog.matchSearch({searchQuery:query},'all',partners).filter(p=>{const url=DiscoveryCatalog.safeUrl(p.url);if(!url||seen.has(url)||!normalize([p.title,...(p.tags||[])].join(' ')).includes(shade))return false;seen.add(url);return true}).slice(0,3);
  return {category,label,color:palette[category],query,browse,products,links:DiscoveryCatalog.links({searchQuery:query}).items};
 });
}
globalThis.TodayProducts={select};
})();
