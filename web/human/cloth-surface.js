import {BufferGeometry,BufferAttribute,Mesh,MeshBasicMaterial,DoubleSide,Raycaster,Vector3} from './three/three.module.min.js';
// Taubin smoothing reduces small angular folds without collapsing the leg volume.
// Open garment edges remain fixed so the waistband and hems retain their shape.
export function softenCloth(points,source,indices){
 let out=new Float32Array(points);const neighbors=new Map(),edges=new Map();
 for(let i=0;i<indices.length;i+=3)for(let k=0;k<3;k++){const a=source[indices[i+k]],b=source[indices[i+(k+1)%3]],key=a<b?a+':'+b:b+':'+a;
  if(!neighbors.has(a))neighbors.set(a,new Set());if(!neighbors.has(b))neighbors.set(b,new Set());neighbors.get(a).add(b);neighbors.get(b).add(a);edges.set(key,(edges.get(key)||0)+1);
 }
 const boundary=new Set();for(const [key,n] of edges)if(n===1)key.split(':').forEach(v=>boundary.add(Number(v)));
 for(let round=0;round<3;round++)for(const amount of [.32,-.34]){const next=new Float32Array(out);for(const [v,list] of neighbors){if(boundary.has(v))continue;for(let k=0;k<3;k++){let sum=0;for(const n of list)sum+=out[n*3+k];next[v*3+k]+=amount*(sum/list.size-out[v*3+k]);}}out=next;}
 return out;
}
// Smooth the garment's actual connected topology, including its neckline and cuffs.
// This is a visual surface refinement, not a cloth physics or fit prediction solver.
export function refineSurface(points,source,renderIndices){let p=Array.from(points),indices=Array.from(renderIndices,v=>source[v]);
 const neighbors=Array.from({length:p.length/3},()=>new Set()),edges=new Map();
 for(let i=0;i<indices.length;i+=3){const t=indices.slice(i,i+3);for(let k=0;k<3;k++){const a=t[k],b=t[(k+1)%3],c=t[(k+2)%3];neighbors[a].add(b);neighbors[b].add(a);const key=a<b?a+':'+b:b+':'+a;if(!edges.has(key))edges.set(key,{a:Math.min(a,b),b:Math.max(a,b),opposite:[]});edges.get(key).opposite.push(c);}}
 const boundary=Array.from({length:neighbors.length},()=>[]);for(const e of edges.values())if(e.opposite.length===1){boundary[e.a].push(e.b);boundary[e.b].push(e.a);}
 const out=p.slice();for(let v=0;v<neighbors.length;v++){const n=neighbors[v].size;if(!n)continue;for(let k=0;k<3;k++){let target=p[v*3+k];if(boundary[v].length===2)target=.75*target+.125*(p[boundary[v][0]*3+k]+p[boundary[v][1]*3+k]);else if(!boundary[v].length){const beta=n===3?3/16:3/(8*n);let sum=0;for(const j of neighbors[v])sum+=p[j*3+k];target=(1-n*beta)*target+beta*sum;}out[v*3+k]=p[v*3+k]*.6+target*.4;}}
 for(const e of edges.values()){e.vertex=out.length/3;for(let k=0;k<3;k++){const mid=(p[e.a*3+k]+p[e.b*3+k])/2,loop=e.opposite.length===2?3/8*(p[e.a*3+k]+p[e.b*3+k])+1/8*(p[e.opposite[0]*3+k]+p[e.opposite[1]*3+k]):mid;out.push(mid*.6+loop*.4);}}
 const edge=(a,b)=>edges.get(a<b?a+':'+b:b+':'+a).vertex,tri=[];for(let i=0;i<indices.length;i+=3){const [a,b,c]=indices.slice(i,i+3),ab=edge(a,b),bc=edge(b,c),ca=edge(c,a);tri.push(a,ab,ca,b,bc,ab,c,ca,bc,ab,bc,ca);}return {positions:new Float32Array(out),indices:new Uint32Array(tri)};
}
export function clipHem(points,source,indices,reference,level){const out=[],tri=[],cache=new Map();const original=v=>{const key='v'+v;if(!cache.has(key)){cache.set(key,out.length/3);out.push(points[v*3],points[v*3+1],points[v*3+2]);}return cache.get(key);};
 const crossing=(a,b)=>{const key=a<b?a+':'+b:b+':'+a;if(!cache.has(key)){const t=(level-reference[a])/(reference[b]-reference[a]);cache.set(key,out.length/3);for(let k=0;k<3;k++)out.push(points[a*3+k]+(points[b*3+k]-points[a*3+k])*t);}return cache.get(key);};
 for(let i=0;i<indices.length;i+=3){const face=[source[indices[i]],source[indices[i+1]],source[indices[i+2]]],poly=[];for(let k=0;k<3;k++){const a=face[k],b=face[(k+1)%3],insideA=reference[a]>=level,insideB=reference[b]>=level;if(insideA)poly.push(original(a));if(insideA!==insideB)poly.push(crossing(a,b));}for(let k=1;k<poly.length-1;k++)tri.push(poly[0],poly[k],poly[k+1]);}
 return {positions:new Float32Array(out),indices:new Uint32Array(tri)};
}
// Keep trousers under the shirt wherever the complete lower hem covers them.
// The highest torso hem edge preserves overlap even when the hem is curved.
export function clipCoveredWaist(lower,lowerIndices,upper,upperIndices,torsoWidth){
 const edges=new Map();let bottom=Infinity;
 for(let i=0;i<upper.length;i+=3)if(Math.abs(upper[i])<torsoWidth)bottom=Math.min(bottom,upper[i+1]);
 for(let i=0;i<upperIndices.length;i+=3)for(let k=0;k<3;k++){const a=upperIndices[i+k],b=upperIndices[i+(k+1)%3],key=a<b?a+':'+b:b+':'+a;const edge=edges.get(key);if(edge)edge.count++;else edges.set(key,{a,b,count:1});}
 let hem=-Infinity;for(const {a,b,count} of edges.values())if(count===1)for(const v of [a,b])if(Math.abs(upper[v*3])<torsoWidth&&upper[v*3+1]<bottom+.8)hem=Math.max(hem,upper[v*3+1]);
 if(!Number.isFinite(hem))return {positions:new Float32Array(lower),indices:new Uint32Array(lowerIndices)};
 return clipHem(lower,Uint32Array.from({length:lower.length/3},(_,i)=>i),lowerIndices,Float32Array.from({length:lower.length/3},(_,i)=>-lower[i*3+1]),-(hem+.05));
}
export function clearWaistIntersections(outer,under,source,indices,options={}){const out=new Float32Array(outer);if(!indices.length)return out;const geometry=new BufferGeometry();geometry.setAttribute('position',new BufferAttribute(under,3));geometry.setIndex(new BufferAttribute(Uint32Array.from(indices,v=>source[v]),1));const material=new MeshBasicMaterial({side:DoubleSide}),mesh=new Mesh(geometry,material);mesh.updateMatrixWorld(true);geometry.computeBoundingBox();const box=geometry.boundingBox,top=box.max.y,z=options.centerZ??(box.min.z+box.max.z)/2,cx=options.centerX||0,ray=new Raycaster(),origin=new Vector3(),direction=new Vector3();
 // Horizontal rays only need triangles crossing their height band. This keeps
 // collision checks responsive with the final subdivided trouser surface.
 const count=48,span=Math.max(.001,top-box.min.y),band=y=>Math.max(0,Math.min(count-1,Math.floor((y-box.min.y)/span*count))),bands=Array.from({length:count},()=>[]),mapped=geometry.index.array;
 for(let i=0;i<mapped.length;i+=3){const a=mapped[i],b=mapped[i+1],c=mapped[i+2],lo=band(Math.min(under[a*3+1],under[b*3+1],under[c*3+1])-.00001),hi=band(Math.max(under[a*3+1],under[b*3+1],under[c*3+1])+.00001);for(let j=lo;j<=hi;j++)bands[j].push(a,b,c);}
 const slices=bands.map(index=>{const g=new BufferGeometry();g.setAttribute('position',geometry.attributes.position);g.setIndex(index);const m=new Mesh(g,material);m.updateMatrixWorld(true);return m;});
 for(let i=0;i<out.length;i+=3){const x=out[i],y=out[i+1],dx=x-cx,dz=out[i+2]-z,r=Math.hypot(dx,dz);if(y<(options.minY??-Infinity)||y>(options.maxY??Infinity)||(options.side&&Math.sign(x)!==options.side)||Math.abs(x)>(options.halfWidth??Infinity)||y>top+.05||y<box.min.y||Math.abs(x)>Math.max(Math.abs(box.min.x),Math.abs(box.max.x))+.25||r<.01)continue;origin.set(cx,y,z);direction.set(dx/r,0,dz/r);ray.set(origin,direction);ray.far=Math.max(r,box.max.x-box.min.x,box.max.z-box.min.z)+.5;const hits=ray.intersectObject(slices[band(y)],false);if(hits.length){const distance=hits.at(-1).distance+(options.clearance??.1);if(distance>r){const move=distance-r;out[i]+=direction.x*move;out[i+2]+=direction.z*move;}}}
 for(const m of slices)m.geometry.dispose();geometry.dispose();material.dispose();return out;
}

// Legs use separate centres: a ray from the waist centre would collapse inner
// trouser seams onto the outside of the opposite leg.
export function clearBodyIntersections(cloth,body,source,indices,{crotchY,legCenters,halfWidth,topOnly=false}){
 const torso=[],legs={'-1':[],1:[]};for(let i=0;i<indices.length;i+=3){const tri=[source[indices[i]],source[indices[i+1]],source[indices[i+2]]];if(tri.every(v=>body[v*3+1]>=crotchY-.08))torso.push(...tri);for(const side of [-1,1])if(tri.every(v=>Math.sign(body[v*3])===side&&body[v*3+1]<=crotchY+.08))legs[side].push(...tri);}
 const identity=Uint32Array.from({length:body.length/3},(_,i)=>i);let out=clearWaistIntersections(cloth,body,identity,torso,{minY:crotchY,halfWidth,clearance:.035});
 if(!topOnly)for(const side of [-1,1])out=clearWaistIntersections(out,body,identity,legs[side],{maxY:crotchY,side,centerX:legCenters[side],clearance:.035});return out;
}
