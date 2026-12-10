(()=>{
const wardrobe=FittingWardrobe.load();$('#fittingEmpty').hidden=!!wardrobe.length;
$('#openCatalog').onclick=()=>{if(!wardrobe.length){location.href='/browse';return}const workspace=document.querySelector('.workspace');workspace.classList.add('body-closed');workspace.classList.remove('clothes-closed');$('#bodyPanel').hidden=true;$('#clothesPanel').hidden=false;$('#bodyPanelToggle').setAttribute('aria-expanded','false');$('#clothesPanelToggle').setAttribute('aria-expanded','true');$('#alterationPanel').open=false;products();if(matchMedia('(max-width:800px)').matches)$('#clothesPanel').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth',block:'start'})};
const id=new URLSearchParams(location.search).get('wear'),item=wardrobe.find(g=>g.id===id);if(item){applyExternalGarment(item);$('#openCatalog').click();toast('찾아보기에서 가져온 옷을 입혔어요.')}else if(id)toast('가져온 옷을 찾을 수 없어요. 찾아보기에서 다시 가져와 주세요.');
syncModel();
})();
