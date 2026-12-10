import {Matrix4,Quaternion,Vector3} from './three/three.module.min.js';
import {fitRig} from './vrm-export.js';
// Aim each segment directly from the asset's rest pose. Passing through a
// straight T-pose first introduced an unnecessary roll at the elbow and wrist.
export function standingPose(rig,current){
 const {heads,tails}=fitRig(rig,current),matrices=rig.bones.map(()=>new Matrix4());
 function rotateBranch(root,turn){const moved=[];rig.bones.forEach((b,i)=>{moved[i]=i===root||(b.parent>=0&&moved[b.parent]);if(moved[i])matrices[i].premultiply(turn);});}
 for(const [side,sign] of [['l',1],['r',-1]])for(const [part,target] of [['upperarm',new Vector3(sign*.24,-1,0)],['lowerarm',new Vector3(sign*.18,-1,.075)],['hand',new Vector3(sign*.16,-1,.04)]]){
  const i=rig.bones.findIndex(b=>b.name===part+'_'+side);if(i<0)continue;
  const h=heads[i].clone().applyMatrix4(matrices[i]),direction=tails[i].clone().applyMatrix4(matrices[i]).sub(h).normalize(),q=new Quaternion().setFromUnitVectors(direction,target.normalize());
  rotateBranch(i,new Matrix4().makeTranslation(h.x,h.y,h.z).multiply(new Matrix4().makeRotationFromQuaternion(q)).multiply(new Matrix4().makeTranslation(-h.x,-h.y,-h.z)));
 }
 const root=rig.bones.findIndex(b=>b.name==='spine_01'),neck=rig.bones.findIndex(b=>b.name==='neck_01');
 if(root>=0&&neck>=0){const p=heads[root],n=heads[neck],angle=Math.max(-.1,Math.min(.1,-Math.atan2(n.z-p.z,n.y-p.y)));rotateBranch(root,new Matrix4().makeTranslation(p.x,p.y,p.z).multiply(new Matrix4().makeRotationX(angle)).multiply(new Matrix4().makeTranslation(-p.x,-p.y,-p.z)));}
 return matrices;
}
