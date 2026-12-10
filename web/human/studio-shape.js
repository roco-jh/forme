const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
// Include every hand/finger descendant, even when its name isn't "finger_*".
export function armBoneSet(bones,side){const root=bones.findIndex(b=>b.name==='upperarm_'+side),ids=new Set();if(root<0)return ids;for(let i=0;i<bones.length;i++){let p=i;while(p>=0){if(p===root){ids.add(i);break;}p=bones[p].parent;}}return ids;}
export function sleeveCoversPoint(point,shoulder,axis,end){const t=axis.reduce((sum,x,k)=>sum+(point[k]-shoulder[k])*x,0);return t>=-.1&&t<end-.025;}
// Preserve the waist and crotch while blending ease into each leg continuously.
// Coordinates use the bundled garment's native units, before skinning.
export function shapeBottom(points,g,body,context={}){
 const out=new Float32Array(points);let high=-Infinity,low=Infinity;
 for(let i=1;i<out.length;i+=3){high=Math.max(high,out[i]);low=Math.min(low,out[i]);}
 const span=high-low;if(!(span>0))return out;
 let sum=0,count=0;
 for(let i=0;i<out.length;i+=3){const down=(high-out[i+1])/span;if(down>.5&&down<.85){sum+=Math.abs(out[i]);count++;}}
 const legCenter=count?sum/count:.8,waist=(body.waist||76)/2+1;
 const ease=g?clamp(g.width/waist,.8,1.75)-1:0,length=g?clamp(g.length/102,.5,1.3):1;
 for(let i=0;i<out.length;i+=3){const x=out[i],y=out[i+1],z=out[i+2],down=(high-y)/span,legs=smooth((down-.18)/.3),center=Math.sign(x)*legCenter*legs;
  // An analytic blend avoids the old hard switch at the upper thigh.
  const hem=g&&Number.isFinite(g.leg)?clamp(g.leg/23,.55,1.9)-1:0,thigh=g&&Number.isFinite(g.thigh)?clamp(g.thigh/((body.hip||96)*.275+2),.75,1.7)-1:0,hip=g&&Number.isFinite(g.hip)?clamp(g.hip/((body.hip||96)/2+1),.85,1.65)-1:0;
  const hipZone=smooth(down/.1)*(1-smooth((down-.2)/.2)),thighZone=smooth((down-.16)/.14)*(1-smooth((down-.48)/.25));
  const width=1+ease*(1-smooth(down/.3))+hip*hipZone+thigh*thighZone+hem*smooth((down-.45)/.55),clearance=.035+.02*smooth(down/.2),dx=x-center,r=Math.hypot(dx,z);
  out[i]=center+dx*width+(r>.05?dx/r*clearance:0);
  out[i+2]=z*(1+ease*.5*(1-smooth(down/.3))+hip*hipZone*.7+thigh*thighZone*.55+hem*smooth((down-.45)/.55)*.35)+(r>.05?z/r*clearance:0);
  // Keep the rise intact; length changes accumulate below the seat.
  const hemDelta=context.unitsPerCm&&g?(high-g.length*context.unitsPerCm)-low:-(length-1)*span*.68;
  const riseDelta=g&&Number.isFinite(g.rise)?-(g.rise-30)*(context.unitsPerCm||.1):0;
  out[i+1]=y+hemDelta*smooth((down-.32)/.68)+riseDelta*smooth(down/.12)*(1-smooth((down-.35)/.25));
 }
 return out;
}
export function headNeckLayout(low,high){const height=(high-low)*.135,center=high-height*.57,bottom=center-height*.51;return {height,center,bottom,neckBottom:bottom-height*.42,neckTop:bottom+height*.22,radius:height*.225};}
// The neckline, shoulder seam and sleeve locations stay anchored to the fitted body.
export function shapeTop(points,g,body,active=null,context={}){const out=new Float32Array(points);let high=-Infinity,low=Infinity;for(const v of active||Array.from({length:out.length/3},(_,i)=>i)){high=Math.max(high,out[v*3+1]);low=Math.min(low,out[v*3+1]);}const span=high-low||1,shoulder=(body.shoulder||43)/20,needed=(body.chest||92)/2+2,width=g?clamp(g.width/needed,.85,1.8):1,lengthDelta=g?clamp((g.length-70)/10,-3,3):0;
 for(let i=0;i<out.length;i+=3){const x=out[i],y=out[i+1],down=(high-y)/span,torso=1-smooth((Math.abs(x)-shoulder*.8)/(shoulder*.35)),drape=smooth((down-.15)/.7)*torso,ease=(width-1)*drape,hem=g&&Number.isFinite(g.hem)?clamp(g.hem/g.width,.6,1.8)-1:0,hemEase=hem*smooth((down-.4)/.6)*torso;out[i]=x*(1+ease+.025*drape+hemEase);out[i+2]*=1+ease*.55+.035*drape+hemEase*.65;const shift=context.unitsPerCm&&g?((context.shoulderY??high)-g.length*context.unitsPerCm-low):-lengthDelta;out[i+1]=y+shift*smooth((down-.22)/.78)*torso;}return out;
}

// Sleeve length is changed after skinning, along the standing arm axis. This
// avoids moving cuff vertices with stale wrist skinning when the sleeve shortens.
export function shapeSleeves(points,g,arms,skin,bones,unitsPerCm){
 const out=new Float32Array(points);if(!g||!arms||!skin)return out;
 for(const side of ['l','r']){const arm=arms[side];if(!arm)continue;const a=arm.shoulder,b=arm.wrist,axis=b.map((v,k)=>v-a[k]),len=Math.hypot(...axis);if(!len)continue;for(let k=0;k<3;k++)axis[k]/=len;
  const ids=armBoneSet(bones,side),vertices=[];let end=0;
  for(let v=0;v<points.length/3;v++){let weight=0;for(let k=0;k<4;k++)if(ids.has(skin.joints[v*4+k]))weight+=skin.weights[v*4+k];if(weight<.5)continue;const t=axis.reduce((s,x,k)=>s+(points[v*3+k]-a[k])*x,0);if(t<0)continue;vertices.push([v,t]);end=Math.max(end,t);}
  if(end<.05)continue;const target=g.sleeve*unitsPerCm,delta=target-end;
  let cuffRadius=0,cuffCount=0;for(const [v,t] of vertices)if(t>end*.85){let r=0;for(let k=0;k<3;k++)r+=(points[v*3+k]-a[k]-axis[k]*t)**2;cuffRadius+=Math.sqrt(r);cuffCount++;}
  cuffRadius=cuffCount?cuffRadius/cuffCount:0;let localRadius=0,localCount=0;for(const [v,t] of vertices)if(Math.abs(t-Math.min(target,end))<end*.08){let r=0;for(let k=0;k<3;k++)r+=(points[v*3+k]-a[k]-axis[k]*t)**2;localRadius+=Math.sqrt(r);localCount++;}localRadius=localCount?localRadius/localCount:cuffRadius;
  const radiusScale=Number.isFinite(g.cuff)&&cuffRadius>.02?clamp(Math.max(g.cuff*unitsPerCm/Math.PI,localRadius*.9)/cuffRadius,.8,2):1;
  for(const [v,t] of vertices){const move=delta*smooth(t/end),radial=(radiusScale-1)*smooth((t/end-.55)/.45);for(let k=0;k<3;k++)out[v*3+k]+=axis[k]*move+(points[v*3+k]-a[k]-axis[k]*t)*radial;}
 }
 return out;
}

// Keep the complete mannequin below its blank head. Garments occlude it by
// depth, so shortening a sleeve or hem reveals actual body geometry, not holes.
export function mannequinBodyIndices(source,indices,posed,neckCut,covered=null){const out=[];for(let i=0;i<indices.length;i+=3){const tri=[indices[i],indices[i+1],indices[i+2]];if(tri.every(v=>posed[source[v]*3+1]<neckCut)&&(!covered||!tri.every(v=>covered(source[v]))))out.push(...tri);}return new Uint32Array(out);}

// Visual shoe sizing around each heel; does not predict internal shoe fit.
export function shapeShoes(points,shoe,cutoff){const out=new Float32Array(points);if(!shoe)return out;const size=Number(shoe.shoeSize),scale=Number.isFinite(size)?Math.max(220,Math.min(300,size))/260:1;
 for(const side of [-1,1]){const ids=[];let minX=Infinity,maxX=-Infinity,heel=Infinity,floor=Infinity;for(let v=0;v<points.length/3;v++)if(Math.sign(points[v*3])===side&&points[v*3+1]<=cutoff){ids.push(v);minX=Math.min(minX,points[v*3]);maxX=Math.max(maxX,points[v*3]);heel=Math.min(heel,points[v*3+2]);floor=Math.min(floor,points[v*3+1]);}const center=(minX+maxX)/2;for(const v of ids){out[v*3]=center+(points[v*3]-center)*Math.sqrt(scale);out[v*3+2]=heel+(points[v*3+2]-heel)*scale;out[v*3+1]=floor+(points[v*3+1]-floor)*(shoe.kind==='loafers'?.82:1);}}
 return out;}
