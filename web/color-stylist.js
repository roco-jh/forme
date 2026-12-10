/* Original editorial color pairings. Weather is chosen by the visitor. */
(()=>{
const colors={ivory:['아이보리','#e9e6dc'],white:['화이트','#f5f5f0'],navy:['네이비','#344254'],charcoal:['차콜','#505254'],gray:['그레이','#a5a6a2'],blue:['스카이 블루','#a9c8d8'],denim:['인디고','#526d86'],pink:['더스티 핑크','#d4afb4'],sage:['세이지 그린','#a6b3a0'],cream:['크림','#e5d9bd'],brown:['브라운','#796455'],beige:['베이지','#c4b597'],yellow:['버터 옐로우','#e7d59c'],burgundy:['버건디','#80525a'],black:['블랙','#343537'],lavender:['라벤더','#b8afcc']};
const moods={calm:'차분한 날',fresh:'기분 좋은 날',bold:'활기찬 날',cozy:'편안한 날',neat:'집중하는 날'},weathers={sunny:'맑음',cloudy:'흐림',rain:'비',snow:'눈'};
const rows=[
 ['quiet','아이보리와 짙은 네이비','ivory','navy',['calm','neat'],['sunny','cloudy'],'all','부드러운 밝은색과 짙은 하의로 대비를 정돈했어요.'],
 ['soft-gray','가볍게, 블루와 그레이','blue','gray',['calm','fresh'],['sunny','cloudy'],'warm','맑은 블루에 차분한 그레이를 더한 조합이에요.'],
 ['sage-day','세이지의 편안한 균형','sage','cream',['calm','cozy'],['sunny','cloudy'],'all','채도를 낮춘 그린과 크림으로 부드럽게 연결했어요.'],
 ['pink-denim','핑크 한 스푼, 인디고','pink','denim',['fresh','cozy'],['sunny','cloudy'],'all','부드러운 핑크에 익숙한 데님 색을 짝지었어요.'],
 ['butter','버터 옐로우의 포인트','yellow','charcoal',['fresh','bold'],['sunny','rain'],'warm','옐로우를 포인트로 두고 하의는 차분하게 잡았어요.'],
 ['lavender','라벤더와 차콜','lavender','charcoal',['fresh','bold'],['cloudy','snow'],'all','은은한 보랏빛과 짙은 회색의 대비가 중심이에요.'],
 ['berry','깊이 있는 버건디','burgundy','gray',['bold','neat'],['cloudy','rain','snow'],'cold','깊은 버건디에 중간 톤의 회색을 더했어요.'],
 ['clear','선명한 화이트와 블랙','white','black',['neat','bold'],['sunny','rain'],'all','명확한 밝기 대비로 간결하게 맞춘 조합이에요.'],
 ['warm-brown','크림과 브라운의 온도','cream','brown',['cozy','calm'],['cloudy','snow'],'cold','따뜻한 계열의 두 색을 서로 다른 밝기로 연결했어요.'],
 ['navy-beige','단정한 네이비와 베이지','navy','beige',['neat','calm'],['sunny','cloudy'],'all','네이비의 깊이에 베이지의 부드러움을 더했어요.'],
 ['rain-blue','블루와 짙은 네이비','blue','navy',['fresh','neat'],['rain','cloudy'],'all','같은 블루 계열 안에서 밝기를 달리한 조합이에요.'],
 ['rain-sage','비 오는 날의 세이지','sage','charcoal',['calm','cozy'],['rain'],'all','차분한 그린을 중심으로 짙은 하의를 연결했어요.'],
 ['winter-pink','핑크와 브라운의 여유','pink','brown',['cozy','fresh'],['snow','cloudy'],'cold','연한 핑크와 브라운을 부드러운 대비로 엮었어요.'],
 ['winter-mono','밝고 깊은 겨울 무채색','gray','black',['neat','calm'],['snow','rain'],'cold','회색과 검정의 톤 차이로 실루엣에 집중하는 조합이에요.'],
 ['sun-white','산뜻한 화이트와 베이지','white','beige',['fresh','neat'],['sunny'],'warm','밝은 두 색을 사용해 가벼운 인상을 제안해요.'],
 ['bold-sage','버건디와 세이지','burgundy','sage',['bold'],['sunny','cloudy'],'all','두 가지 색을 즐기고 싶은 날을 위한 배색이에요.'],
 ['cloud-cream','흐린 날의 크림과 인디고','cream','denim',['cozy','fresh'],['cloudy','rain'],'all','밝은 크림을 중심으로 데님 색을 편안하게 연결했어요.'],
 ['snow-ivory','아이보리와 차콜의 균형','ivory','charcoal',['neat','cozy'],['snow'],'cold','아이보리와 짙은 회색으로 대비를 차분하게 정리했어요.']
];
const palettes=rows.map(([id,title,top,bottom,moods,weathers,temperature,reason])=>({id,title,top:{key:top,name:colors[top][0],hex:colors[top][1]},bottom:{key:bottom,name:colors[bottom][0],hex:colors[bottom][1]},moods,weathers,temperature,reason}));
function normalize(input={}){input=input&&typeof input==='object'?input:{};const raw=input.temperature,n=raw===null||raw===undefined||String(raw).trim()===''?null:Number(raw);return {mood:Object.hasOwn(moods,input.mood)?input.mood:'calm',weather:Object.hasOwn(weathers,input.weather)?input.weather:'cloudy',temperature:Number.isFinite(n)&&n>=-30&&n<=45?n:null}}
function recommend(input){const state=normalize(input),band=state.temperature===null?'all':state.temperature>=25?'warm':state.temperature<=10?'cold':'all';return palettes.map(p=>({...p,score:(p.moods.includes(state.mood)?6:0)+(p.weathers.includes(state.weather)?5:0)+(band!=='all'&&p.temperature===band?4:0)+(p.temperature==='all'?1:0)})).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)).slice(0,3)}
function note(input){const s=normalize(input),weather={sunny:'맑은 날의 분위기에서 고른 배색이에요.',cloudy:'흐린 날에는 밝기 차이가 있는 조합도 살펴보세요.',rain:'비가 오는 날에는 색과 함께 젖었을 때 관리하기 쉬운 소재도 확인해 보세요.',snow:'눈 오는 날에는 색 조합에 어울리는 따뜻한 겉옷과 신발도 함께 골라보세요.'}[s.weather],temperature=s.temperature===null?'':s.temperature>=25?' 더운 날에는 통기성 있는 소재도 함께 고려해 주세요.':s.temperature<=10?' 쌀쌀한 날에는 같은 배색의 니트와 겉옷으로 응용해 보세요.':'';return weather+temperature}
function search(color,category,temperature){const garment=category==='bottom'?'바지':temperature!==null&&temperature<=10?'니트':temperature!==null&&temperature>=25?'반팔 티셔츠':'셔츠';return '/browse?q='+encodeURIComponent(color.name+' '+garment)+'#chatResults'}
globalThis.ColorStylist={moods,weathers,palettes,normalize,recommend,note,search};
})();
