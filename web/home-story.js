(()=>{
const section=document.querySelector('.about-stage');if(!section)return;const reduced=matchMedia('(prefers-reduced-motion: reduce)');let pending=false;
function paint(){pending=false;const height=innerHeight,top=section.getBoundingClientRect().top;const progress=reduced.matches?1:Math.max(0,Math.min(1,(height*.9-top)/(height*.85)));const eased=progress*progress*(3-2*progress);section.style.setProperty('--darkness',eased.toFixed(4));const ink=Math.round(25+230*eased);section.style.color=`rgb(${ink},${ink},${ink})`;}
function schedule(){if(!pending){pending=true;requestAnimationFrame(paint)}}addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);reduced.addEventListener('change',schedule);paint();
})();
