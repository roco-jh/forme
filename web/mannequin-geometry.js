/* One continuous, detail-free retail mannequin surface.
 * Smooth unions replace overlapping body-part shells. Values are approximate
 * display proportions; they do not represent a scanned or medically exact body.
 */
class MannequinGeometry {
  static profile(rows, y) {
    const last=rows.length-1;
    if(y<=rows[0][0])return rows[0].slice(1);
    if(y>=rows[last][0])return rows[last].slice(1);
    let i=0;while(rows[i+1][0]<y)i++;
    const a=rows[i],b=rows[i+1],h=b[0]-a[0],t=(y-a[0])/h;
    // Monotone cubic interpolation keeps widths between their control values.
    return a.slice(1).map((value,k)=>{
      const c=k+1,d=(b[c]-value)/h;
      const slope=(index)=>{
        if(index===0)return (rows[1][c]-rows[0][c])/(rows[1][0]-rows[0][0]);
        if(index===last)return (rows[last][c]-rows[last-1][c])/(rows[last][0]-rows[last-1][0]);
        const left=(rows[index][c]-rows[index-1][c])/(rows[index][0]-rows[index-1][0]);
        const right=(rows[index+1][c]-rows[index][c])/(rows[index+1][0]-rows[index][0]);
        return left*right<=0?0:2*left*right/(left+right);
      };
      let m=slope(i),n=slope(i+1);
      if(Math.abs(d)<1e-9){m=0;n=0}
      else {const norm=Math.hypot(m/d,n/d);if(norm>3){m*=3/norm;n*=3/norm}}
      return (2*t*t*t-3*t*t+1)*value+(t*t*t-2*t*t+t)*h*m+(-2*t*t*t+3*t*t)*b[c]+(t*t*t-t*t)*h*n;
    });
  }
  static build(body) {
    const key=JSON.stringify(body);
    if(this.cached?.key===key){this.collider=this.cached.collider;return this.cached.vertices}
    const female=body.form==='female',unit=body.height/170;
    const shoulder=body.shoulder/2;
    // Preserve the ellipse perimeter as the cross-section aspect ratio changes.
    const radius=(circumference,ratio)=>circumference/(Math.PI*(3*(1+ratio)-Math.sqrt((3+ratio)*(1+3*ratio))));
    const chestRatio=female?.73:.64,hipRatio=female?.76:.84,waistRatio=female?.78:.67;
    const chest=radius(body.chest,chestRatio),waist=radius(body.waist,waistRatio),hip=radius(body.hip,hipRatio);
    const armScale=Math.max(.85,Math.min(1.3,body.chest/92)),legScale=Math.max(.86,Math.min(1.3,body.hip/96));
    const upperLeg=6.5*legScale,legX=Math.max(6.6,hip*.43),handX=shoulder+6.5;
    const row=(y,rx,rz,x=0,z=0)=>[y,rx,rz,x,z];
    const parts=[];
    const add=(rows,blend)=>parts.push({rows,blend});
    add([
      row(77,hip*.65,hip*.55,0,-.7),row(83,hip*.91,hip*hipRatio*.95,0,-1.5),
      row(91,hip,hip*hipRatio,0,-1.6),row(99,waist+(hip-waist)*.55,(waist*waistRatio+hip*hipRatio)*.5,0,-.3),
      row(108,waist,waist*waistRatio,0,.45),row(117,waist+(chest-waist)*.60,waist*waistRatio+(chest*chestRatio-waist*waistRatio)*.6,0,.6),
      row(126,chest,chest*chestRatio,0,.7),row(132,Math.max(chest*.95,shoulder-4),chest*chestRatio*.94,0,.3),
      row(137,shoulder-3.5,7.4),row(141,shoulder*.61,5.8),row(144,5.1,4.6)
    ],2.5);
    add([row(139,4.3,4),row(146,3.7,3.8),row(153,3.9,4)],2.2);
    add([row(148,2.6,3.5,0,.6),row(151,4.6,4.7,0,.5),row(157,6.1,6,0,0),row(162,6.2,6.2,0,-.3),row(166,5.2,5.3,0,-.5),row(168,4.1,4.2,0,-.55),row(169,3.0,3.1,0,-.6),row(169.7,1.6,1.7,0,-.6),row(170,.12,.12,0,-.6)],1.3);
    for(const s of [-1,1]){
      add([
        row(75,1.8*armScale,1.75,s*handX,.5),
        row(83,2.15*armScale,2,s*(handX-.2),.3),
        row(94,2.95*armScale,2.9,s*(handX-.6),.1),
        row(104,2.75*armScale,2.8,s*(handX-1),0),
        row(116,3.65*armScale,3.8,s*(shoulder+3.3),-.2),
        row(128,4.25*armScale,4.5,s*(shoulder+.6),-.3),
        row(135,4.5*armScale,4.6,s*(shoulder-2.2),-.2),
        row(139,2.8,3.4,s*(shoulder-4.1),0)
      ],2.7);
      // A simple sculpted hand, with understated rounded fingertips.
      add([row(66.5,.9,.65,s*(handX+.1),.65),row(69,1.65,1,s*(handX+.1),.7),row(73,2.1,1.3,s*handX,.7),row(77,1.75,1.6,s*handX,.5)],.85);
      add([row(70.5,.55,.65,s*(handX-1.9),1.1),row(73.5,.85,.9,s*(handX-2),1.2),row(76,.8,.9,s*(handX-1.3),1)],.65);
      add([
        row(6,2.35,2.8,s*legX,.2),row(15,2.5,2.95,s*legX,0),
        row(27,3.6*legScale,3.9*legScale,s*legX,-.6),
        row(36,3.9*legScale,4.3*legScale,s*legX,-.7),
        row(47,3.6*legScale,3.9*legScale,s*legX,.2),
        row(54,4.1*legScale,4.5*legScale,s*legX,.2),
        row(67,upperLeg*.84,upperLeg*.96,s*legX,-.1),
        row(79,upperLeg,upperLeg*1.14,s*legX,-.4),
        row(87,upperLeg*.95,upperLeg*1.12,s*(legX-.5),-.2)
      ],2.5);
      add([row(.7,2.6,6.6,s*legX,2.8),row(2.3,3.05,7.8,s*legX,3),row(4.1,3.05,7.1,s*legX,2.9),row(6.5,2.65,4.7,s*legX,1.1),row(10,2.35,2.8,s*legX,.1)],1.25);
    }
    const step=1.25,xMin=-Math.max(39,shoulder+13,hip+8),xMax=-xMin,yMin=-2,yMax=173;
    const zMin=-Math.max(17,chest*chestRatio+4,hip*hipRatio+4),zMax=-zMin;
    const nx=Math.ceil((xMax-xMin)/step)+1,ny=Math.ceil((yMax-yMin)/step)+1,nz=Math.ceil((zMax-zMin)/step)+1;
    const size=nx*ny*nz,values=new Float32Array(size),normals=new Float32Array(size*3);
    const index=(x,y,z)=>(y*nz+z)*nx+x;
    const smoothMin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
    // Cross sections are precomputed per layer so editing measurements stays responsive.
    for(let iy=0;iy<ny;iy++){
      const y=yMin+iy*step;
      const layer=parts.map(part=>({p:this.profile(part.rows,y),cap:Math.max(part.rows[0][0]-y,y-part.rows.at(-1)[0]),blend:part.blend}));
      for(let iz=0;iz<nz;iz++)for(let ix=0;ix<nx;ix++){
        const x=xMin+ix*step,z=zMin+iz*step;
        let distance=1000;
        for(const {p,cap,blend} of layer){
          if(cap>blend+step&&distance<cap-blend)continue;
          const [rx,rz,cx,cz]=p,side=(Math.hypot((x-cx)/rx,(z-cz)/rz)-1)*Math.min(rx,rz);
          const field=Math.hypot(Math.max(side,0),Math.max(cap,0))+Math.min(Math.max(side,cap),0);
          distance=smoothMin(distance,field,blend);
        }
        values[index(ix,iy,iz)]=distance;
      }
    }
    for(let iy=0;iy<ny;iy++)for(let iz=0;iz<nz;iz++)for(let ix=0;ix<nx;ix++){
      const i=index(ix,iy,iz),n=i*3;
      normals[n]=values[index(Math.min(ix+1,nx-1),iy,iz)]-values[index(Math.max(ix-1,0),iy,iz)];
      normals[n+1]=(values[index(ix,Math.min(iy+1,ny-1),iz)]-values[index(ix,Math.max(iy-1,0),iz)])/unit;
      normals[n+2]=values[index(ix,iy,Math.min(iz+1,nz-1))]-values[index(ix,iy,Math.max(iz-1,0))];
    }
    const collider=p=>{
      const fx=(p[0]-xMin)/step,fy=(p[1]/unit-yMin)/step,fz=(p[2]-zMin)/step;
      const ix=Math.floor(fx),iy=Math.floor(fy),iz=Math.floor(fz);
      if(ix<0||iy<0||iz<0||ix>=nx-1||iy>=ny-1||iz>=nz-1)return [100,0,1,0];
      const tx=fx-ix,ty=fy-iy,tz=fz-iz;let d=0,gx=0,gy=0,gz=0;
      for(let y=0;y<2;y++)for(let z=0;z<2;z++)for(let x=0;x<2;x++){
        const weight=(x?tx:1-tx)*(y?ty:1-ty)*(z?tz:1-tz),i=index(ix+x,iy+y,iz+z),n=i*3;
        d+=values[i]*weight;gx+=normals[n]*weight;gy+=normals[n+1]*weight;gz+=normals[n+2]*weight;
      }
      const len=Math.hypot(gx,gy,gz)||1;return [d,gx/len,gy/len,gz/len];
    };
    const vertices=[],rgb=[.85,.855,.845];
    const tetrahedra=[[0,5,1,6],[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6]];
    const offsets=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
    const triangle=(a,b,c)=>{
      const u=b.p.map((v,k)=>v-a.p[k]),v=c.p.map((value,k)=>value-a.p[k]);
      const cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
      if(cross.reduce((sum,value,k)=>sum+value*(a.n[k]+b.n[k]+c.n[k]),0)<0)[b,c]=[c,b];
      for(const point of [a,b,c]){const length=Math.hypot(...point.n)||1;vertices.push(...point.p,...point.n.map(value=>value/length),...rgb)}
    };
    for(let iy=0;iy<ny-1;iy++)for(let iz=0;iz<nz-1;iz++)for(let ix=0;ix<nx-1;ix++){
      const ids=offsets.map(([x,y,z])=>index(ix+x,iy+y,iz+z)),sign=values[ids[0]]<0;
      if(ids.every(i=>(values[i]<0)===sign))continue;
      const points=offsets.map(([x,y,z])=>[xMin+(ix+x)*step,(yMin+(iy+y)*step)*unit,zMin+(iz+z)*step]);
      const edge=(a,b)=>{const ia=ids[a],ib=ids[b],t=values[ia]/(values[ia]-values[ib]);return {p:points[a].map((v,k)=>v+(points[b][k]-v)*t),n:[0,1,2].map(k=>normals[ia*3+k]+(normals[ib*3+k]-normals[ia*3+k])*t)}};
      for(const tetra of tetrahedra){
        const inside=tetra.filter(i=>values[ids[i]]<0),outside=tetra.filter(i=>values[ids[i]]>=0);
        if(inside.length===1)triangle(...outside.map(i=>edge(inside[0],i)));
        else if(inside.length===3)triangle(...inside.map(i=>edge(i,outside[0])));
        else if(inside.length===2){const a=edge(inside[0],outside[0]),b=edge(inside[0],outside[1]),c=edge(inside[1],outside[0]),d=edge(inside[1],outside[1]);triangle(a,b,c);triangle(b,d,c)}
      }
    }
    this.collider=collider;this.cached={key,vertices,collider};return vertices;
  }
}
