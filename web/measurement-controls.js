(()=>{
const selector='#bodyHeight,#bodyWeight,#photoBodyFields input[type=number],#photoAlterFields input[type=number]',bindings=new WeakMap();let serial=0;
function enhance(number){
 if(bindings.has(number))return bindings.get(number);
 const label=number.closest('label');if(!label)return;
 if(!number.id)number.id='measurement-number-'+(++serial);label.htmlFor=number.id;
 const range=document.createElement('input'),wrap=document.createElement('span');wrap.className='measurement-slider-wrap';range.type='range';range.className='measurement-slider';range.min=number.min;range.max=number.max;range.step=number.step||'.1';
 const unit=number.id==='bodyWeight'?'kg':'cm',name=number.getAttribute('aria-label')||[...label.childNodes].filter(n=>n.nodeType===Node.TEXT_NODE).map(n=>n.textContent).join('').trim();
 if(!number.hasAttribute('aria-label'))number.setAttribute('aria-label',(name||'측정치')+' '+unit);
 range.setAttribute('aria-label',(name||'측정치')+' 슬라이더');range.setAttribute('aria-controls',number.id);wrap.append(range);label.append(wrap);let pending;
 function sync(){range.min=number.min;range.max=number.max;if(number.value!=='')range.value=Math.max(Number(number.min),Math.min(Number(number.max),Number(number.value)));range.disabled=number.disabled;range.setAttribute('aria-valuetext',range.value+' '+unit);const percent=(Number(range.value)-Number(range.min))/(Number(range.max)-Number(range.min))*100;range.style.setProperty('--measurement-progress',percent+'%');}
 function flush(){clearTimeout(pending);if(!number.isConnected)return;number.dispatchEvent(new Event('input',{bubbles:true}));}
 range.addEventListener('input',()=>{number.value=range.value;sync();clearTimeout(pending);if(!number.closest('#bodyQuickForm'))pending=setTimeout(flush,90);});
 range.addEventListener('change',()=>{number.value=range.value;flush();number.dispatchEvent(new Event('change',{bubbles:true}));});
 number.addEventListener('input',sync);number.addEventListener('change',()=>{sync();const form=number.closest('#bodyQuickForm');if(form&&form.checkValidity())form.requestSubmit();});
 const binding={sync};bindings.set(number,binding);sync();return binding;
}
function sync(){for(const number of document.querySelectorAll(selector))enhance(number)?.sync();}
globalThis.MeasurementControls={sync};sync();
for(const id of ['photoBodyFields','photoAlterFields']){const root=document.getElementById(id);if(root)new MutationObserver(sync).observe(root,{childList:true,subtree:true});}
})();
