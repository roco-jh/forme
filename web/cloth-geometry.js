/* Lightweight position-based cloth drape. The patterns and material constants
 * are generic visual approximations, not calibrated retailer CAD or fabric tests.
 */
class ClothGeometry {
  static overLayer(mesh,bodyCollision){
    const step=2,maxY=Math.max(...mesh.p.map(p=>p[1])),slices=[];
    for(let y=0;y<=maxY+step;y+=step){
      const points=mesh.p.filter(p=>Math.abs(p[1]-y)<step*1.15),groups=y>mesh.crotchY-2?[points]:[points.filter(p=>p[0]>=0),points.filter(p=>p[0]<0)];
      slices.push(groups.filter(group=>group.length>3).map(group=>{
        const xs=group.map(p=>p[0]),zs=group.map(p=>p[2]),minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs);
        return {cx:(minX+maxX)/2,cz:(minZ+maxZ)/2,rx:(maxX-minX)/2+.4,rz:(maxZ-minZ)/2+.4};
      }));
    }
    return p=>{
      let result=bodyCollision(p);if(p[1]<0||p[1]>maxY+.6)return result;
      const shapes=slices[Math.min(slices.length-1,Math.max(0,Math.round(p[1]/step)))];
      for(const shape of shapes){
        const x=p[0]-shape.cx,z=p[2]-shape.cz,q=Math.hypot(x/shape.rx,z/shape.rz),distance=(q-1)*Math.min(shape.rx,shape.rz);
        if(distance<result[0]){const nx=x/(shape.rx*shape.rx),nz=z/(shape.rz*shape.rz),length=Math.hypot(nx,nz)||1;result=[distance,nx/length,0,nz/length]}
      }
      return result;
    };
  }
  constructor(body,item,category,collision){
    this.body=body;this.g=GarmentFit.normalize(item,category);this.category=category;
    this.material=GarmentFit.fabrics[this.g.fabric];this.collision=collision;
    this.p=[];this.rest=[];this.uv=[];this.pin=[];this.side=[];this.sheet=[];this.triangles=[];this.edges=[];this.bends=[];
    if(category==='top')this.topPattern();else this.pantsPattern();
    this.constraints();this.relax();
  }
  vertex(p,uv=p,pinned=false,side=0){const id=this.p.length;this.p.push([...p]);this.rest.push([...p]);this.uv.push([...uv]);this.pin.push(pinned);this.side.push(side);return id}
  triangle(a,b,c){if(a!==b&&b!==c&&c!==a)this.triangles.push([a,b,c])}
  topPattern(){
    const g=this.g,unit=this.body.height/170,top=143*unit;
    const armhole=g.armhole,shoulder=g.shoulder/2,half=g.width/2,hem=g.hem/2;
    const upper=Array.from({length:11},(_,i)=>armhole*i/10),lower=Array.from({length:19},(_,i)=>armhole+(g.length-armhole)*i/18);
    const rows=[...upper,...lower.slice(1)],lookup=new Map(),neckHalf=g.kind==='shirt'?6.8:7.3;
    const flatHalf=y=>y<=armhole?shoulder+(half-shoulder)*y/armhole:half+(hem-half)*(y-armhole)/(g.length-armhole);
    const radius=(width,q=.7)=>width*2/(Math.PI*(3*(1+q)-Math.sqrt((3+q)*(1+3*q))));
    const mapping=(x,y,front,metadata)=>{
      if(metadata){x=metadata[0];y=metadata[1]}
      const h=flatHalf(y),u=Math.min(1,Math.abs(x)/h),angle=u*Math.PI/2,s=Math.sign(x)||1;
      const blend=Math.min(1,y/armhole),rx=shoulder*(1-blend)+radius(h*2)*blend;
      const xBody=(1-blend)*Math.abs(x)+blend*Math.sin(angle)*rx;
      const root=[s*xBody,top-y-3*u*u*Math.max(0,1-y/armhole),front*Math.cos(angle)*radius(h*2)*.7*Math.min(1,(y+1)/10)+.4];
      if(Math.abs(x)<=h+.001)return root;
      const extension=Math.abs(x)-h,t=metadata?metadata[2]:extension/g.sleeve,phi=Math.PI*y/armhole;
      const sleeveRadius=armhole/Math.PI,cuffFactor=g.cuff/armhole;
      const r=sleeveRadius*(1-(1-cuffFactor)*t*t);
      const axis=Math.max(4,g.sleeve-armhole*.4)*t;
      const cuff=[s*(shoulder+axis*.21+r*.97*Math.cos(phi)),top-3-armhole*.5-axis*.978+r*.25*Math.cos(phi),front*r*Math.sin(phi)+.4];
      const smooth=Math.min(1,t/.65),blendCap=smooth*smooth*(3-2*smooth);
      return [root[0]+s*axis*.21,root[1]-axis*.978,root[2]].map((v,k)=>v+(cuff[k]-v)*blendCap);
    };
    const sewn=(x,y)=>Math.abs(y)<1e-5&&Math.abs(x)>=neckHalf-.001||y>=armhole-1e-5&&Math.abs(Math.abs(x)-flatHalf(y))<1e-4&&y<g.length-.01||Math.abs(y-armhole)<1e-5&&Math.abs(x)>flatHalf(y)-.001;
    const make=(xy,front)=>{
      const [x,y]=xy,sleeveSeam=xy.length>2&&(Math.abs(xy[3])<.001||Math.abs(xy[3]-armhole)<.001),isSewn=sewn(x,y)||sleeveSeam,key=(isSewn?'s':front)+':'+x.toFixed(5)+':'+y.toFixed(5);
      if(lookup.has(key))return lookup.get(key);
      const p=mapping(x,y,front,xy.length>2?[xy[2],xy[3],xy[4]]:null),isPin=Math.abs(y)<1e-5&&Math.abs(x)>neckHalf+1&&Math.abs(x)<shoulder*.94;
      if(isSewn)p[2]=.4;
      if(isPin){
        // Anchor the shoulder seam on the actual mannequin surface.
        for(let yy=150*unit;yy>127*unit;yy-=.4)if(this.collision([p[0],yy,p[2]])[0]<.7){p[1]=yy+.6;break}
      }
      const id=this.vertex(p,[x,y,0],isPin);this.sheet[id]=isSewn?0:front;lookup.set(key,id);return id;
    };
    const clippedTriangle=(points,front)=>{
      const depth=front===1?(g.kind==='shirt'?4.5:7):2.2;
      const field=([x,y])=>(x/neckHalf)**2+(y/depth)**2-1;
      const polygon=[];
      for(let i=0;i<3;i++){
        const a=points[i],b=points[(i+1)%3],fa=field(a),fb=field(b);
        if(fa>=0)polygon.push(a);
        if((fa>=0)!==(fb>=0)){const t=fa/(fa-fb);polygon.push(a.map((v,k)=>v+(b[k]-v)*t))}
      }
      const ids=polygon.map(p=>make(p,front));
      for(let i=1;i<ids.length-1;i++){
        const a=ids[0],b=ids[i],c=ids[i+1],p=this.p[a],q=this.p[b],r=this.p[c];
        const nz=(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
        nz*front>=0?this.triangle(a,b,c):this.triangle(a,c,b);
      }
    };
    const panel=(grid,front)=>{for(let j=0;j<grid.length-1;j++)for(let i=0;i<grid[0].length-1;i++){const a=grid[j][i],b=grid[j+1][i],c=grid[j][i+1],d=grid[j+1][i+1];clippedTriangle([a,b,c],front);clippedTriangle([c,b,d],front)}};
    for(const front of [1,-1]){
      panel(rows.map(y=>Array.from({length:25},(_,i)=>[-flatHalf(y)+flatHalf(y)*2*i/24,y])),front);
      const sleeveSteps=Math.max(5,Math.ceil(g.sleeve/3));
      for(const s of [-1,1])panel(upper.map(y=>Array.from({length:sleeveSteps+1},(_,i)=>{
        const t=i/sleeveSteps,x=s*(flatHalf(y)+Math.max(4,g.sleeve-y*.7)*t),patternY=armhole/2+(y-armhole/2)*(1-(1-g.cuff/armhole)*t);
        return i===0?[x,y]:[x,patternY,x,y,t];
      })),front);
    }
  }
  pantsPattern(){
    const g=this.g,unit=this.body.height/170,waistY=104*unit,crotchY=waistY-g.rise*.82;
    this.crotchY=crotchY;
    const ellipse=(flat,q=.78)=>flat*2/(Math.PI*(3*(1+q)-Math.sqrt((3+q)*(1+3*q))));
    const waist=ellipse(g.width),hip=ellipse(g.hip),thigh=ellipse(g.thigh,.94),hem=ellipse(g.leg,.94),hipY=waistY-g.rise*.38;
    const legX=Math.max(6.3,hip*.48),n=64,upper=[],lookup=new Map();
    for(let row=0;row<=12;row++){
      const t=row/12,y=waistY+(crotchY-waistY)*t,split=Math.max(0,(t-.58)/.42),smooth=split*split*(3-2*split);
      const width=y>=hipY?waist+(hip-waist)*(waistY-y)/(waistY-hipY):hip;
      const ring=[];
      for(let i=0;i<n;i++){
        const a=i/n*Math.PI*2,right=Math.cos(a)>=0,s=right?1:-1,local=right?2*a:2*a-Math.PI;
        const root=[s*legX+legX*Math.cos(local),y,Math.sin(local)*thigh*.94-.6];
        let p=[width*Math.cos(a),y,width*.78*Math.sin(a)-.7];p=p.map((v,k)=>v+(root[k]-v)*smooth);
        let id;
        if(row===12&&(i===16||i===48)){if(lookup.has('crotch'))id=lookup.get('crotch');else{id=this.vertex([0,y,-.6]);lookup.set('crotch',id)}}
        else id=this.vertex(p,p,row===0);
        ring.push(id);
      }
      upper.push(ring);
      if(row)for(let i=0;i<n;i++){const next=(i+1)%n;this.triangle(upper[row-1][i],ring[i],upper[row-1][next]);this.triangle(upper[row-1][next],ring[i],ring[next])}
    }
    const legLength=Math.max(8,g.length-g.rise*.82);
    for(const s of [-1,1]){
      let previous=Array.from({length:33},(_,i)=>upper[12][s===1?(48+i)%64:16+i]);
      for(let j=1;j<=26;j++){
        const t=j/26,y=crotchY-legLength*t,shape=g.kind==='tapered'?Math.pow(t,.7):g.kind==='wide'?Math.pow(t,1.5):t;
        const radius=legX+(thigh-legX)*Math.sin(Math.min(1,t*4)*Math.PI/2)*(1-t)+(hem-legX)*shape;
        const center=s*(legX+Math.max(0,hem-legX)*t*.45),ring=[];
        for(let i=0;i<=32;i++){
          const a=(s===1?-Math.PI:0)+i/32*Math.PI*2;
          const p=[center+radius*Math.cos(a),y,radius*.94*Math.sin(a)-.6];
          const id=i===32?ring[0]:this.vertex(p,p,false,s);ring.push(id);
        }
        for(let i=0;i<32;i++){this.triangle(previous[i],ring[i],previous[i+1]);this.triangle(previous[i+1],ring[i],ring[i+1])}previous=ring;
      }
    }
  }
  constraints(){
    const edges=new Map();
    for(const triangle of this.triangles)for(let k=0;k<3;k++){
      const a=triangle[k],b=triangle[(k+1)%3],opposite=triangle[(k+2)%3],key=Math.min(a,b)+':'+Math.max(a,b);
      if(edges.has(key)){
        const previous=edges.get(key);if(previous.opposite!==opposite){const p=this.rest[previous.opposite],q=this.rest[opposite],u=this.uv[previous.opposite],v=this.uv[opposite],flat=Math.hypot(...u.map((value,i)=>value-v[i]));this.bends.push([previous.opposite,opposite,flat>.2?flat:Math.hypot(...p.map((value,i)=>value-q[i]))])}
      }else edges.set(key,{a,b,opposite});
    }
    for(const {a,b} of edges.values()){
      const p=this.uv[a],q=this.uv[b],distance=Math.hypot(...p.map((v,k)=>v-q[k]));
      if(distance>.02)this.edges.push([a,b,distance]);
    }
  }
  relax(){
    const previous=this.p.map(p=>[...p]),material=this.material;
    const solve=(constraints,stiffness,reverse)=>{
      for(let i=0;i<constraints.length;i++){const [a,b,rest]=constraints[reverse?constraints.length-1-i:i],p=this.p[a],q=this.p[b],wa=this.pin[a]?0:1,wb=this.pin[b]?0:1;if(!wa&&!wb)continue;
        const dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2],length=Math.hypot(dx,dy,dz)||.001;
        const delta=(length-rest)/length*stiffness/(wa+wb);
        if(wa){p[0]+=dx*delta;p[1]+=dy*delta;p[2]+=dz*delta}if(wb){q[0]-=dx*delta;q[1]-=dy*delta;q[2]-=dz*delta}
      }
    };
    for(let frame=0;frame<54;frame++){
      for(let i=0;i<this.p.length;i++)if(!this.pin[i]){const p=this.p[i],old=previous[i],next=p.map((v,k)=>v+(v-old[k])*material.damping+(k===1?-.105:0));previous[i]=[...p];this.p[i]=next}
      for(let iteration=0;iteration<4;iteration++){
        solve(this.edges,material.stretch,(frame+iteration)%2===1);solve(this.bends,material.bend*.55,(frame+iteration)%2===0);
        for(let i=0;i<this.p.length;i++){
          if(this.pin[i])continue;const p=this.p[i],margin=material.thickness;
          if(this.sheet[i])p[2]=this.sheet[i]===1?Math.max(.55,p[2]):Math.min(.25,p[2]);
          for(let projection=0;projection<2;projection++){const hit=this.collision(p);if(hit[0]>=margin)break;const push=Math.min(4,margin-hit[0]);p[0]+=hit[1]*push;p[1]+=hit[2]*push;p[2]+=hit[3]*push}
          if(p[1]<.9){p[1]=.9;previous[i][1]=.9}
          if(this.category==='bottom'&&p[1]<Math.min(this.crotchY-1,73*this.body.height/170)&&this.side[i])p[0]=this.side[i]>0?Math.max(.35,p[0]):Math.min(-.35,p[0]);
        }
      }
    }
  }
  packed(heatmap=false){
    let normals=this.p.map(()=>[0,0,0]);
    for(const [a,b,c] of this.triangles){const p=this.p[a],q=this.p[b],r=this.p[c],u=q.map((v,k)=>v-p[k]),v=r.map((value,k)=>value-p[k]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];for(const i of [a,b,c])for(let k=0;k<3;k++)normals[i][k]+=n[k]}
    normals=normals.map(n=>{const length=Math.hypot(...n)||1;return n.map(v=>v/length)});
    const smooth=normals.map(n=>n.map(v=>v*2)),weights=this.p.map(()=>2);
    for(const [a,b] of this.edges){for(let k=0;k<3;k++){smooth[a][k]+=normals[b][k];smooth[b][k]+=normals[a][k]}weights[a]++;weights[b]++}
    normals=smooth.map((n,i)=>n.map(v=>v/weights[i]));
    const color=/^#[\da-f]{6}$/i.test(this.g.color)?this.g.color:'#718269',rgb=color.match(/\w\w/g).map(v=>parseInt(v,16)/255),out=[];
    const report=GarmentFit.report(this.g,this.body,this.category),unit=this.body.height/170;
    for(const triangle of this.triangles)for(const id of triangle){
      const p=this.p[id],normal=normals[id],length=Math.hypot(...normal)||1;
      let base=rgb;
      if(heatmap){const ease=this.category==='top'?(p[1]>132*unit?report[1].value:report[0].value):(p[1]>97*unit?report[0].value:report[1].value);base=GarmentFit.easeColor(ease,rgb)}
      else if(this.category==='top'&&this.g.kind==='sweatshirt'){
        const uv=this.uv[id],y=uv[1],half=y<=this.g.armhole?this.g.shoulder/2+(this.g.width-this.g.shoulder)*.5*y/this.g.armhole:this.g.width/2;
        if(y>this.g.length-2||Math.abs(uv[0])>half+this.g.sleeve-2)base=rgb.map(v=>v*.82);
      }
      out.push(...p,...normal.map(v=>v/length),...base);
    }
    return out;
  }
}
