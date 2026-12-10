(()=>{
const $=id=>document.getElementById(id),make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
let busy=false,history=[],current=null;
const demoItem=(type,name,color)=>({type,name,color,query:'여성 '+name});
const demoResult={
 intro:'발표용 예시 · 장원영 분위기에서 영감을 받은 여성복 코디',
 note:'준비한 시연 예시입니다. 판매 여부와 가격은 쇼핑몰에서 확인해 주세요.',
 outfits:[
  {title:'핑크 로맨틱 프레피',reason:'연한 핑크에 아이보리를 이어 밝기를 맞추고, 검정 메리제인으로 색을 잡았어요.',items:[
   demoItem('sweater','연핑크 리본 반팔 니트','#d9b0b9'),
   demoItem('skirt','아이보리 하이웨이스트 플리츠 스커트','#e4dfcf'),
   demoItem('shoes','블랙 스트랩 메리제인','#252727'),
  ]},
  {title:'아이보리 트위드와 리본 플랫',reason:'트위드의 짜임과 진주 단추가 단정한 인상을 주고, 짧은 가디건으로 허리선을 살렸어요.',items:[
   demoItem('dress','아이보리 진주 단추 트위드 미니 원피스','#e4dfcf'),
   demoItem('jacket','파우더 핑크 크롭 가디건','#ddbdc6'),
   demoItem('shoes','아이보리 리본 플랫','#e7dece'),
  ]},
 ],
};
function say(role,text){const row=make('div','stylist-message '+role),who=make('span','stylist-who',role==='user'?'나':'FORME'),bubble=make('p','',text);row.append(who,bubble);$('styleMessages').append(row);while($('styleMessages').children.length>15)$('styleMessages').firstChild.remove();$('styleMessages').scrollTop=$('styleMessages').scrollHeight;}
function notice(text){$('styleStatus').textContent=text;}
function setBusy(value){busy=value;$('styleSubmit').disabled=value;$('styleReset').disabled=value;$('styleInput').disabled=value;document.querySelectorAll('[data-style-prompt]').forEach(b=>b.disabled=value);$('styleForm').setAttribute('aria-busy',String(value));$('styleSubmit').textContent=value?'생각 중':'추천받기';}
function sourceLink(item){const selected=$('styleShop').value,plan=ChatShopping.plan({searchQuery:item.query},selected),shop=plan.links[0],a=make('a','style-shop-link',shop.manual?shop.name+' 검색창':shop.name);a.href=shop.url;a.target='_blank';a.rel='noopener noreferrer';if(shop.manual)a.addEventListener('click',()=>{navigator.clipboard.writeText(item.query).then(()=>notice('검색어를 복사했어요. 판매처 검색창에 붙여넣어 주세요.')).catch(()=>notice('판매처 검색창에 입력해 주세요: '+item.query));});return a;}
function draw(){if(!current)return;$('styleEmpty').hidden=true;$('styleResults').hidden=false;$('styleResultIntro').textContent=current.intro;$('styleOutfits').replaceChildren(...current.outfits.map(outfit=>{const card=make('article','style-outfit'),head=make('header'),title=make('h3','',outfit.title);head.append(title,make('p','',outfit.reason));card.append(head);for(const item of outfit.items){const row=make('div','style-item'),icon=make('span','style-item-icon');icon.setAttribute('aria-hidden','true');icon.innerHTML=DiscoveryIcons.render({type:item.type,subtype:item.iconSubtype,color:item.color});const copy=make('div','style-item-copy');copy.append(make('h4','',item.name));const actions=make('div','style-item-actions'),browse=make('a','style-browse-link','포르메 상품 목록 검색');browse.href='/browse?q='+encodeURIComponent(item.query);actions.append(sourceLink(item),browse);copy.append(actions);row.append(icon,copy);card.append(row);}return card;}));$('styleResultNote').textContent=current.note;}
async function send(raw){
 const text=raw.trim();
 if(!text||busy)return;
 if(text.length>800){notice('800자 이내로 입력해 주세요.');return;}
 setBusy(true);
 notice('요청에 맞는 코디를 고르고 있어요.');
 const messages=[...history,{role:'user',content:text}];
 try{
  const response=await fetch('/api/style-recommendation',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages})});
  const data=await response.json();
  if(!response.ok){notice(data.error||'AI 추천을 불러오지 못했어요.');return;}
  say('user',text);
  say('assistant',data.intro);
  const summary=[data.intro,...data.outfits.map(outfit=>outfit.items.map(item=>item.name).join(', '))].join('\n');
  history=[...messages,{role:'assistant',content:summary.slice(0,800)}].slice(-6);
  $('styleInput').value='';
  current=data;
  draw();
  notice('');
 }catch{
  notice('AI 추천에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.');
 }finally{
  setBusy(false);
  $('styleInput').focus({preventScroll:true});
 }
}
$('styleForm').onsubmit=e=>{e.preventDefault();send($('styleInput').value);};$('styleInput').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send(e.currentTarget.value);}};
document.querySelectorAll('[data-style-prompt]').forEach(b=>b.onclick=()=>send(b.dataset.stylePrompt));$('styleShop').onchange=draw;
$('styleReset').onclick=()=>{if(busy)return;history=[];current=null;$('styleInput').value='';$('styleMessages').replaceChildren();$('styleResults').hidden=true;$('styleEmpty').hidden=false;welcome();notice('스타일 조건을 초기화했어요.');};
function welcome(){say('assistant','어떤 분위기로 입고 싶으세요?\n좋아하는 스타일이나 오늘의 일정을 알려주세요.');}welcome();
if(new URLSearchParams(location.search).get('demo')==='1'){
 document.querySelector('.stylist-chat-head strong').textContent='발표용 코디 예시';
 $('styleForm').hidden=true;
 $('styleReset').hidden=true;
 document.querySelectorAll('[data-style-prompt]').forEach(button=>button.hidden=true);
 $('styleMessages').replaceChildren();
 say('user','장원영 분위기에 어울리는 여성복 코디 추천해줘');
 say('assistant','리본 니트와 플리츠 스커트, 트위드 원피스 코디를 준비했어요.');
 current=demoResult;
 draw();
}
})();
