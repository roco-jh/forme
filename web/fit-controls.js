let referenceLook=null,comparing=false,easeView=false,referenceRenderer=null;
function renderGarmentControls(){
  if(!activeGarment()){ $('#garment').replaceChildren();$('#garmentExtra').replaceChildren();return}
  const item=garments[tab]=GarmentFit.normalize(garments[tab],tab);
  const kind=$('#garmentKind');kind.replaceChildren();
  for(const [key,label] of GarmentFit.kinds[tab]){const option=document.createElement('option');option.value=key;option.textContent=label;kind.append(option)}kind.value=item.kind;
  $('#garmentFabric').value=item.fabric;$('#garmentColor').value=/^#[\da-f]{6}$/i.test(item.color)?item.color:'#65715b';
  const main=$('#garment'),extra=$('#garmentExtra');main.replaceChildren();extra.replaceChildren();
  GarmentFit.fields[tab].forEach(([key,label,min,max],index)=>{
    const row=document.createElement('label');row.className='garmentrow measured-row';
    const text=document.createElement('span');text.textContent=label;
    const badge=document.createElement('small');badge.className='assumption-tag';badge.textContent=item.alteration?.changedFields?.includes(key)?'수선 설정':'가정값';badge.hidden=item.provided.includes(key)&&!item.alteration?.changedFields?.includes(key);text.append(badge);
    const input=document.createElement('input');input.type='number';input.min=min;input.max=max;input.step='.1';input.value=item[key];input.dataset.field=key;input.setAttribute('aria-label',label+' cm');
    input.oninput=()=>{if(input.value!==''&&input.validity.valid){item[key]=Number(input.value);if(!item.provided.includes(key))item.provided.push(key);badge.hidden=true;fit()}};
    row.append(text,input);(index<3?main:extra).append(row);
  });
  renderFitMetrics();
}
function renderFitMetrics(){
  if(!activeGarment()){ $('#fitMetrics').replaceChildren();return}
  const item=GarmentFit.normalize(garments[tab],tab),report=GarmentFit.report(item,body,tab);
  const container=$('#fitMetrics');if(!container)return;container.replaceChildren();
  for(const metric of report){const row=document.createElement('div'),label=document.createElement('span'),value=document.createElement('strong');
    label.textContent=metric.label+(metric.assumed?' · 가정':'');value.textContent=(metric.length?'':metric.value>0?'+':'')+Number(metric.value.toFixed(1))+'cm';
    if(!metric.length&&metric.value<0)row.className='less-room';row.append(label,value);container.append(row);
  }
  $('#fitDataQuality').textContent=`입력 치수 ${item.provided.length}/${GarmentFit.fields[tab].length} · 나머지 치수와 원단 물성은 가정값이에요.`;
  renderComparison();
}
function renderComparison(){
  $('#referencePane').hidden=!comparing;$('#currentCompareLabel').hidden=!comparing;
  $('#avatarStage').classList.toggle('is-comparing',comparing);$('#compareToggle').disabled=!referenceLook;
  $('#modelBadge').hidden=comparing||easeView;
  $('#compareToggle').setAttribute('aria-pressed',String(comparing));$('#compareToggle').textContent=comparing?'한 화면으로 보기':'저장한 A와 비교';
  $('#comparisonSummary').hidden=!comparing;
  if(referenceLook){
    const a=GarmentFit.normalize(referenceLook[tab],tab),b=GarmentFit.normalize(garments[tab],tab);
    $('#comparisonSummary').textContent=`같은 체형에서 비교 · ${tab==='top'?'가슴':'허리'} 단면 A ${a.width}cm / B ${b.width}cm · 총장 A ${a.length}cm / B ${b.length}cm`;
  }
}
function initializeFitControls(){
  const fabric=$('#garmentFabric');for(const [key,value] of Object.entries(GarmentFit.fabrics)){const option=document.createElement('option');option.value=key;option.textContent=value.name;fabric.append(option)}
  $('#garmentKind').onchange=event=>{
    const g=garments[tab];g.kind=event.target.value;
    if(tab==='top'&&!g.provided?.includes('sleeve'))g.sleeve=g.kind==='tee'?23:59;
    if(tab==='top'&&!g.provided?.includes('cuff'))g.cuff=g.kind==='tee'?Math.round(g.width*.32*10)/10:g.kind==='shirt'?11.5:10;
    if(!g.fabricChosen)g.fabric=g.kind==='shirt'?'poplin':g.kind==='sweatshirt'?'knit':tab==='bottom'?'denim':'jersey';
    if(tab==='bottom'&&!g.provided?.includes('leg'))g.leg=g.kind==='wide'?30:g.kind==='tapered'?18:23;
    clothed=true;products();syncModel();
  };
  fabric.onchange=event=>{garments[tab].fabric=event.target.value;garments[tab].fabricChosen=true;clothed=true;syncModel();renderFitMetrics()};
  $('#garmentColor').oninput=event=>{garments[tab].color=event.target.value;clothed=true;syncModel()};
  $('#easeView').onchange=event=>{easeView=event.target.checked;$('#easeLegend').hidden=!easeView;clothed=true;renderComparison();syncModel();$('#avatarStage').scrollIntoView({behavior:'smooth',block:'center'})};
  $('#saveReference').onclick=()=>{referenceLook=structuredClone(garments);renderComparison();toast('현재 옷의 치수를 A로 저장했어요. 다른 치수를 입력해 B와 비교해 보세요.')};
  $('#compareToggle').onclick=()=>{comparing=!comparing;clothed=true;renderComparison();syncModel();$('#avatarStage').scrollIntoView({behavior:'smooth',block:'center'})};
  attachAvatarInput($('#referenceAvatar'));
  renderGarmentControls();
}
