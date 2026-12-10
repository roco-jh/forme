/* Measurement provenance and approximate garment presets. No size grading is
 * inferred from S/M/L labels and no values here are retailer measurements. */
class GarmentFit {
  static fields={
    top:[['width','가슴 단면',35,90,56],['length','총장',40,95,70],['sleeve','소매 길이',10,65,23],['shoulder','어깨 너비',30,72,48],['armhole','암홀 깊이',16,38,24],['hem','밑단 단면',32,95,56],['cuff','소매 끝 단면',8,32,18]],
    bottom:[['width','허리 단면',25,70,40],['length','총장',55,125,102],['leg','밑단 단면',12,44,28],['hip','엉덩이 단면',35,85,52],['thigh','허벅지 단면',22,48,32],['rise','앞밑위 길이',20,42,30]]
  };
  static kinds={top:[['tee','반팔 티셔츠'],['longtee','긴팔 티셔츠'],['shirt','셔츠'],['sweatshirt','맨투맨·니트']],bottom:[['straight','스트레이트 팬츠'],['wide','와이드 팬츠'],['tapered','테이퍼드 팬츠']]};
  static fabrics={
    jersey:{name:'면 저지',id:1,stretch:.89,shear:.68,bend:.09,damping:.94,thickness:.5},
    poplin:{name:'셔츠 원단',id:2,stretch:.99,shear:.88,bend:.30,damping:.92,thickness:.38},
    denim:{name:'데님',id:3,stretch:.995,shear:.95,bend:.64,damping:.9,thickness:.7},
    knit:{name:'부드러운 니트',id:4,stretch:.78,shear:.51,bend:.05,damping:.95,thickness:.65}
  };
  static infer(item,category){
    const name=String(item.name||item.title||'').toLowerCase();
    const kind=category==='bottom'?(/wide|와이드/.test(name)?'wide':/taper|테이퍼/.test(name)?'tapered':'straight'):/sweat|맨투맨|sweater|스웨터|스웻|니트|knit/.test(name)?'sweatshirt':(/긴소매|긴팔|롱슬리브|long.?sleeve/.test(name)&&/티셔츠|tee|t.?shirt/.test(name)?'longtee':/t-shirt|tshirt|tee|티셔츠|반팔/.test(name)?'tee':/shirt|셔츠|long sleeve/.test(name)||item.sleeve>38?'shirt':'tee');
    const fabric=/denim|jean|데님|청바지/.test(name)?'denim':/knit|니트|sweater/.test(name)?'knit':kind==='shirt'?'poplin':category==='bottom'?'denim':'jersey';
    return {kind,fabric};
  }
  static normalize(item,category){
    const inferred=this.infer(item,category),result={...item,category};
    result.kind=this.kinds[category].some(([key])=>key===item.kind)?item.kind:inferred.kind;
    result.fabric=this.fabrics[item.fabric]?item.fabric:inferred.fabric;
    const w=Number(item.width)||(category==='top'?56:40);
    const defaults=category==='top'?{width:56,length:70,sleeve:result.kind==='tee'?23:59,shoulder:w*.86,armhole:w*.43,hem:w,cuff:result.kind==='tee'?w*.32:result.kind==='shirt'?11.5:10}:{width:40,length:102,leg:result.kind==='wide'?30:result.kind==='tapered'?18:23,hip:w*1.3,thigh:w*.8,rise:30};
    const supplied=Array.isArray(item.provided)?item.provided:item.external?this.fields[category].filter(([key])=>Number.isFinite(Number(item[key]))).map(([key])=>key):[];
    result.provided=[];
    for(const [index,[key,,min,max]] of this.fields[category].entries()){
      const n=Number(item[key]),valid=item[key]!==''&&Number.isFinite(n)&&n>=min&&n<=max;
      result[key]=valid&&(index<3||supplied.includes(key)||item.sizeMode==='preset'||item.alteration?.original)?n:Math.round(Math.max(min,Math.min(max,defaults[key]))*10)/10;
      if(valid&&supplied.includes(key))result.provided.push(key);
    }
    return result;
  }
  static report(item,body,category){
    const g=this.normalize(item,category);
    return category==='top'?[{label:'가슴 둘레 차이',value:g.width*2-body.chest,assumed:!g.provided.includes('width')},{label:'어깨 너비 차이',value:g.shoulder-body.shoulder,assumed:!g.provided.includes('shoulder')},{label:'입력 총장',value:g.length,length:true,assumed:!g.provided.includes('length')}]:[{label:'허리 둘레 차이',value:g.width*2-body.waist,assumed:!g.provided.includes('width')},{label:'엉덩이 둘레 차이',value:g.hip*2-body.hip,assumed:!g.provided.includes('hip')},{label:'입력 총장',value:g.length,length:true,assumed:!g.provided.includes('length')}];
  }
  static easeColor(value,base){
    const target=value<0?[.88,.43,.24]:value<8?[.57,.69,.34]:[.30,.56,.72];
    return base.map((v,k)=>v*.2+target[k]*.8);
  }
}
