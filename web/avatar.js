/* Neutral retail mannequin, rendered with depth testing and smooth normals.
   Units are centimetres; measurements describe an approximate visual model. */
class FitAvatar {
  constructor(canvas) {
    this.canvas=canvas;
    this.gl=canvas.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:true});
    if(!this.gl) throw new Error('WebGL is unavailable');
    const gl=this.gl;
    const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s};
    this.program=gl.createProgram();
    gl.attachShader(this.program,shader(gl.VERTEX_SHADER,`
      attribute vec3 position, normal, color;
      uniform float angle, aspect, span, center;
      varying vec3 vNormal, vColor, vPosition, vLocal;
      void main(){
        float c=cos(angle),s=sin(angle);
        vec3 p=vec3(c*position.x+s*position.z,position.y,-s*position.x+c*position.z);
        vec3 n=vec3(c*normal.x+s*normal.z,normal.y,-s*normal.x+c*normal.z);
        float tilt=0.075;
        vec3 view=vec3(p.x,cos(tilt)*(p.y-center)-sin(tilt)*p.z,sin(tilt)*(p.y-center)+cos(tilt)*p.z);
        gl_Position=vec4(view.x/(span*aspect),view.y/span,-view.z/300.0,1.0);
        vNormal=vec3(n.x,cos(tilt)*n.y-sin(tilt)*n.z,sin(tilt)*n.y+cos(tilt)*n.z);
        vColor=color;vPosition=view;vLocal=position;
      }`));
    gl.attachShader(this.program,shader(gl.FRAGMENT_SHADER,`
      precision mediump float;
      varying vec3 vNormal,vColor,vPosition,vLocal;
      uniform float weave, stature, footSpread;
      void main(){
        if(weave < -0.5){
          vec2 p=vLocal.xz/stature;
          float broad=exp(-dot(p/vec2(23.0,17.0),p/vec2(23.0,17.0))*1.5);
          vec2 a=(p-vec2(footSpread,2.8))/vec2(3.6,7.4);
          vec2 b=(p-vec2(-footSpread,2.8))/vec2(3.6,7.4);
          float contact=max(exp(-dot(a,a)*1.2),exp(-dot(b,b)*1.2));
          float opacity=clamp(broad*0.10+contact*0.24,0.0,0.34);
          gl_FragColor=vec4(vec3(0.20,0.21,0.22),opacity);
          return;
        }
        vec3 n=normalize(vNormal);if(!gl_FrontFacing)n=-n;
        vec3 light=normalize(vec3(-0.65,0.9,1.2));
        float diffuse=max(dot(n,light),0.0);
        float fill=max(dot(n,normalize(vec3(0.85,0.3,1.0))),0.0);
        float rim=max(dot(n,normalize(vec3(0.6,0.6,-1.0))),0.0);
        float grain=0.0;
        if(weave>0.5&&weave<1.5)grain=sin(vLocal.x*7.0)*sin(vLocal.y*7.0)*0.004;
        if(weave>1.5&&weave<2.5)grain=sin(vLocal.x*12.0)*sin(vLocal.y*12.0)*0.003;
        if(weave>2.5&&weave<3.5)grain=sin((vLocal.x+vLocal.y)*8.0)*0.008;
        if(weave>3.5)grain=sin(vLocal.x*6.0+sin(vLocal.y*8.0))*sin(vLocal.y*8.0)*0.010;
        float ceramic=1.0-step(0.5,weave);
        float spec=pow(max(dot(n,normalize(light+vec3(0.0,0.0,1.0))),0.0),mix(18.0,44.0,ceramic));
        float fresnel=pow(1.0-max(n.z,0.0),3.0);
        float sky=0.5+0.5*n.y;
        vec3 hemi=mix(vec3(0.34,0.35,0.37),vec3(0.66,0.68,0.70),sky);
        vec3 lit=vColor*(hemi+0.35*diffuse+0.10*fill+grain);
        lit+=vec3(0.98,0.97,0.94)*spec*mix(0.035,0.11,ceramic);
        lit+=vec3(0.75,0.80,0.85)*rim*fresnel*mix(0.04,0.10,ceramic);
        gl_FragColor=vec4(clamp(lit,0.0,1.0),1.0);
      }`));
    gl.linkProgram(this.program);if(!gl.getProgramParameter(this.program,gl.LINK_STATUS))throw new Error('Unable to link avatar shaders');
    gl.useProgram(this.program);this.buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);
    ['position','normal','color'].forEach((name,i)=>{const a=gl.getAttribLocation(this.program,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,36,i*12)});
    this.uniform={};['angle','aspect','span','center','weave','stature','footSpread'].forEach(n=>this.uniform[n]=gl.getUniformLocation(this.program,n));
    gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);
  }
  // Smoothly interpolate elliptical cross sections, including their centreline.
  loft(rings,color,segments=48,steps=4,deform=null) {
    const rows=[];
    const hermite=(a,b,c,d,t)=>{const m=(c-a)*.35,n=(d-b)*.35;return (2*t*t*t-3*t*t+1)*b+(t*t*t-2*t*t+t)*m+(-2*t*t*t+3*t*t)*c+(t*t*t-t*t)*n};
    for(let j=0;j<rings.length-1;j++)for(let q=0;q<steps;q++){
      const t=q/steps;
      rows.push(rings[j].map((_,k)=>k===0?rings[j][k]+(rings[j+1][k]-rings[j][k])*t:hermite(rings[Math.max(0,j-1)][k],rings[j][k],rings[j+1][k],rings[Math.min(rings.length-1,j+2)][k],t)));
    }
    rows.push(rings.at(-1));
    const points=[],indices=[];
    rows.forEach((r,j)=>{for(let i=0;i<=segments;i++){const a=i/segments*Math.PI*2;let p=[r[3]+Math.cos(a)*Math.max(.025,r[1]),r[0],r[4]+Math.sin(a)*Math.max(.025,r[2])];if(deform)p=deform(p,a,j/(rows.length-1));points.push(p)}});
    for(let j=0;j<rows.length-1;j++)for(let i=0;i<segments;i++){const a=j*(segments+1)+i,b=a+segments+1;indices.push(a,b,a+1,a+1,b,b+1)}
    this.mesh(points,indices,color,segments+1);
    for(const [rowIndex,top] of [[0,false],[rows.length-1,true]]){
      const r=rows[rowIndex],cap=[[r[3],r[0],r[4]],...points.slice(rowIndex*(segments+1),(rowIndex+1)*(segments+1))],tri=[];
      for(let i=1;i<=segments;i++)tri.push(0,top?i+1:i,top?i:i+1);
      this.mesh(cap,tri,color);
    }
  }
  mesh(points,indices,color,seam=0){
    const normals=points.map(()=>[0,0,0]);
    for(let i=0;i<indices.length;i+=3){const [a,b,c]=indices.slice(i,i+3),p=points[a],q=points[b],r=points[c],u=q.map((v,k)=>v-p[k]),v=r.map((x,k)=>x-p[k]);const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];for(const ix of [a,b,c])for(let k=0;k<3;k++)normals[ix][k]+=n[k]}
    if(seam)for(let j=0;j<points.length;j+=seam){const a=normals[j],b=normals[j+seam-1],sum=a.map((v,k)=>v+b[k]);normals[j]=sum;normals[j+seam-1]=sum}
    const rgb=color.match(/\w\w/g).map(v=>parseInt(v,16)/255);
    for(const i of indices){const n=normals[i],len=Math.hypot(...n)||1;this.vertices.push(...points[i],...n.map(v=>v/len),...rgb)}
  }
  ellipsoid(x,y,z,rx,ry,rz,color){const rings=[];for(let i=0;i<=16;i++){const a=-Math.PI/2+i/16*Math.PI;rings.push([y+Math.sin(a)*ry,Math.max(.025,Math.cos(a)*rx),Math.max(.025,Math.cos(a)*rz),x,z])}this.loft(rings,color,32,1)}
  rebuild(body,g,clothed=false,heatmap=false){
    const geometryKey=JSON.stringify(body);
    if(this.bodyKey!==geometryKey){this.bodyVertices=MannequinGeometry.build(body);this.bodyCollision=MannequinGeometry.collider;this.bodyKey=geometryKey;this.clothCache={}}
    this.clothCache??={};
    const cloth={};
    if(clothed)for(const category of ['bottom','top']){
      if(g[category]?.enabled===false||!g[category])continue;
      const normalized=GarmentFit.normalize(g[category],category),key=JSON.stringify([geometryKey,normalized]);
      const layerKey=category==='top'?JSON.stringify(g.bottom):'',cacheKey=key+layerKey;
      if(this.clothCache[category]?.key!==cacheKey)this.clothCache[category]={key:cacheKey,mesh:new ClothGeometry(body,normalized,category,category==='top'&&cloth.bottom?ClothGeometry.overLayer(cloth.bottom,this.bodyCollision):this.bodyCollision)};
      cloth[category]=this.clothCache[category].mesh;
    }
    const unit=body.height/170,shoulder=body.shoulder/2;
    this.vertices=[];
    const top=cloth.top?.g,bottom=cloth.bottom?.g;
    const shirtHem=top?Math.min(...cloth.top.p.filter((_,i)=>Math.abs(cloth.top.uv[i][1]-top.length)<.01).map(p=>p[1])):0;
    const pantsHem=bottom?Math.max(.9,104*unit-bottom.length):0;
    for(let i=0;i<this.bodyVertices.length;i+=27){
      const x=(this.bodyVertices[i]+this.bodyVertices[i+9]+this.bodyVertices[i+18])/3;
      const y=(this.bodyVertices[i+1]+this.bodyVertices[i+10]+this.bodyVertices[i+19])/3;
      const underShirt=top&&y>shirtHem+1&&y<142*unit&&Math.abs(x)<shoulder+.5;
      const underPants=bottom&&y>pantsHem+1&&y<103*unit&&Math.abs(x)<bottom.hip/2.5+1;
      if(!underShirt&&!underPants)for(let j=0;j<27;j++)this.vertices.push(this.bodyVertices[i+j]);
    }
    const bodyCount=this.vertices.length/9;
    this.mesh([[-90,-.15,-70],[-90,-.15,80],[90,-.15,80],[90,-.15,-70]],[0,1,2,0,2,3],'#ffffff');
    this.ranges=[{start:bodyCount,count:6,weave:-1},{start:0,count:bodyCount,weave:0}];
    if(clothed)for(const category of ['bottom','top']){
      if(g[category]?.enabled===false||!g[category])continue;
      const start=this.vertices.length/9,mesh=cloth[category];
      for(const value of mesh.packed(heatmap))this.vertices.push(value);
      // Small front placket and buttons distinguish the shirt pattern.
      if(category==='top'&&mesh.g.kind==='shirt'&&!heatmap){
        const center=mesh.p.map((p,i)=>({p,uv:mesh.uv[i]})).filter(v=>Math.abs(v.uv[0])<.001&&v.p[2]>0&&v.uv[1]>6).sort((a,b)=>a.uv[1]-b.uv[1]);
        const stripe=[],indices=[];
        for(const {p} of center){stripe.push([p[0]-.5,p[1],p[2]+.22],[p[0]+.5,p[1],p[2]+.22])}
        for(let i=0;i<stripe.length-2;i+=2)indices.push(i,i+2,i+1,i+1,i+2,i+3);
        const base=mesh.g.color.match(/\w\w/g).map(v=>Math.round(parseInt(v,16)*.88).toString(16).padStart(2,'0')).join('');
        if(indices.length)this.mesh(stripe,indices,'#'+base);
        for(let i=1;i<center.length-1;i+=3){const p=center[i].p;this.ellipsoid(p[0],p[1],p[2]+.35,.25,.25,.14,'#c8c7bc')}
      }
      this.ranges.push({start,count:this.vertices.length/9-start,weave:mesh.material.id});
    }
    const gl=this.gl;gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(this.vertices),gl.STATIC_DRAW);
  }
  draw(body,garments,angle,clothed=false,heatmap=false){
    const key=JSON.stringify([body,clothed?garments:null,clothed,heatmap]);if(key!==this.key){this.rebuild(body,garments,clothed,heatmap);this.key=key}
    const gl=this.gl,c=this.canvas,rect=c.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2),w=Math.round(rect.width*dpr),h=Math.round(rect.height*dpr);if(c.width!==w||c.height!==h){c.width=w;c.height=h}gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(this.program);
    const aspect=w/h,span=Math.max(95,(body.shoulder/2+17)/aspect*1.12,body.height*.55)/(this.zoom||1);
    const hipRatio=body.form==='female'?.76:.84,hipRadius=body.hip/(Math.PI*(3*(1+hipRatio)-Math.sqrt((3+hipRatio)*(1+3*hipRatio))));
    gl.uniform1f(this.uniform.stature,body.height/170);gl.uniform1f(this.uniform.footSpread,Math.max(6.6,hipRadius*.43));
    gl.uniform1f(this.uniform.angle,angle);gl.uniform1f(this.uniform.aspect,aspect);gl.uniform1f(this.uniform.span,span);gl.uniform1f(this.uniform.center,body.height/2+1);
    for(const range of this.ranges){gl.uniform1f(this.uniform.weave,range.weave);gl.drawArrays(gl.TRIANGLES,range.start,range.count)}
  }
}
