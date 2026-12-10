(()=>{
  function artwork(kind,color='#653b48',background='#ededed'){
    const paths={tee:'M145 95L85 130L112 188L145 172V330H275V172L308 188L335 130L275 95L240 82Q210 112 180 82Z',shirt:'M145 95L85 130L112 188L145 172V330H275V172L308 188L335 130L275 95L240 82L210 108L180 82Z',sweater:'M145 95L91 123L58 283L98 294L145 177V330H275V177L322 294L362 283L329 123L275 95L240 82Q210 107 180 82Z',pants:'M140 82H280L290 333H226L210 175L194 333H130Z'};
    return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 460"><rect width="420" height="460" fill="${background}"/><ellipse cx="210" cy="374" rx="112" ry="12" fill="#211a1a" opacity=".07"/><path d="${paths[kind]||paths.tee}" fill="${color}" stroke="#211a1a" stroke-opacity=".2" stroke-width="2"/>${kind==='pants'?'<path d="M140 102H280M210 83V169" stroke="#fff" stroke-opacity=".25"/>':kind==='shirt'?'<path d="M210 108V329M180 82L171 120L210 108L249 120L240 82" stroke="#fff" stroke-opacity=".35"/><g fill="#e5dce0"><circle cx="210" cy="152" r="2"/><circle cx="210" cy="190" r="2"/><circle cx="210" cy="228" r="2"/><circle cx="210" cy="266" r="2"/></g>':'<path d="M150 314H270" stroke="#fff" stroke-opacity=".15"/>'}<text x="210" y="425" text-anchor="middle" font-family="sans-serif" font-size="12" letter-spacing="3" fill="#7b7b7b">FORME ORIGINAL</text></svg>`);
  }
  const definitions=[
    ['tee-wine','와인 릴랙스드 티셔츠','tee','#653b48',['와인','버건디','데일리','캐주얼','편한','여유','티셔츠','반팔'],56,70,23],
    ['tee-ivory','아이보리 베이직 티셔츠','tee','#ded8ca',['아이보리','흰색','화이트','기본','데일리','캐주얼','티셔츠','반팔'],51,67,21],
    ['tee-navy','네이비 오버핏 티셔츠','tee','#29374e',['네이비','남색','여유','오버핏','캐주얼','티셔츠','반팔'],61,74,26],
    ['shirt-navy','네이비 스탠다드 셔츠','shirt','#34435c',['네이비','남색','차분한','출근','단정','미니멀','셔츠'],53,73,58],
    ['shirt-blue','블루 릴랙스드 셔츠','shirt','#7993a6',['블루','파랑','파란','여유','데일리','출근','셔츠'],58,75,60],
    ['shirt-white','화이트 베이직 셔츠','shirt','#e4ded9',['화이트','흰색','아이보리','단정','출근','미니멀','셔츠'],51,71,57],
    ['knit-olive','올리브 크루넥 니트','sweater','#697157',['올리브','초록','그린','니트','스웨터','가을','차분한'],55,68,60],
    ['knit-rose','로즈 릴랙스드 니트','sweater','#b18189',['로즈','핑크','니트','스웨터','여유','가을'],59,70,61],
    ['knit-grey','그레이 베이직 니트','sweater','#85828a',['그레이','회색','차분한','미니멀','니트','스웨터','가을'],52,66,58],
    ['pants-charcoal','차콜 와이드 팬츠','pants','#49494f',['차콜','회색','와이드','여유','바지','팬츠','하의','슬랙스','출근'],40,102,30],
    ['pants-cream','크림 스트레이트 팬츠','pants','#d6cbb5',['크림','베이지','아이보리','일자','바지','팬츠','하의','데일리'],39,99,24],
    ['pants-navy','네이비 테이퍼드 팬츠','pants','#303d50',['네이비','남색','단정','출근','미니멀','바지','팬츠','하의','슬랙스'],40,101,21]
  ];
  const products=definitions.map(([id,title,kind,color,tags,width,length,third])=>({id:'demo:'+id,title,name:title,kind:kind==='sweater'?'sweatshirt':kind==='pants'?(id.includes('charcoal')?'wide':id.includes('navy')?'tapered':'straight'):kind,category:kind==='pants'?'bottom':'top',type:kind,color,tags,width,length,...(kind==='pants'?{leg:third}:{sleeve:third}),provided:[],fabric:kind==='sweater'?'knit':kind==='shirt'?'poplin':kind==='pants'?'denim':'jersey',store:'FORME 자체 샘플',source:'demo',brand:'FORME · 가상 샘플',image:artwork(kind,color),sample:true}));
  function search(query='',type='all'){
    const words=query.toLowerCase().trim().split(/[\s,]+/).filter(Boolean);
    const aliases={'t-shirt':'티셔츠',tee:'티셔츠',shirt:'셔츠',sweater:'니트',knit:'니트',pants:'팬츠',navy:'네이비',white:'화이트',black:'차콜',grey:'그레이',blue:'블루'};
    const terms=words.map(w=>aliases[w]||w);
    return products.filter(p=>type==='all'||p.type===type||(type==='top'&&p.category==='top')||(type==='bottom'&&p.category==='bottom')).map(p=>{
      const matched=p.tags.filter(tag=>terms.some(word=>word===tag||(word.includes(tag)&&!(tag==='셔츠'&&word.includes('티셔츠')))));
      return {...p,score:matched.length,reason:matched.length?'선택한 조건: '+matched.join(' · '):'조건과 직접 일치하는 샘플이 없어 함께 살펴볼 기본 아이템이에요.'};
    }).filter(p=>!terms.length||p.score>0).sort((a,b)=>b.score-a.score);
  }
  globalThis.FitCatalog={products,search,artwork};
})();
