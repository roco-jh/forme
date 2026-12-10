const $=s=>document.querySelector(s);
const profiles={male:{form:'male',height:170,shoulder:43,chest:92,waist:76,hip:96},female:{form:'female',height:165,shoulder:38,chest:86,waist:70,hip:94}};
let body={...profiles.male},tab='top',turn=0,auto=false,looks=[],clothed=false;
const drafts={male:{...profiles.male},female:{...profiles.female}};
const formName=()=>body.form==='female'?'여성형':'남성형';
function syncModel(){
  const available=activeGarment('top')||activeGarment('bottom');clothed=clothed&&available;$('#toggleClothes').disabled=!available;
  document.querySelectorAll('[name="body-form"]').forEach(input=>input.checked=input.value===body.form);
  $('#modelBadge').textContent=`${formName()} · ${clothed?'의류 착용':'기본 마네킹'}`;
  $('#viewDescription').textContent=clothed?'선택한 옷의 실루엣을 확인하세요.':'무광 아이보리 · 기본 마네킹';
  $('#modeHint').textContent=clothed?'찾아보기에서 가져온 옷을 입혀 보고 있어요.':'현재는 옷을 입히지 않은 기본 마네킹이에요.';
  $('#toggleClothes').textContent=clothed?'기본 마네킹으로 보기':'선택한 옷 입혀 보기';
  $('#toggleClothes').setAttribute('aria-pressed',String(clothed));
  $('#avatar')?.setAttribute('aria-label',`${formName()} · ${clothed?'옷을 입은':'기본'} 3D 마네킹. 방향키로 회전할 수 있습니다.`);
}
document.querySelectorAll('[name="body-form"]').forEach(input=>input.onchange=()=>{
  if(!input.checked)return;
  drafts[body.form]={...body};body={...drafts[input.value]};
  controls();syncModel();fit();
});
$('#toggleClothes').onclick=()=>{clothed=!clothed;syncModel()};
const importedWardrobe=FittingWardrobe.load(),items={top:importedWardrobe.filter(g=>g.category==='top'),bottom:importedWardrobe.filter(g=>g.category==='bottom')};
function emptyGarment(category){return GarmentFit.normalize({name:'',enabled:false,width:category==='top'?56:40,length:category==='top'?70:102,sleeve:23,leg:28,color:'#737773'},category)}
let selected={top:0,bottom:0},garments={top:items.top[0]?structuredClone(items.top[0]):emptyGarment('top'),bottom:items.bottom[0]?structuredClone(items.bottom[0]):emptyGarment('bottom')};
if(!items.top.length&&items.bottom.length)tab='bottom';
function activeGarment(category=tab){return garments[category]?.enabled!==false&&FittingWardrobe.has(garments[category]?.id)}
const labels={height:['키',140,200],shoulder:['어깨 너비',32,58],chest:['가슴 둘레',65,135],waist:['허리 둘레',50,125],hip:['엉덩이 둘레',70,140]};
try{const restored=JSON.parse(sessionStorage.getItem('fitroom-body-profile')||'null');if(restored&&['male','female'].includes(restored.form)){const next={form:restored.form};for(const [key,[,min,max]] of Object.entries(labels)){const value=Number(restored[key]);if(!Number.isFinite(value)||value<min||value>max)throw Error('invalid profile');next[key]=value}body=next;drafts[body.form]={...body}}}catch{}
addEventListener('pagehide',()=>{try{sessionStorage.setItem('fitroom-body-profile',JSON.stringify(body))}catch{}});
function controls(){ $('#measurements').innerHTML=Object.entries(labels).map(([key,[label,min,max]])=>`<div class="measure"><label for="${key}">${label}<span class="value" id="v-${key}">${body[key]} <small>cm</small></span></label><input id="${key}" type="range" min="${min}" max="${max}" value="${body[key]}"><div class="range"><span>${min} cm</span><span>${max} cm</span></div></div>`).join('');Object.keys(labels).forEach(key=>$('#'+key).oninput=e=>{body[key]=+e.target.value;$('#v-'+key).innerHTML=`${body[key]} <small>cm</small>`;fit()})}
function icon(color){return tab==='top'?`<svg viewBox="0 0 50 50" aria-hidden="true"><path fill="${color}" stroke="#9ca18f" stroke-width=".6" d="M16 8L5 14 1 25l10 4 4-7v23h22V22l4 7 9-4-4-11-12-6c-3 7-14 7-18 0z"/></svg>`:`<svg viewBox="0 0 50 50" aria-hidden="true"><path fill="${color}" stroke="#9ca18f" stroke-width=".6" d="M12 4h27l4 43H28l-3-29-4 29H7z"/></svg>`}
function products(){
  for(const category of ['top','bottom']){if(!FittingWardrobe.has(garments[category]?.id))garments[category]=emptyGarment(category);else garments[category].enabled=true;}
  document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('selected',b.dataset.tab===tab));
  const list=$('#products');list.replaceChildren();
  if(!items[tab].length){const empty=document.createElement('p');empty.className='empty-clothes';empty.textContent='가져온 '+(tab==='top'?'상의':'바지')+'가 없어요. ';const a=document.createElement('a');a.href='/browse';a.textContent='찾아보기에서 옷 가져오기';empty.append(a);list.append(empty)}
  $('.garment-settings').hidden=!activeGarment();$('.fitbox').hidden=!activeGarment();$('#saveReference').disabled=!activeGarment();
  items[tab].forEach((item,i)=>{
    const chosen=garments[tab].id?garments[tab].id===item.id:selected[tab]===i;
    const button=document.createElement('button');button.className='product'+(chosen?' chosen':'');button.setAttribute('aria-pressed',String(chosen));
    const swatch=document.createElement('span');swatch.className='swatch';swatch.innerHTML=icon(/^#[\da-f]{6}$/i.test(item.color)?item.color:'#73796b');
    if(item.image&&/^data:image\/(?:jpeg|png|webp);base64,/.test(item.image)){const image=document.createElement('img');image.src=item.image;image.alt='';image.referrerPolicy='no-referrer';image.loading='lazy';image.onerror=()=>image.remove();swatch.append(image)}
    const text=document.createElement('span'),name=document.createElement('b'),brand=document.createElement('small');name.textContent=item.name;brand.textContent=item.brand;text.append(name,brand);button.append(swatch,text);
    button.onclick=()=>{selected[tab]=i;garments[tab]={...item};clothed=true;products();syncModel();updateImportedInfo()};list.append(button);
  });
  renderGarmentControls();fit();updateImportedInfo();globalThis.AlterationStudio?.sync();
}
function updateImportedInfo(){
  const node=$('#importedInfo');if(!node)return;node.replaceChildren();const item=garments[tab];if(!item.external||!activeGarment())return;
  const label=document.createElement('strong');label.textContent=item.name+(item.size?' · '+item.size:'');
  const note=document.createElement('p');note.textContent='가져온 상품 · 입력 실측과 선택한 재질을 일반 패턴에 반영해요. 실제 상품의 봉제와 원단 물성은 확인되지 않았어요.';
  node.append(label,note);if(item.provenance){const p=item.provenance;for(const text of ['브랜드·판매처: '+p.brand+' · '+p.store,'사진 출처: '+p.credit,'정보 확인일: '+p.checkedAt,'사용 허락: 등록자 확인 · '+p.rights.holder,'실측 '+(item.provided||[]).length+'/'+GarmentFit.fields[tab].length+'개 반영 · 패턴·원단 물성 추정','실착 보정 기록: '+(p.validation||'미등록')]){const line=document.createElement('p');line.textContent=text;node.append(line)}}
  if(PartnerCatalog.url(item.url)){const source=document.createElement('a');source.href=item.url;source.target='_blank';source.rel='noopener noreferrer';source.textContent='원본 상품 확인';node.append(source)}
}
function applyExternalGarment(item){
  if(!FittingWardrobe.has(item?.id))return;item.enabled=true;
  const category=item.category;const existing=items[category].findIndex(p=>p.id===item.id);
  if(existing<0)items[category].push({...item});else items[category][existing]={...item};
  tab=category;selected[category]=items[category].findIndex(p=>p.id===item.id);garments[category]={...item};clothed=true;products();syncModel();
}
function fit(){if(!activeGarment()){ $('#fitTitle').textContent='가져온 옷이 없어요.';$('#fitText').textContent='찾아보기에서 피팅할 옷을 가져와 주세요.';$('#fitMetrics').replaceChildren();return}const delta=garments[tab].width*2-body[tab==='top'?'chest':'waist'];$('#fitTitle').textContent=delta<0?'의류 치수가 체형보다 작아요':delta<8?'몸에 가까운 실루엣':delta<20?'적당한 여유의 실루엣':'넉넉한 실루엣';$('#fitText').textContent=`${tab==='top'?'가슴':'허리'} 둘레 기준 ${Math.abs(delta).toFixed(1)}cm ${delta<0?'작은':'여유 있는'} 치수예요. 소재와 패턴에 따라 실제 핏은 달라져요.`;renderFitMetrics()}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;products()});$('#reset').onclick=()=>{body={...profiles[body.form]};controls();syncModel();fit()};$('#front').onclick=()=>{turn=0;auto=false;rotationButton()};$('#side').onclick=()=>{turn=Math.PI/2;auto=false;rotationButton()};function rotationButton(){$('#rotate').setAttribute('aria-pressed',String(auto))}$('#rotate').onclick=()=>{auto=!auto;rotationButton()};
try{looks=JSON.parse(localStorage.getItem('fitroom-looks')||'[]');if(!Array.isArray(looks))looks=[]}catch{looks=[]}
function saved(){const container=$('#saved');container.replaceChildren();if(!looks.length){container.textContent='아직 저장한 코디가 없어요.';return}looks.forEach((look,i)=>{const b=document.createElement('button');b.className='savedlook';const name=look.body.form==='female'?'여성형':'남성형';b.textContent=`LOOK ${String(i+1).padStart(2,'0')} · ${name} · ${look.clothed===false?'기본 마네킹':(look.garments.top.name||look.garments.bottom.name||'기본 마네킹')}`;b.onclick=()=>{drafts[body.form]={...body};const form=look.body.form==='female'?'female':'male';body={...profiles[form],...look.body,form};garments=structuredClone(look.garments);selected={...look.selected};clothed=look.clothed??true;controls();products();syncModel();toast('저장한 설정을 불러왔어요. 가져온 옷만 적용합니다.')};container.append(b)})}
function toast(message){$('#toast').textContent=message;$('#toast').style.display='block';clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('#toast').style.display='none',2600)}$('#save').onclick=()=>{looks.unshift({body:{...body},selected:{...selected},garments:structuredClone(garments),clothed});looks=looks.slice(0,5);try{localStorage.setItem('fitroom-looks',JSON.stringify(looks));toast('마네킹과 코디 설정을 이 브라우저에 저장했어요.')}catch{toast('브라우저 저장 공간이 없어 현재 화면에서만 유지돼요.')}saved()};
const canvas=$('#avatar');let dragging=false,lastX=0;
function attachAvatarInput(target){target.onpointerdown=e=>{dragging=true;lastX=e.clientX;auto=false;rotationButton();target.setPointerCapture(e.pointerId)};target.onpointermove=e=>{if(dragging){turn+=(e.clientX-lastX)*.012;lastX=e.clientX}};target.onpointerup=target.onpointercancel=()=>dragging=false;target.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();auto=false;rotationButton();turn+=e.key==='ArrowLeft'?-.15:.15}}}
attachAvatarInput(canvas);
let avatarRenderer;
try { avatarRenderer=new FitAvatar(canvas); }
catch(error) {
  const message=document.createElement('p');
  message.className='render-error';
  message.textContent='3D 화면을 표시할 수 없어요. 하드웨어 가속을 켠 브라우저에서 다시 열어주세요.';
  canvas.replaceWith(message);
  console.error(error);
}
let lastFrame=0;
function render(time=0){
  requestAnimationFrame(render);
  if(document.hidden)return;
  const dt=lastFrame?Math.min((time-lastFrame)/1000,.05):0;lastFrame=time;
  if(auto)turn+=dt*.42;
  if(avatarRenderer){avatarRenderer.zoom=Number($('#viewZoom').value)/100;avatarRenderer.draw(body,garments,turn,clothed,easeView);}
  if(comparing&&referenceLook){referenceRenderer??=new FitAvatar($('#referenceAvatar'));referenceRenderer.zoom=Number($('#viewZoom').value)/100;referenceRenderer.draw(body,referenceLook,turn,true,easeView)}
  const facing=Math.cos(turn);
  $('#angle').textContent=Math.abs(Math.sin(turn))>.7?'SIDE':facing<0?'BACK':'FRONT';
}
initializeFitControls();controls();products();saved();syncModel();render();

$('#viewZoom').oninput=e=>$('#viewZoomValue').textContent=e.target.value+'%';
