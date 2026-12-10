(()=>{
const form=document.getElementById('productLinkForm');if(!form)return;
const input=document.getElementById('productLinkUrl'),status=document.getElementById('productLinkStatus'),preview=document.getElementById('productLinkPreview');
const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
form.onsubmit=event=>{
 event.preventDefault();const p=ProductLink.create(input.value,PartnerCatalog.load());
 if(!p){status.textContent='검색 결과 페이지가 아닌, 개별 상품의 https 주소를 붙여넣어 주세요.';preview.hidden=true;return;}
 const icon=make('span','product-link-icon');icon.setAttribute('aria-hidden','true');
 icon.innerHTML=p.confirmedLink?DiscoveryIcons.render(p):'<svg viewBox="0 0 100 100" fill="none"><path d="M43 30a9 9 0 1 1 12 8c-4 2-5 5-5 9L19 65q-8 6 2 8h58q10-2 2-8L50 47" stroke="#718064" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
 const copy=make('div','product-link-copy');copy.append(make('small','',p.linkStore+(p.productNumber?' · '+p.productNumber:'')),make('h3','',p.title),make('p','',p.confirmedLink?'확인 목록의 정보를 채웠어요. 선택한 옵션과 같은지 확인해 주세요.':'상품명·옷 종류·색상·사이즈를 선택해 기본 형태로 입혀볼 수 있어요.'));
 const actions=make('div','product-link-actions'),bring=make('button','','피팅룸으로 가져오기');bring.type='button';bring.onclick=()=>FittingWardrobe.showImport(p);
 const source=make('a','','원본 상품 보기');source.href=p.url;source.target='_blank';source.rel='noopener noreferrer';actions.append(bring,source);
 preview.replaceChildren(icon,copy,actions);preview.hidden=false;status.textContent=p.confirmedLink?'상품 카드를 만들었어요.':'링크 카드를 만들었어요. 상품 사진·디자인·실측을 자동으로 가져온 결과는 아닙니다.';
};
})();
