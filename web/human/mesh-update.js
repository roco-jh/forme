import {BufferAttribute} from './three/three.module.min.js';
import {smoothNormals} from './vrm-export.js';

// Visibility masks change which triangles are drawn, not the mannequin's
// underlying surface. Always shade that surface using its complete topology.
export function writePositions(mesh,source,positions,normalIndices=mesh.geometry.index.array){
 const a=mesh.geometry.attributes.position,n=smoothNormals(positions,source,normalIndices),normals=new Float32Array(source.length*3);
 for(let r=0;r<source.length;r++)for(let k=0;k<3;k++){a.array[r*3+k]=positions[source[r]*3+k];normals[r*3+k]=n[source[r]*3+k];}
 a.needsUpdate=true;mesh.geometry.setAttribute('normal',new BufferAttribute(normals,3));mesh.geometry.computeBoundingSphere();
}
