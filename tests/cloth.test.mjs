import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const context=vm.createContext({Math,Float32Array,Map,Set,JSON,Number,String,Array,Object});
for(const file of ['garment-fit.js','mannequin-geometry.js','cloth-geometry.js'])vm.runInContext(fs.readFileSync('web/'+file,'utf8'),context);
vm.runInContext('this.Fit=GarmentFit;this.Body=MannequinGeometry;this.Cloth=ClothGeometry;',context);
const body={form:'male',height:170,shoulder:43,chest:92,waist:76,hip:96};
const top={name:'T-Shirt',color:'#d9ded0',width:56,length:70,sleeve:23,external:true,provided:['width','length','sleeve']};
test('optional measurements retain explicit provenance through normalization',()=>{
  const g=context.Fit.normalize(top,'top');assert.equal(g.provided.length,3);assert(g.shoulder>0);assert(!g.provided.includes('shoulder'));
  const restored=context.Fit.normalize(JSON.parse(JSON.stringify(g)),'top');assert.equal(restored.provided.length,3);
  assert.equal(context.Fit.report(g,body,'top')[0].value,20);
});
test('size labels do not generate fake S/M/L measurements',()=>{
  const a=context.Fit.normalize({...top,size:'S'},'top'),b=context.Fit.normalize({...top,size:'XL'},'top');
  for(const [key] of context.Fit.fields.top)assert.equal(a[key],b[key]);
});
test('assumed dimensions follow changed base measurements while confirmed values remain fixed',()=>{
  const a=context.Fit.normalize(top,'top');
  const b=context.Fit.normalize({...a,width:62},'top');assert.equal(b.hem,62);assert(b.shoulder>a.shoulder);
  const confirmed=context.Fit.normalize({...b,hem:57,provided:[...b.provided,'hem']},'top');assert.equal(confirmed.hem,57);
});

test('tailoring keeps untouched dimensions and the original measurements intact',()=>{
  const original=context.Fit.normalize(top,'top');
  const edited=context.Fit.normalize({...original,width:51,length:62,alteration:{original:{...original}}},'top');
  assert.equal(edited.width,51);assert.equal(edited.length,62);
  assert.equal(edited.shoulder,original.shoulder);assert.equal(edited.hem,original.hem);
  assert.equal(edited.alteration.original.length,70);
  assert(!edited.provided.includes('hem'));
});
test('cloth drape stays finite, respects its anchors and does not pass through the floor',()=>{
  context.Body.build(body);const collision=context.Body.collider;
  assert(collision([0,115,0])[0]<0);assert(collision([55,115,0])[0]>0);
  for(const [category,item] of [['top',top],['top',{...top,kind:'shirt',sleeve:59,fabric:'poplin'}],['bottom',{name:'Wide Pants',color:'#4f5b69',width:40,length:102,leg:30,kind:'wide'}]]){
    const mesh=new context.Cloth(body,item,category,collision);let worst=0;
    for(let i=0;i<mesh.p.length;i++){
      assert(mesh.p[i].every(Number.isFinite),'Particle coordinates must stay finite');
      if(mesh.pin[i])assert.deepEqual(mesh.p[i],mesh.rest[i],'Pinned seams must stay fixed');
      else {assert(mesh.p[i][1]>=.899,'Cloth cannot pass through the floor');worst=Math.min(worst,collision(mesh.p[i])[0])}
    }
    assert(worst>-.8,`${category} body penetration is excessive: ${worst}`);
    const packed=mesh.packed(true);assert.equal(packed.length,mesh.triangles.length*27);assert(packed.every(Number.isFinite));
  }
});
test('material presets change drape without modifying input measurements',()=>{
  context.Body.build(body);
  const cotton=new context.Cloth(body,{...top,fabric:'jersey'},'top',context.Body.collider),denim=new context.Cloth(body,{...top,fabric:'denim'},'top',context.Body.collider);
  assert.equal(cotton.g.width,denim.g.width);assert.equal(cotton.p.length,denim.p.length);
  assert(cotton.p.some((p,i)=>Math.hypot(...p.map((v,k)=>v-denim.p[i][k]))>.01));
});
test('layered shirts settle outside the trouser collision envelope',()=>{
  context.Body.build(body);
  const pants=new context.Cloth(body,{name:'Pants',width:40,length:102,leg:30,color:'#556677'},'bottom',context.Body.collider);
  const layer=context.Cloth.overLayer(pants,context.Body.collider),shirt=new context.Cloth(body,top,'top',layer);
  let worst=0;for(let i=0;i<shirt.p.length;i++)if(!shirt.pin[i])worst=Math.min(worst,layer(shirt.p[i])[0]);
  assert(worst>-.8,'The shirt must stay outside the combined body and pants envelope');
});
