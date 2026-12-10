(()=>{
const sites=[['all','전체'],['musinsa','무신사'],['ably','에이블리'],['zigzag','지그재그'],['cm29','29CM'],['naver','네이버 쇼핑']];
const ids=['musinsa','naver','ably','zigzag','cm29'];
function plan(state={},selected='all'){
 const original=DiscoveryCatalog.links(state).query;
 const budgetPattern=/\d[\d,]*(?:\.\d+)?\s*(?:만\s*원|천\s*원|원)\s*(?:이하|미만|이내|까지|이상|초과)?/g;
 const priceTerms=original.match(budgetPattern)||[];
 const query=original.replace(budgetPattern,' ').replace(/\s+/g,' ').trim()||DiscoveryCatalog.terms({...state,budget:null}).join(' ')||'의류';
 const chosen=sites.some(([id])=>id===selected)?selected:'all';
 const links=DiscoveryCatalog.links({searchQuery:query}).items.map((link,i)=>({...link,id:ids[i]})).filter(x=>chosen==='all'||x.id===chosen);
 const budgetNote=priceTerms.length?'가격 조건 '+priceTerms.join(' · '):state.budget?'예산 '+Number(state.budget).toLocaleString('ko-KR')+'원 이하':'';
 return {query,links,selected:chosen,budgetNote:budgetNote?budgetNote+' · 판매처에서 가격 필터를 설정해 주세요.':''};
}
function render(container,result,notify=()=>{}){
 const make=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e;};
 container.replaceChildren();container.className='chat-shopping';container.setAttribute('aria-label','쇼핑몰 검색 바로가기');
 const query=make('p',result.query);query.className='chat-shopping-query';container.append(query);
 const links=make('div','');links.className='chat-shopping-links';
 for(const item of result.links){const a=make('a',item.name.replace('에서 검색',item.manual?' 검색창':'에서 검색'));a.href=item.url;a.target='_blank';a.rel='noopener noreferrer';a.setAttribute('aria-label',item.name+' · '+result.query+(item.manual?' · 검색어 붙여넣기 필요':''));links.append(a);}
 container.append(links);
 if(result.links.some(x=>x.manual)){
  const copy=make('button','검색어 복사');copy.type='button';copy.onclick=async()=>{try{await navigator.clipboard.writeText(result.query);copy.textContent='복사했어요';notify('검색어를 복사했어요. 판매처 검색창에 붙여넣어 주세요.');}catch{notify('검색어를 직접 복사해 주세요: '+result.query);}};
  container.append(copy,make('small','지그재그·29CM는 검색창에서 검색어를 붙여넣어 주세요.'));
 }
 if(result.budgetNote)container.append(make('small',result.budgetNote));
 container.append(make('small','판매처의 검색 결과를 새 창에서 열어요.'));
}
globalThis.ChatShopping={sites,plan,render};
})();
