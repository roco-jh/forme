(()=>{
const workspace=document.querySelector('.photo-workspace'),content=document.querySelector('.fitting-sidebar-content'),title=document.getElementById('fittingToolTitle'),close=document.getElementById('fittingPanelClose'),buttons=[...document.querySelectorAll('[data-fitting-panel]')];
if(!workspace||!content)return;
let active=null;
function select(next){
  active=next;
  workspace.classList.toggle('has-tool-panel',!!next);
  content.hidden=!next;
  for(const button of buttons){const selected=button.dataset.fittingPanel===next;button.setAttribute('aria-expanded',String(selected));document.getElementById(button.getAttribute('aria-controls')).hidden=!selected;}
  if(next)title.textContent=next==='body'?'체형 설정':next==='clothes'?'옷 입히기':'수선';
}
for(const button of buttons)button.addEventListener('click',()=>select(active===button.dataset.fittingPanel?null:button.dataset.fittingPanel));
function dismiss(){const trigger=buttons.find(b=>b.dataset.fittingPanel===active);select(null);trigger?.focus();}
close.addEventListener('click',dismiss);
document.querySelector('.fitting-sidebar').addEventListener('keydown',e=>{if(e.key==='Escape'&&active){e.preventDefault();dismiss();}});
select(new URLSearchParams(location.search).has('wear')?'clothes':null);
})();
