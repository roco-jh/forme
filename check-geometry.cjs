const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const sandbox={};
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync('web/mannequin-geometry.js','utf8')+'\nthis.Geometry=MannequinGeometry;',sandbox);
const examples=[
  {form:'male',height:170,shoulder:43,chest:92,waist:76,hip:96},
  {form:'female',height:165,shoulder:38,chest:86,waist:70,hip:94},
  {form:'male',height:200,shoulder:58,chest:135,waist:125,hip:140},
  {form:'female',height:140,shoulder:32,chest:65,waist:50,hip:70}
];
for(const profile of examples){
  const start=performance.now(),mesh=sandbox.Geometry.build(profile);
  assert(mesh.length>0&&mesh.length%27===0,'Triangle buffer must contain complete vertices');
  let minY=Infinity,maxY=-Infinity;
  for(let i=0;i<mesh.length;i+=9){
    for(let k=0;k<9;k++)assert(Number.isFinite(mesh[i+k]),'Geometry must remain finite');
    assert(Math.abs(Math.hypot(mesh[i+3],mesh[i+4],mesh[i+5])-1)<1e-5,'Normals must be normalized');
    minY=Math.min(minY,mesh[i+1]);maxY=Math.max(maxY,mesh[i+1]);
  }
  assert(minY>=-1&&maxY<=profile.height+1,'Avatar must fit its declared height');
  assert(maxY-minY>profile.height*.98,'Avatar must preserve the full height');
  // All triangles must form one connected surface, including limb attachments.
  const parent=new Map();
  const key=i=>mesh.slice(i,i+3).map(v=>Math.round(v*1000)).join(',');
  const root=k=>{if(!parent.has(k))parent.set(k,k);let r=k;while(parent.get(r)!==r)r=parent.get(r);while(parent.get(k)!==k){let n=parent.get(k);parent.set(k,r);k=n}return r};
  for(let i=0;i<mesh.length;i+=27){const a=root(key(i));for(const offset of [9,18])parent.set(root(key(i+offset)),a)}
  const components=new Set([...parent.keys()].map(root));
  assert.equal(components.size,1,'Head, torso, arms, hands, legs and feet must be connected');
  console.log(`${profile.form} ${profile.height}cm: ${mesh.length/27} triangles, connected surface, finite geometry (${Math.round(performance.now()-start)}ms)`);
}
