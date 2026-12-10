/* Original FORME outfit recipes. No model, API, live product search, or celebrity endorsement. */
(()=>{
const palettes={화이트:'#f3f2eb',아이보리:'#e4dfcf',블랙:'#252727',그레이:'#929691',네이비:'#26354b',블루:'#58799d',진청:'#314b6d',베이지:'#cbbda4',브라운:'#79604d',핑크:'#d9b0b9',노란색:'#e8cb60',레드:'#b85348',그린:'#71836b',라벤더:'#b2a0c4'};
const profiles={
 relaxed:{title:'편안한 데일리',words:/편한|편안|캐주얼|데일리|해린|haerin|뉴진스|newjeans/i,looks:[[['tee','여유 있는 화이트 티셔츠','화이트'],['pants','진청 와이드 데님','진청'],['shoes','화이트 스니커즈','화이트']],[['shirt','블루 스트라이프 셔츠','블루'],['pants','그레이 스트레이트 팬츠','그레이'],['shoes','블랙 스니커즈','블랙']]],reason:'기본 상의와 여유 있는 바지로 편안한 실루엣을 맞췄어요.'},
 minimal:{title:'차분한 미니멀',words:/미니멀|차분|깔끔|무채색|심플/,looks:[[['sweater','그레이 라운드 니트','그레이'],['pants','블랙 스트레이트 슬랙스','블랙'],['shoes','블랙 로퍼','블랙']],[['shirt','아이보리 레귤러 셔츠','아이보리'],['pants','네이비 와이드 슬랙스','네이비'],['shoes','화이트 스니커즈','화이트']]],reason:'색을 적게 쓰고 상하의의 밝기 차이로 균형을 잡았어요.'},
 neat:{title:'단정한 코디',words:/단정|발표|출근|면접|격식|오피스|프레피/,looks:[[['shirt','화이트 레귤러 셔츠','화이트'],['pants','네이비 스트레이트 슬랙스','네이비'],['shoes','블랙 로퍼','블랙']],[['sweater','베이지 브이넥 니트','베이지'],['pants','그레이 테이퍼드 슬랙스','그레이'],['shoes','브라운 로퍼','브라운']]],reason:'셔츠·니트와 정돈된 바지로 차분하게 조합했어요.'},
 sporty:{title:'가벼운 스포티',words:/스포티|운동|활동|스트리트|힙/,looks:[[['tee','그레이 맨투맨','그레이'],['pants','블랙 조거 팬츠','블랙'],['shoes','화이트 러닝화','화이트']],[['jacket','네이비 바람막이','네이비'],['pants','그레이 트레이닝 팬츠','그레이'],['shoes','그레이 운동화','그레이']]],reason:'움직이기 편한 상하의와 운동화로 맞췄어요.'},
 soft:{title:'부드러운 색 조합',words:/로맨틱|러블리|부드러운|페미닌|장원영|wonyoung|원영/i,looks:[[['sweater','핑크 라운드 니트','핑크'],['pants','아이보리 스트레이트 팬츠','아이보리'],['shoes','베이지 로퍼','베이지']],[['jacket','아이보리 니트 가디건','아이보리'],['pants','블루 스트레이트 데님','블루'],['shoes','화이트 스니커즈','화이트']]],reason:'부드러운 색상의 상의에 밝은 하의를 이어 자연스럽게 맞췄어요.'},
 chic:{title:'담백한 포인트',words:/시크|제니|jennie|포인트/i,looks:[[['tee','블랙 슬림 티셔츠','블랙'],['pants','블루 와이드 데님','블루'],['shoes','블랙 로퍼','블랙']],[['jacket','그레이 숏 가디건','그레이'],['pants','블랙 스트레이트 슬랙스','블랙'],['shoes','화이트 스니커즈','화이트']]],reason:'간결한 기본 조합에 상하의 핏의 차이로 포인트를 줬어요.'},
};
const people=[{name:'해린',aliases:/해린|haerin|뉴진스|newjeans/i,profile:'relaxed'},{name:'제니',aliases:/제니|jennie/i,profile:'chic'},{name:'장원영',aliases:/장원영|wonyoung|원영/i,profile:'soft'}];
const typeTerms=[['coat',/코트/],['jacket',/패딩|가디건|재킷|자켓|겉옷|바람막이/],['sweater',/니트|스웨터|맨투맨/],['tee',/티셔츠|티\s*셔츠|반팔/],['shirt',/셔츠|남방/],['pants',/바지|팬츠|데님|슬랙스/],['shoes',/신발|운동화|스니커즈|로퍼/],['hat',/모자|비니|볼캡/],['gloves',/장갑/]];
function recommend(raw,prior={}){
 const text=String(raw||'').trim().slice(0,800);if(!text)return null;
 let person=people.find(p=>p.aliases.test(text));let profile=person?.profile;for(const [id,p]of Object.entries(profiles))if(p.words.test(text)&&(!person||!['relaxed','soft','chic'].includes(id)))profile=id;
 profile=profile||prior.profile||'relaxed';let base=profiles[profile];
 const personHint=text.match(/([가-힣A-Za-z]{2,18})\s*(?:처럼|같은\s*(?:스타일|분위기))/)?.[1];const unknown=!!personHint&&!person&&!/편안|미니멀|단정|캐주얼|시크|스포티|로맨틱|부드러운|깔끔|편한/.test(personHint);
 if(unknown){profile='relaxed';base=profiles.relaxed;}
 const color=Object.keys(palettes).find(c=>text.includes(c))||(/검정|검은|검정색/.test(text)?'블랙':/흰색|흰 |흰셔츠/.test(text)?'화이트':/노란|노랑|옐로/.test(text)?'노란색':/빨간|빨강/.test(text)?'레드':/보라|퍼플/.test(text)?'라벤더':null);
 let preferred=typeTerms.find(([,r])=>r.test(text))?.[0]||null;const direct=!!preferred;
 if(!direct&&color)preferred=prior.preferred||'shirt';
 const retainedColor=color||(!person&&!profileChanged(prior,profile)?prior.color:null),retainedType=preferred||(!person?prior.preferred:null);
 const season=/겨울|추운|춥|한파/.test(text)?'winter':/여름|더운|덥/.test(text)?'summer':/봄|가을|선선/.test(text)?'mild':prior.season;
 const budget=text.match(/(\d[\d,]*(?:\.\d+)?)\s*(만\s*원|천\s*원|원)\s*(이하|이내|미만|까지)?/);const budgetLabel=budget?budget[0]:prior.budget||'';
 const label=retainedType==='pants'?'바지':retainedType==='shoes'?'스니커즈':retainedType==='jacket'?'가디건':retainedType==='coat'?'코트':retainedType==='sweater'?'니트':retainedType==='tee'?'티셔츠':retainedType==='hat'?'볼캡':retainedType==='gloves'?'장갑':'셔츠';
 const outfits=profiles[profile].looks.map((look,index)=>{
  let items=look.map(([type,name,c])=>({type,name,color:palettes[c],query:name}));
  if(season==='winter'){items=items.map(i=>i.type==='tee'?{type:'sweater',name:'아이보리 라운드 니트',color:palettes.아이보리,query:'아이보리 라운드 니트'}:i);if(!items.some(i=>['coat','jacket'].includes(i.type)))items.unshift({type:'coat',name:index?'네이비 울 코트':'블랙 숏 패딩',color:index?palettes.네이비:palettes.블랙,query:index?'네이비 울 코트':'블랙 숏 패딩'});}
  if(season==='summer'){items=items.filter(i=>!['coat','jacket'].includes(i.type));items=items.map(i=>i.type==='sweater'?{type:'tee',name:'화이트 반팔 티셔츠',color:palettes.화이트,query:'화이트 반팔 티셔츠'}:i);}
  if(retainedType){const selectedColor=retainedColor||'화이트',style=/와이드/.test(text)?'와이드 ': /슬림/.test(text)?'슬림 ': /오버핏|루즈/.test(text)?'오버핏 ':'';const custom={type:retainedType,name:selectedColor+' '+style+label,color:palettes[selectedColor]||'#929691',query:selectedColor+' '+style+label};const top=['shirt','tee','sweater'];let at=items.findIndex(i=>i.type===retainedType||(top.includes(retainedType)&&top.includes(i.type))||(['jacket','coat'].includes(retainedType)&&['jacket','coat'].includes(i.type)));if(at<0)items.push(custom);else items[at]=custom;}
  return{title:index?'다르게 입어보기':base.title,reason:base.reason,items};
 });
 const name=person?.name||(!unknown&&!profileChanged(prior,profile)?prior.person:null);let intro=unknown?'‘'+personHint+'’의 가이드는 아직 없어요. 원하는 분위기를 알려주세요. 우선 편안한 기본 조합을 제안할게요.':name?'‘'+name+'’에서 영감받은 포르메 가이드로 제안해요. 실제 착용 상품을 확인한 결과는 아닙니다.':base.title+' 가이드로 두 가지 코디를 골랐어요. 색상이나 분위기를 이어서 바꿔보세요.';
 return{mode:'guide',intro,outfits,note:'포르메가 준비한 무료 스타일 가이드입니다. AI 자동 판단·실시간 상품 검색·동일 착용 상품 확인 기능은 아닙니다.',budgetNote:budgetLabel?budgetLabel+' · 판매처에서 가격 필터를 설정해 주세요.':'',matchedPerson:name||null,nextState:{profile,color:retainedColor,preferred:retainedType,season,budget:budgetLabel,person:unknown?null:name||null}};
}
function profileChanged(prior,profile){return prior.profile&&prior.profile!==profile;}
globalThis.FormeStyleGuide={recommend,profiles:Object.keys(profiles),people:people.map(p=>p.name)};
})();
